---
description: Chirp V6 全面后量子端到端加密深度规范：OpenMLS 0x0022、pqKK、全套密钥派生公式、60 秒周期换钥 × 65,536 槽二叉树每帧语音棘轮、带宽计算、与 Signal 协议对比及单钥泄露影响。
---

# V6 后量子端到端加密

Chirp V6 将全部房间内容加密切换为 **NIST 标准化后量子密码原语（ML-KEM-1024 + ML-DSA-87）** 与 **256 位对称强度（AES-256-GCM + SHA-384 / HKDF-SHA384 / HMAC-SHA384）**，并把 OpenMLS 周期性群组重建与每帧单向二叉树语音棘轮结合成一套专门面向实时多人群组通话的密码学架构。

## 四类内容的端到端保护总览

| 内容类型 | 加密原语与密钥来源 | 传输路径 | 接收端校验条件 |
| --- | --- | --- | --- |
| **实时语音** | 每位发言者一棵 16 层二叉密钥树（65,536 槽），**每帧消耗一把独立 32B AES-256-GCM 叶钥** | 客户端 ↔ LiveKit `7882/UDP`（Opus 首字节 TOC 公开保留并参与认证） | 音轨绑定、允许轮次唯一命中、媒体许可、帧号未重放、115B AAD 与 16B GCM 标签 |
| **房间文字** | 每位发送者一条独立单向消息链（HKDF-SHA384），**每条独立密钥** + **逐接收人 32B HMAC-SHA384** | 经隧道 `/room/group/chat` 由 Go 按名单转发 | 事件来源、本轮确认摘要、严格连续序号、发给本机的对称 MAC、GCM 标签 |
| **图片缩略图** | 由随机 32B 文件密钥经 HKDF-SHA384 派生独立 32B 子密钥（AES-256-GCM，≤ 6 KiB） | 随类型 `1` 聊天包内的文件描述先行送达 | 聊天层全部校验 + 缩略图独立 GCM 认证（AAD 含 `"thumbnail"`） |
| **文件与原图** | 每个文件独立随机 32B AES-256-GCM 密钥，按 `256 KiB` 明文分段加密 | 密钥与完整密文 SHA-384 随类型 `1` 聊天包交付，密文按 `1 MiB` 块经外层 HTTPS 凭票传输 | 原始接收名单摘要、单块 SHA-384、全文件密文 SHA-384 与每条记录 16B GCM 标签 |

## 两层密钥体系与 60 秒 × 逐帧换钥架构

<KeyHierarchyAndRotation />

## 从 `pqKK` 到 OpenMLS `0x0022`：精确派生公式

记 `C(x)` 为确定性 CBOR 编码，`H(x)` 为 SHA-384（48B），`M(k, m)` 为 HMAC-SHA384 的**前 32 字节**，`K(salt, ikm, info, n)` 为 HKDF-SHA384 输出 `n` 字节，`Export(label, context)` 为 OpenMLS 32 字节密钥导出，`||` 表示原字节拼接，整数均为无符号大端。

### 1. 两两 `pqKK` 通道与建组绑定

当房间内任意一对设备之间缺少本场次可复用的两两通道时，设备 ID 较小者发起三包 **`pqKK`** 握手（使用 ML-KEM-1024 结合双方已核验的长期互认公钥与临时公钥，绑定 32B `session`、站点、双方 `entry_id` 与已核验完整证书指纹），导出两个方向的秘密 `pair(s, r)` 与 `pair(r, s)`。同一场次中成员不变的例行换钥可直接复用已建立的 `pqKK` 通道，无需每分钟重做 45 对握手。

每一轮候选新建独立 OpenMLS 组（固定草案套件 **`0x0022`**：`ML-KEM-1024 + AES-256-GCM + SHA-384 + ML-DSA-87`，**零经典算法降级**），成员按 `entry_id` 升序排列（首项创建组；单人组 `epoch = 0`，多人组合并一次 Add 提交后 `epoch = 1`），计算建组上下文与确认标签：

