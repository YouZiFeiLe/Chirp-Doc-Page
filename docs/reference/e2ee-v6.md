---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6 全面后量子端到端加密深度规范：OpenMLS 0x0022、chirp-room-security-v1 加密核验报告、chirp-voice-tree-v2 同名单无感换轮、16 层逐帧语音密钥树、带宽估算与 Signal 客观对比。
---

# V6 后量子端到端加密

Chirp V6 将房间内全部通信内容切换为 **NIST 标准化后量子密码原语（[ML-KEM-1024](https://csrc.nist.gov/pubs/fips/203/final) + [ML-DSA-87](https://csrc.nist.gov/pubs/fips/204/final)）** 与 **256 位对称密码强度（[AES-256-GCM](https://datatracker.ietf.org/doc/html/rfc5116) + SHA-384 / [HKDF-SHA384](https://datatracker.ietf.org/doc/html/rfc5869) / HMAC-SHA384）**，并结合了两个针对实时多人语音房精心设计的升级：

- **`chirp-room-security-v1`**：用服务端盲转的定长加密核验报告取代房外强制加好友门槛，让合法成员可直接进入端到端加密房间，同时精确感知全房的「安全等级受限 / 已就绪」状态。
- **`chirp-voice-tree-v2`**：在保持每约 60 秒独立重建 [OpenMLS（RFC 9420）](https://datatracker.ietf.org/doc/html/rfc9420) 群组与每帧消耗一把二叉语音叶密钥的同时，让同名单例行换轮做到音频与界面零感知无缝交接。

::: info 三层独立后量子防护边界
在理解房间内容加密时，建议区分 Chirp V6 中相互独立的三道后量子防线：
1. **内层控制隧道（客户端 ↔ Go）**：纯后量子 TLS 1.3，硬锁定 `ML-KEM-1024 + ML-DSA-87`，无经典回退。
2. **WebRTC 媒体传输跳（客户端 ↔ LiveKit `1.14.1`）**：`7882/UDP` 优先协商 **DTLS 1.3 + `X25519MLKEM768`** 混合后量子密钥交换（保留 `X25519` 回退），详见[媒体传输与 DTLS 1.3 协商](/reference/architecture#media-dtls-pq)。
3. **房间内容端到端加密（成员设备 ↔ 成员设备）**：由本页阐述的 **OpenMLS `0x0022` + `pqKK` + 16 层二叉语音树** 提供，与底层 DTLS 组完全解耦——即便传输跳回退到经典组，房间语音、文字与附件依然全程受纯后量子端到端密钥保护。
:::

## 四类房间内容的端到端保护总览

| 内容类型 | 加密原语与密钥来源 | 传输路径 | 接收端核验条件 |
| --- | --- | --- | --- |
| **实时语音** | 每位发言者独享一棵 16 层二叉密钥树（65,536 槽），**每帧消耗一把独立 32B AES-256-GCM 叶密钥** | 客户端 ↔ LiveKit `7882/UDP`（保留 1B [Opus](https://datatracker.ietf.org/doc/html/rfc6716) 首字节 TOC 并纳入 AAD 认证） | 音轨绑定、允许轮次唯一命中、`chirp_voice_valid_source` 源轮余量、帧号未重放、115B AAD 与 16B GCM 标签 |
| **房间文字** | 每位发送者维护一条单向消息链（HKDF-SHA384），**每条独立密钥** + **逐接收者 32B HMAC-SHA384** | 经内层隧道 `/room/group/chat` 由 Go 转发 | 事件来源、本轮确认摘要、严格连续序号、发给本机的对称 MAC 与 GCM 标签 |
| **图片缩略图** | 由随机 32B 文件密钥经 HKDF-SHA384 派生独立 32B 子密钥（AES-256-GCM，≤ 6 KiB） | 随类型 `1` 聊天包内的文件描述先行送达 | 聊天层全部校验 + 缩略图独立 GCM 认证（AAD 含 `"thumbnail"`） |
| **文件与原图** | 每个文件独立随机 32B AES-256-GCM 密钥，按 `256 KiB` 明文记录分段加密 | 文件密钥与整份密文 SHA-384 随类型 `1` 聊天包交付，密文按 `1 MiB` 块经外层 HTTPS 凭票续传 | 预留时锁定的正式名单摘要、分块 SHA-384、全文件密文 SHA-384 与每条记录 16B GCM 标签 |

## 房间安全等级与同名单无感换钥原理图

<RoomSecurityAndRotationDiagram />

## 两层密钥体系与 60 秒 × 逐帧双尺度棘轮 {#dual-scale-ratchet}

<KeyHierarchyAndRotation />

## 从 `pqKK` 到 OpenMLS `0x0022`：精确派生公式

下文记 `C(x)` 为确定性 CBOR 编码，`H(x)` 为 SHA-384（48 字节），`M(k, m)` 为 HMAC-SHA384 的**前 32 字节**，`K(salt, ikm, info, n)` 为 HKDF-SHA384 输出 `n` 字节，`Export(label, context)` 为 OpenMLS 32 字节密钥导出，`||` 表示字节拼接，所有整数均为无符号大端。

### 1. 两两 `pqKK` 通道与建组上下文绑定

每当房内任意一对设备缺少本场次可复用的两两通道时，设备 ID 较小的一方发起三包 **`pqKK`** 握手（以 ML-KEM-1024 结合双方已验证的长期互认公钥与临时公钥，绑定 32B `session`、站点、双方 `entry_id` 与完整证书指纹），导出两个方向的独立秘密 `pair(s, r)` 与 `pair(r, s)`。同一场次中成员不变的例行换轮直接复用已建好的 `pqKK` 通道，不必每分钟重复 45 对握手。

每一轮候选都从零创建全新的 OpenMLS 群组（强制锁定后量子草案套件 **`0x0022`**：`ML-KEM-1024 + AES-256-GCM + SHA-384 + ML-DSA-87`，**没有任何经典算法回退路径**）。成员按 `entry_id` 字节升序排列（首项创建组；单人组 `epoch = 0`，多人组合并一次 Add 提交后 `epoch = 1`），建组上下文严格绑定应用协议、语音套件、名单修订号与切换类型：

```text
S            = ["chirp-room-security-v1", sid, origin, room_id, session]
R            = [[entry, account, device_id, verified_cert_hash], ...]
T            = [kind, base, roster_revision]
               // 仅 kind="rotate" 时 base 为当前活动轮，first / add / rebuild 均为 null
               // first / add 使用 roster_revision + 1，rotate / rebuild 使用当前 roster_revision
J            = H(C(["chirp-voice-tree-v2", sid, origin, room_id, session,
                    candidate_id, [[entry, device_id, verified_cert_hash], ...]]))
B            = H(C(["round", S, candidate_id, T, R, J]))
intent       = H("chirp-room-security-v1/intent" || B || creator_entry || C(fingerprints) || C(offers))
               // intent 同时作为本轮 OpenMLS Group ID
confirmation = H("chirp-v6-confirmation" || intent || epoch_authenticator)
consent(s,r) = M(pair(s,r), "round_consent" || intent || s || r)
ready(s,r)   = M(pair(s,r), "round_ready"   || confirmation || s || r)
```

每条提议编码为 `[entry, challenge(32B), ephemeral_leaf_pk, package_reference]`（创建者的引用为空字节串）。非创建者提交的 KeyPackage 上限 `32 KiB`、有效期上限 `120 秒`；创建者发布的 Welcome 上限 `256 KiB`。各端必须验完发给自己的全部 `ready(s, r)` 标签与候选加密核验报告后，才可提交 `accept`，并等待本机 `/room/events` 有序流下发 `switch`。

### 2. 全套本轮密钥派生表

设 `s` 为 32B 发送者入房号、`r` 为 32B 接收者入房号、`C` 为本轮 48B `confirmation`：

```text
// 1. 语音密钥树根（同组所有成员均可导出发送者 s 的方向，以支持 SFU 单发多转）
material(s)  = Export("chirp-v6-voice-tree-v1", C || s)
root(s)      = K(C, material(s), "chirp-voice-init-v1" || s, 32)

// 2. 聊天发送链起点与逐条推进（文字与类型 1 文件描述共用此链）
chain_0(s)   = Export("chirp-v6-chat-chain", s)
next || msg  = K("", chain_i, "chirp-v6-chat-step", 64)   // next(32B), msgKey(32B)

// 3. 逐接收者对称聊天认证密钥（仅 s 与 r 两端持有 pair(s,r)）
auth         = Export("chirp-v6-chat-auth", C)
macKey(s,r)  = K(auth, pair(s,r), "chirp-v6-chat-mac" || C || s || r, 32)

// 4. 逐方向成员音频状态与进度加密密钥（37B audio_boxes）
statusSalt   = Export("chirp-v6-audio-status-v2", C)
status(s,r)  = K(statusSalt, pair(s,r), "chirp-v6-audio-direction-v2" || C || s || r, 32)

// 5. 逐方向加密核验报告与同名单无感换轮密钥（26B / 42B / 35B）
readyKey(s,r)  = K(C, pair(s,r), "chirp-room-security-v1/ready"  || C || s || r, 32)
trustKey(s,r)  = K(C, pair(s,r), "chirp-room-security-v1/trust"  || C || s || r, 32)
rotateKey(s,r) = K(C, pair(s,r), "chirp-room-security-v1/rotate" || C || s || r, 32)
```

## 三类定长加密核验报告（`chirp-room-security-v1`）

为了让房内成员实时知道“全房 `N(N-1)/2` 对设备是否已完成双向核验”，同时**绝不把谁核验了谁泄露给服务端**，所有核验进度均封装在两两对称加密的定长密文盒中，由 Go 盲转：

| 阶段与字段 | 长度 / 方向 | 明文与防重放结构 | 作用 |
| --- | ---: | --- | --- |
| **候选 `ready` (`trust_boxes`)** | **`26 B`** | `U64(row_rev) \|\| U16(mask)` + 16B GCM 标签（零 nonce） | 建组就绪即声明本机此刻的逐位核验位图（位 `i` 对应名单 `R[i]`，自身与未用位恒为 0） |
| **活动 `permit` (`trust_boxes`)** | **`42 B`** | `U64(seq) \|\| GCM(U64(row_rev) \|\| U16(mask) \|\| U64(echo))` + 16B 标签 | 随每秒一次的许可续租互换，独立于 `37B audio_boxes`，用单调 `seq` 与回送 `echo` 校验实时新鲜度 |
| **同名单换轮 `accept` / `switch` (`rotate_boxes`)** | **`35 B`** | `GCM(U64(row_rev) \|\| U16(mask) \|\| U8(audio_state) \|\| U64(base_audio_seq))` + 16B 标签（AAD 绑定全员有序随机挑战 `Q`） | 把本机核验位图、麦克风/收听开关与上一轮最新音频状态序号打包进同名单换轮确认，确保切换瞬间绿标与开麦图标不闪烁 |

**房间安全等级判定规则**：
- 只有当房内**全部 `N(N-1)/2` 对设备**都收到了来自对方的双向、新鲜、认证通过的报告且对应位均为 `1` 时，界面才显示绿色的 **「安全等级已就绪」**（单人独自在房不展示 `0/0` 进度）。
- 只要存在任意一对尚未核验，房间即显示琥珀色的 **「安全等级受限」**（仍处于完整端到端加密状态，可正常通话、聊天与收发文件）；任一方从「已就绪」降级为「受限」时，所有受影响设备立即播放当前语言的安全降级语音警告（替换普通加入提示音），并在播报起播前**暂挡本机麦克风上行至多 `300 ms`**，待收到首帧混音起播回执、失败或超时后再放行新帧，暂挡期间的实时语音帧直接丢弃。

## 同名单无感换轮（`chirp-voice-tree-v2`）

在早期实现中，每 60 秒例行换轮切换到新组后，各端需要重新申请一次媒体许可并等首轮回声往返，偶发极短暂的音频或状态图标抖动。`chirp-voice-tree-v2` 通过四步原子接力彻底消除了这一空档，同时没有放宽哪怕一条安全边界：

1. **阶段 A（开放确认 · 约 60 秒）**：候选新组进入 `verify_ready` 后，各端调用 Rust ABI `74 (ROTATE_CHALLENGE)` 生成一次性 32 字节随机挑战 `Q`，经 `/room/group/readies` 上报给 Go。
2. **阶段 B（集齐挑战封装 35B 报告）**：Go 集齐全部成员的 `Q` 后，在房间状态中按名单顺序广播 `rotate_challenges`。各端调用 ABI `75 (ROTATE_REPORT)` 封装发给每位对端的 `35 字节` `rotate_boxes`（AAD 绑定本轮与全员 `Q` 列表），连同首份媒体许可请求一并经 `/room/group/accept` 提交。
3. **阶段 C（`switch` 原子激活与首装许可）**：Go 事务提交换轮后，在有序 `/room/events` 的 `switch.rotate_init` 中把收到的 `rotate_boxes` 与首份媒体许可 `grant` 一并送达各端（**仅例行同名单换轮且剩余寿命 `> 1 ms` 才附带 `grant`；恢复轮一律 `grant: null`**）。客户端先锚定单调时钟（ABI `68`），再调用 ABI `76 (ROTATE_ACTIVATE)` 一次性安装新轮、首份许可（若提交瞬间仍剩余 **`> 1000 ms`**，否则退回常规首申请）以及初始状态证明（有效期取 `min(tQ + 5s, tS + 1s, 首份许可截止)`）。
4. **阶段 D（四步快速回声接续）**：原子切换后，客户端立刻发起一次常规 `/room/group/permit`，随后按最小间隔 **`100 ms` / `200 ms` / `300 ms`** 补发最多 3 次快速续租，迅速收敛双向 `echo` 新鲜度，之后平滑恢复每秒一次的常规节律。

在整个切换过程中，**采集与降噪流水线（AEC / AGC / RNNoise / Opus 编码器）仅在名单、媒体别名、音频输入与授权许可完全连续时才保持复用**；`rotate_boxes` 中附带的 `base_audio_seq` 则确保旧的切换包绝不会覆盖刚刚发生的静音/开关麦操作。

## 每帧语音棘轮与源轮核验

<AudioPipelineDiagram />

### 二叉树密钥派生与原地置零 {#binary-key-tree}

每棵语音树覆盖帧号区间 `[0, 65536)`（根高度 `h = 16`）。要取出第 `i` 帧的 32 字节 AES-256-GCM 叶密钥，从覆盖 `i` 的未用子树逐层向下拆分：

```text
info          = "chirp-voice-split-v1" || s || U8(16 - h) || U32(base)
left || right = K(C, parent_key, info, 64)   // left(32B), right(32B)
```

- [`voice/tree.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tree.rs) 始终只保留 **至多 17 个未用前沿子树槽位**（$O(\log N)$）、16 个临时兄弟槽、1 片临时叶与 32 个乱序槽，所有密钥均由释放时原地 `zeroize` 置零的 `Secret` 持有，内存中不会出现明文密钥迁移副本。
- 发送端每分配一次帧号便立刻销毁旧父节点与已用叶，**即便随后关麦或换轮未发出也绝不复用**；用满 `65,536` 帧后暂停发送直至下一轮，绝不回绕到 `0`。

### 线上传输格式与 `chirp_voice_valid_source` 逐帧源轮守门 {#per-frame-voice}

对于长度为 `N` 字节的 Opus 音频帧，保留 1 字节 `TOC` 供传输与解码感知并全部纳入 AAD 认证，每帧固定仅增 **`30 字节`**（Apple 限制封包后上行 ≤ `1100 B`，即原 Opus ≤ `1070 B`）：

```text
wire = TOC(1B) || AES-256-GCM_CT(N-1 B) || Tag(16B) || U16(i) || Nonce(12B)
AAD  = "chirp-voice-frame-v1" || C(48B) || s(32B) || TOC(1B) || U16(i) || Nonce(12B)  // 115 B
```

- **32 槽 / 500 ms 乱序窗口**：接收端最多为每个方向暂存 32 个被跳过的帧位置，单个缺口自首次跳过起满 **500 ms** 自动销毁；重放帧与验签失败帧直接丢弃且绝不推进接收树。
- **静音期进度推进（`37B audio_boxes`）**：每秒随 `/room/group/permit` 双向交换的 37 字节 `audio_boxes` 携带 `state || echo || sent_next`；即便听众暂未收听，也能按认证递增的 `sent_next` 向前清理已消耗的旧叶密钥。
- **严防新许可延长旧音频**：原生音频桥在向播放队列交付解码帧前，调用新增的 **`chirp_voice_valid_source`** C 接口核验该帧真实的 `source_round[32]` 与精确剩余毫秒数 `remaining_ms`——旧轮迟到帧始终受限于旧轮截止时间，**绝不会因为新轮刚刚拿到许可而被意外续命**。

### 两套独立时钟与切换宽限

| 时钟起点 | 触发阈值与行为 |
| --- | --- |
| **上次切换后 `48s`** | 同名单在后台提前 12 秒预建下一轮新组 |
| **上次切换后 `60s`** | 开放 `verify_ready`、交换 32B `Q` 与 35B 补充报告并原子 `switch` |
| **轮次创建后 `90s`** | 未提交候选作废；活动轮若达此龄启动恢复建组（恢复轮 `grant = null`） |
| **轮次创建后 `120s`** | 硬截止强制停用该轮（Go 与客户端各用休眠感知单调时钟独立计时） |
| **切轮旧语音宽限** | **同名单或纯增员**：原成员间保留至多 **`1 秒`** 紧邻旧轮迟到语音接收（取宽限、旧许可、授权与 120s 硬截止最早值）；**减员、踢出、撤权或身份变更**：**`0 ms`** 立即截断 |

## 群聊单链与逐接收者 MAC 封包

每条文字或文件描述（总包上限 `16 KiB`，文字正文上限 `4096 字节` UTF-8）编码为确定性 CBOR 三元字节串数组：
1. `header = C([6, C, sender_entry, sequence, kind])`（`kind = 0` 文字，`kind = 1` 含钥附件描述）
2. `AES-256-GCM(key=msgKey, nonce=0x00*12, plaintext, aad=header)`（每条消耗独立 `msgKey`，绝不复用）
3. 逐接收者拼接 `U8(recipient_index) || M(macKey(s, r), header || ct_with_tag || U8(recipient_index))`（每位接收者 `33 字节`，跳过发送者并保留原名单下标）

封包完成后即永久销毁该步链钥；发送失败**绝不沿原链重发**，杜绝同一 `msgKey` + 零 nonce 加密不同明文的风险。

## 语音加密与核验报告带宽估算

每帧 Opus 额外增加的 **`30 字节`**（16B 标签 + 2B 帧号 + 12B Nonce，不含媒体本身与 UDP/RTP 头）在持续发言时消耗如下：

| 打包周期 | 每秒包数 | 单路增加码率 | 单路每小时增量 | 5 人全双工（发 1 收 4）单机每小时增量 |
| --- | ---: | ---: | ---: | ---: |
| `10 ms`（Apple 无显式 `ptime` 偏好） | `100 pkt/s` | `24 kbit/s` | `10.8 MB` | `54.0 MB` |
| `20 ms`（Opus 常见默认） | `50 pkt/s` | `12 kbit/s` | `5.4 MB` | `27.0 MB` |

此外，在 5 人房中，每秒随 `/room/group/permit` 交换的 4 份 `37B audio_boxes` 与 4 份 `42B trust_boxes` 双向合计每小时仅约 **`2.4 MB`** 隧道控制流量，几乎不构成带宽负担。

## 与 Signal 协议架构的客观技术对比

[Signal 协议](https://zh.wikipedia.org/wiki/Signal%E5%8D%8F%E8%AE%AE)（PQXDH / Double Ratchet / Sender Keys）是异步即时通讯领域的行业标杆，而 Chirp V6 面向的是**自托管、强在线、最多 10 人的实时端到端加密语音与即时协作房间**。两者的设计目标与密码学取舍如下：

| 维度 | Signal（PQXDH + Double Ratchet / Sender Keys） | Chirp V6（PQ Tunnel + OpenMLS `0x0022` + Voice Tree v2） |
| --- | --- | --- |
| **后量子覆盖面** | PQXDH 在初始建链使用**混合 ML-KEM-1024 + X25519**；后续棘轮与身份签名仍基于经典曲线（X25519 / Ed25519） | **全链路原生后量子**：内层 TLS 1.3、站点 PKI、设备链、PQ-SAS、`pqKK` 与每轮 OpenMLS `0x0022` 均锁定 ML-KEM-1024 / ML-DSA-87，无经典降级 |
| **群组前向保密与失陷愈合（PCS）** | 群聊文本基于 Sender Keys（通常在成员变动时重分发）；语音通话使用相对长周期媒体密钥 | **时间 + 事件双触发强制重建**：哪怕成员不变，每 **60 秒** 自动无感重建全新 OpenMLS `0x0022` 群组（120 秒硬截止）；减员零宽限立即截断 |
| **实时语音细粒度棘轮** | 实时语音帧通常共享单轮或单通通话的媒体密钥 | **每帧单向 16 层二叉密钥树**：每帧消耗一把独立叶密钥并原地置零，配合 32 槽 / 500 ms 乱序窗与静音进度推进 |
| **群聊可否认性** | Sender Keys 群消息附带长期/半长期 Sender Signature Key 签名，接收方可向第三方验签 | 长期 ML-DSA-87 绝不签业务消息；OpenMLS 叶密钥每轮临时生成；聊天与核验报告均采用基于 `pqKK` 的**逐接收者对称认证**（详见[可否认性设计](/reference/deniability)） |
| **适用边界与取舍** | 极擅长**大规模异步离线消息**与公开互联网社交 | Chirp V6 **不支持离线消息与云端漫游**，以强在线和 10 人小房间为前提，换取极窄的密钥暴露窗口与低运维成本 |

## 单把密钥泄露的影响范围

| 泄露材料（假设仅此项泄露） | 受影响的精确边界 |
| --- | --- |
| 单把语音叶密钥 | 仅限该轮、该发送者、**该单一帧号**（无法推算前后帧） |
| 某段语音子树或树根 | 该子树覆盖的帧区间或该轮该发送方向全部未删帧 |
| 单条文字 `msgKey` | 仅限该一条正文（若是类型 `1` 文件描述，则附带暴露对应文件密钥） |
| 某发送者当前聊天 `chain_i` | 从步骤 `i` 到 **本轮结束（≤ 60～120s）** 该发送者的后续消息；已删历史链钥不可逆推 |
| 单个附件文件密钥 | 仅限该文件记录及派生的缩略图；不受后续房间换轮收回 |
| 整轮 OpenMLS 私有状态 | 可重新导出该轮各方向语音材料与聊天链起点，但仍不含两两 `pair(s, r)` 对称认证秘密，且无法推导下一轮 |

---

**参考源码**：[`Client/apple/MLS/native/src/room.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) · [`Client/apple/MLS/native/src/reports.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/reports.rs) · [`Client/apple/MLS/native/src/reports/rotation.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/reports/rotation.rs) · [`Client/apple/MLS/native/src/voice/tree.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tree.rs) · [`Client/apple/MLS/native/src/voice/frame.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/frame.rs) · [`internal/group/rotation.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/rotation.go)