```text
J            = H(C(["chirp-voice-tree-v1", sid, origin, room_id, session,
                    candidate_id, [[entry, device_id, verified_cert_hash], ...]]))
intent       = H("chirp-v6-intent-voice-tree-v1" || J || creator_entry || C(fingerprints) || C(offers))
               // intent 同时作为 OpenMLS Group ID
confirmation = H("chirp-v6-confirmation" || intent || epoch_authenticator)
consent(s,r) = M(pair(s,r), "round_consent" || intent || s || r)
ready(s,r)   = M(pair(s,r), "round_ready"   || confirmation || s || r)
```

每条提议编码为 `[entry, challenge(32B), ephemeral_leaf_pk, package_reference]`（创建者引用为空字节串）。非创建者提交的 KeyPackage 上限 `32 KiB`、有效期上限 `120 秒`；创建者发出的 Welcome 上限 `256 KiB`。各端必须验完发给自己的全部 `ready(s, r)` 标签后才向 Go 提交 `accept`，并等待本机 `/room/events` 有序流中的 `switch` 才激活新轮。

### 2. 全套本轮密钥派生表

设 `s` 为 32B 发送者入房号、`r` 为 32B 接收者入房号、`C` 为本轮 48B `confirmation`：

```text
// 1. 语音密钥树根（全组每个成员均可导出发送者 s 的方向，支持 SFU 单发多转）
material(s) = Export("chirp-v6-voice-tree-v1", C || s)
root(s)     = K(C, material(s), "chirp-voice-init-v1" || s, 32)

// 2. 聊天发送链起点与单步推进（文字与类型 1 文件描述共用此链）
chain_0(s)  = Export("chirp-v6-chat-chain", s)
next || msg = K("", chain_i, "chirp-v6-chat-step", 64)   // next(32B), msgKey(32B)

// 3. 逐接收人对称聊天认证密钥（仅 s 与 r 两端持有 pair(s,r)）
auth        = Export("chirp-v6-chat-auth", C)
macKey(s,r) = K(auth, pair(s,r), "chirp-v6-chat-mac" || C || s || r, 32)

// 4. 逐方向成员音频状态与进度加密密钥（仅 s 与 r 两端持有）
statusSalt  = Export("chirp-v6-audio-status-v2", C)
status(s,r) = K(statusSalt, pair(s,r), "chirp-v6-audio-direction-v2" || C || s || r, 32)
```

## 每帧语音棘轮（`chirp-voice-tree-v1`）

<AudioPipelineDiagram />

### 二叉树密钥派生与单向删除

每棵语音树覆盖帧号区间 `[0, 65536)`（根高度 `h = 16`）。要取出第 `i` 帧的 32B AES-256-GCM 叶钥，从覆盖 `i` 的未用子树节点逐层向下平分：

```text
info          = "chirp-voice-split-v1" || s || U8(16 - h) || U32(base)
left || right = K(C, parent_key, info, 64)   // left(32B), right(32B)
```

- 内存中无需预展开 65,536 个叶子：[`voice/tree.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tree.rs) 仅维护 **17 个未用区间槽位** + **16 个临时兄弟槽** + **1 片临时叶** + **32 个乱序迟到槽**（全由释放时自动覆写清零的 `Secret` 持有）。
- 发送端每分配一次帧号便立刻销毁旧父节点与已用叶，**哪怕随后关麦或换轮未发出也绝不复用**；用满 `65536` 帧后暂停发送直至下一轮，绝不回绕到 `0`。

### 语音线上传输帧格式与 115 字节 AAD

对于长度为 `N` 字节的完整 Opus 编码单元，保留首字节 `TOC` 供网络/解码感知并全量纳入认证，载荷固定增加 **`30 字节`**（Apple 限制单包上行封包后 ≤ `1100 字节`，即原 Opus ≤ `1070 字节`）：

```text
wire = TOC(1B) || AES-256-GCM_CT(N-1 B) || Tag(16B) || U16(i) || Nonce(12B)
AAD  = "chirp-voice-frame-v1" || C(48B) || s(32B) || TOC(1B) || U16(i) || Nonce(12B)  // 115 B
```

### 乱序窗口与 `audio_boxes` 静音进度推进

- **32 槽 / 500 ms 乱序容忍**：若接收端已到第 10 帧，先收到通过认证的第 12 帧，则将 `next` 推进至 `13` 并为跳过的第 `11` 帧保留迟到叶钥；若第 `11` 帧在首次跳过起 **500 ms** 内到达且仍在最近 **32 个位置** 内，可正常解密并销毁，重复的第 `12` 帧或认证失败包直接丢弃且不推进树。
- **静音期如何清理旧叶（37 字节 `audio_boxes`）**：若听众暂停收听导致收不到语音帧，设备每秒续媒体许可（最长 TTL `3s`）时会向 Go 互换由 `status(s, r)` 加密的 `37 字节` 状态包：

```text
plain = U8(state) || U64(echo) || U32(sent_next)   // 13 B
nonce = 0x00000000 || U64(seq)                     // 12 B
aad   = "chirp-voice-progress-v1" || C || s || r || U64(seq)
box   = U64(seq) || GCM_CT(13B) || Tag(16B)        // 37 B
```

收到严格递增且认证通过的 `sent_next` 后，接收端即便完全没收到音频也会把接收树向前推进并清理已越过的历史叶钥；`echo` 则用于检验界面上麦克风/收听开关图标的新鲜度（须命中最近 8 条本机发送记录且发出距今 < 5 秒）。

### 两套独立时钟与切换宽限

| 时钟起点 | 触发阈值与行为 |
| --- | --- |
| **上次切换后 `48s`** | 同名单自动开始准备下一轮（预留 12 秒建组） |
| **上次切换后 `60s`** | 全员就绪后开放 `accept` 并切换新轮（目标周期 60 秒） |
| **轮次创建后 `90s`** | 未提交候选作废；活动轮若达此龄启动紧急恢复建组 |
| **轮次创建后 `120s`** | 硬截止停用该轮（Go 与客户端各自独立计时，激活不重置密钥年龄） |
| **切轮旧语音宽限** | **同名单或纯增员**：仅原成员间保留至多 **`1 秒`** 紧邻旧轮迟到语音接收（取宽限、原许可、授权与 120s 硬截止最早值）；**减员、替换或撤权**：**`0 ms`** 立即截断；聊天与文件描述无旧轮宽限 |

## 群聊单链与逐接收人 MAC 封包

每条聊天或文件描述（总包上限 `16 KiB`，文字正文上限 `4096 字节` UTF-8）编码为确定性 CBOR 三元字节串数组：
1. `header = C([6, C, sender_entry, sequence, kind])`（`kind = 0` 文字，`kind = 1` 含钥附件描述）
2. `AES-256-GCM(key=msgKey, nonce=0x00*12, plaintext, aad=header)`（每条独立 `msgKey`，绝不复用）
3. 逐接收人拼接 `U8(recipient_index) || M(macKey(s, r), header || ct_with_tag || U8(recipient_index))`（每位接收人 `33 字节`，跳过发送者且保留原名单下标）

封包一旦完成即永久消耗该步链钥；发送失败**绝不自动沿原链重发**，防止对同一 `msgKey` + 零 nonce 加密不同明文或造成重复交付。

## 语音加密带宽精确估算

每帧 Opus 增加的 **`30 字节`**（16B 标签 + 2B 帧号 + 12B 随机 nonce）不含媒体本身或 UDP/RTP 头，在持续发包假设下：

| 假设打包周期 | 每秒包数 | 单路增加码率 | 单路每小时增量 | 5 人全双工（发 1 收 4）单机每小时增量 |
| --- | ---: | ---: | ---: | ---: |
| `10 ms`（Apple 无显式 `ptime` 时偏好） | `100 pkt/s` | `24 kbit/s` | `10.8 MB` | `54.0 MB` |
| `20 ms`（Opus 常见默认） | `50 pkt/s` | `12 kbit/s` | `5.4 MB` | `27.0 MB` |

此外，5 人房每秒续许可携带 4 项 `37 字节` `audio_boxes`（单个 CBOR 数组 `1 + 4 × (2 + 37) = 157 B`），双向合计每小时约 **`1.13 MB`** 隧道控制开销（详见 [`voice-frame-bandwidth.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/progress.rs) 相关计算）。

## 与 Signal 协议架构的客观技术对比

Signal（PQXDH / Double Ratchet / Sender Keys）是异步即时通讯领域的行业标杆，而 Chirp V6 面向的是**自托管、强在线、最多 10 人的实时加密语音与即时协作房间**。两者面对不同的场景约束，做出了不同的密码学权衡：

| 维度 | Signal（PQXDH + Double Ratchet / Sender Keys） | Chirp V6（PQ Tunnel + OpenMLS `0x0022` + Voice Tree） |
| --- | --- | --- |
| **后量子覆盖面** | PQXDH 仅在初始会话建立采用 **混合 ML-KEM-1024 + X25519**；后续棘轮步进与长期身份签名仍基于经典曲线（X25519 / Ed25519） | **全链路原生后量子**：内层自建 TLS 1.3（ML-KEM-1024 + ML-DSA-87）、站点 PKI、设备链、PQ-SAS、`pqKK` 与每轮 OpenMLS `0x0022` 均无经典密码降级 |
| **群组前向保密与愈合（PCS）** | 群组文本基于 Sender Keys（依赖成员变更时主动重分发，非定期全组自动重协商）；通话使用相对长周期媒体密钥 | **时间 + 事件双触发强制重建**：即便成员完全不变，每 **60 秒** 自动运行全新 OpenMLS `0x0022` 建组（120 秒硬截止）；减员零宽限立刻截断 |
| **实时语音细粒度棘轮** | 实时语音帧通常共享单轮/单通话级媒体密钥 | **每帧单向二叉树棘轮**：单轮内每个 Opus 编码单元消耗独立叶钥并立即覆写删除，兼顾 32 槽 / 500 ms 乱序容忍与静音期 `audio_boxes` 进度清理 |
| **群聊可否认性** | Sender Keys 群消息对每条消息附带长期/半长期 Sender Signature Key 签名，接收方可向第三方验签 | 长期 ML-DSA-87 从不签发消息；OpenMLS 叶密钥每轮临时生成且未由长期键签名；群聊使用基于 `pqKK` 的**逐接收人对称 HMAC**（详见 [可否认性设计](/reference/deniability)） |
| **适用边界与取舍** | 极擅长**大规模异步离线投递**与免管理员公开互联网社交 | Chirp V6 **不支持离线消息与历史漫游**，强依赖在线互验与 10 人小房间上限，换取极窄的密钥暴露窗口与极简的零信任服务端 |

## 单把密钥泄露的影响范围

| 泄露材料（假设仅此项泄露） | 受影响的精确边界 |
| --- | --- |
| 单把语音叶钥 | 仅限该轮、该发送者、**该单一帧号**（无法推算前后帧） |
| 某段语音子树或树根 | 该子树覆盖的帧区间或该轮该发送方向全部未删帧 |
| 单条文字 `msgKey` | 仅限该一条正文（若是类型 `1` 文件描述，则附带暴露该文件密钥） |
| 某发送者当前聊天 `chain_i` | 从步骤 `i` 到 **本轮结束（≤ 60～120s）** 该发送者的后续消息；已删历史链钥不可逆推 |
| 单个附件文件密钥 | 仅限该文件记录及派生的缩略图；不受后续房间换钥收回 |
| 整轮 OpenMLS 私有状态 | 可重新导出该轮各方向语音材料与聊天链起点，但仍不含两两 `pair(s, r)` 对称认证秘密，且无法推导下一轮 |

---

**参考源码**：[`Client/apple/MLS/native/src/room.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) · [`Client/apple/MLS/native/src/security.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/security.rs) · [`Client/apple/MLS/native/src/voice/tree.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tree.rs) · [`Client/apple/MLS/native/src/voice/frame.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/frame.rs) · [`Client/apple/MLS/native/src/voice/progress.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/progress.rs) · [`internal/group/schedule.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/schedule.go)
