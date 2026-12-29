---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6 站点 PKI 离线根与在线代次、COSE_Sign1 设备证书链（≤8）、两种二维码 URI、有限 CBOR-seq 授权目录、信任库 v1（48B 根摘要与账号级备注）、房内 PQ-SAS、本地移除信任、只读黑名单与自助删号规范。
---

# 站点 PKI、设备信任与同步

Chirp V6 以 **显式后量子公钥基础设施（[PKI](https://zh.wikipedia.org/wiki/%E5%85%AC%E9%92%A5%E5%9F%BA%E7%A1%80%E8%AE%BE%E6%96%BD)）** 与 **分层信任模型** 支撑全站身份：站点拥有离线根与可轮换的在线代次，每位成员拥有独立的 ML-DSA-87 账号根与最深 8 层的 [COSE_Sign1（RFC 9052）](https://datatracker.ietf.org/doc/html/rfc9052) 设备证书链。在最新 `chirp-room-security-v1` 架构下，所有成员设备先凭服务端签名授权目录建立首次固定信任（[TOFU](https://zh.wikipedia.org/wiki/%E9%A6%96%E6%AC%A1%E4%BD%BF%E7%94%A8%E4%BF%A1%E4%BB%BB)），再按需在房间内通过四包承诺后量子短码（PQ-SAS）升级为人工核验状态。

## 站点与账号两套后量子 PKI 体系

<DeviceTrustTreeDiagram />

### 1. 站点两级 PKI（离线根 → 1 年期在线代次）

- **离线站点根（ML-DSA-87）**：仅在 `chirp init`（或 `chirp init-demo`）时生成，32 字节根种子立即经 Argon2id + AES-256-GCM 封装进离线的 `server-root.chirproot`；常驻服务容器从不持有站点根私钥。
- **在线证书与委托（`generation = 1, 2, ...`）**：每次初始化或执行 `chirp rotate-online-key` 时，由离线根签发一份有效期 **1 个日历年** 的 `delegation.cose`（COSE_Sign1，受保护头 `{1: -50}`）以及配套的 `online.der` / `online.key`，再由在线私钥签署绑定该委托 SHA-384 摘要的 `manifest.cose`。
- **单调代次防回退**：客户端按归一化后的 `(host, port)` 永久记住首次确认的 `sid`、`root` 公钥 SHA-384 指纹与已见最高 `generation`。正常轮换在线证书时 `chirp://connect` 连接码逐字不变；同一地址更换站点根、实例号或代次回退都会被客户端立刻拦截。

### 2. 账号根与三用途隔离的设备证书链（≤ 8 层）

每个账号拥有 32 字节随机 `account_id`、ML-DSA-87 **账号根密钥**（仅存于注册/恢复时的本地操作与 `.chirpkey`，不保存在日常设备钥匙串中）以及 32 字节 **信任库同步密钥（`sync_key`）**。

每台设备由账号根（注册/恢复首台）或本人已登记的有效上级设备（配对）签发一张 COSE_Sign1 设备证书，证书链从根到叶严格排列，**最大深度 8 张**；设备指纹定义为**末张完整 COSE 设备证书字节的 SHA-384（96 位十六进制）**。每张设备证书绑定三把用途严格隔离的公钥，服务端对所有在用与已注销公钥全局查重，防止同一公钥换号或混用：

| 设备密钥对 | 算法 | 唯一允许的用途 |
| --- | --- | --- |
| **签发密钥（Sign）** | ML-DSA-87 | 为本人另一台硬件签发子设备证书；对本人其他设备签署永久撤销声明 `revoke` |
| **登录密钥（Login）** | ML-KEM-1024 | 解封装服务端发来的激活、登录与自助删号挑战，结合 48B TLS 绑定值计算 HMAC-SHA384 |
| **互认密钥（Peer）** | ML-KEM-1024 | 房内好友核验、本人新机配对的四包承诺 PQ-SAS，以及房间内两两 `pqKK` 握手 |

## 两种二维码与 URI 格式

`chirp-room-security-v1` 已**移除房外好友核验二维码（`chirp://verify`）、好友搜索与独立成员目录**——好友核验一律在房间内完成。目前全站仅保留**两种**二维码 URI（二进制字段均为无填充 Base64URL，客户端单码上限 `4096` UTF-8 字节）：

| URI 前缀 | 用途与查询字段 | 操作者必须亲自核对 |
| --- | --- | --- |
| `chirp://connect` | 连接站点：`v=6, origin, sid, root`（站点根公钥 SHA-384 指纹） | 通过独立信道逐字符核对站点 HTTPS 地址与区分大小写的 `root=` 指纹 |
| `chirp://pair` | 本人新设备配对：`sid, origin, session, hash`（中继会话号与新机候选材料 SHA-384） | **只扫描自己本人控制的新硬件**，核对三组四位数字后签发子证书（切勿替好友扫码） |

::: tip 三种常见比对值切勿混淆
- **服务器根指纹**：Base64URL 字符串，用于连接站点时核对 `root=`。
- **完整设备证书指纹**：96 位十六进制字符，用于管理员审批注册/恢复与核对设备详情（房内显示的 12 位短指纹仅为其前缀缩写）。
- **当次核验安全码**：三组四位数字（`0000`～`8191`，含前导零），由四包承诺 PQ-SAS 当次动态派生。
:::

## 房内四包承诺 PQ-SAS 与本人设备配对

<VerificationFlowDiagram />

### 1. 仅限房内的好友 PQ-SAS（绑定 `room_context`）

- 发起好友核验必须在同一间房内由两位**正式入房成员**发起（点击成员卡片或「查看安全状态」）。接受方调用 `/sas/join`（请求体上限 `512 B`）时，必须携带 6 字段房间上下文 `room_context`（`room, session, from_entry, to_entry, from_hash, to_hash`），服务端与双端核心均校验双方确为同一房间的正式成员。
- 四包承诺协议使用三路 ML-KEM-1024 封装并遵守“先承诺、后揭示”顺序，防止任一方抢先看到对方随机数后筛选短码；双方导出 39 位熵并映射为**三组 `0000`～`8191` 的四位数字**（须逐位读出前导零）。
- 单次好友核验自发起起限时 **10 分钟**；任一方离开房间或身份失效，核验自动中止。若双方数字不一致，本次核验立即失败并取消，但**不会破坏已有的端到端通话或原有信任记录**。

### 2. 本人新设备配对与 5 分钟领取

- **新机**生成新设备 ID 与三对新密钥，调用 `/sas/open` 展示 `chirp://pair`（含 `pair-candidate` 摘要），限时 **5 分钟**。
- **已登录旧机**扫码并核对三组数字，通过本机系统认证后，用旧机的 ML-DSA-87 签发密钥签出子设备证书（链深 ≤ 8），用协商密钥封装 **32 字节同步密钥**（**绝不传输账号根种子**），并经 `/pair` 登记至服务端。
- **新机**凭一次性领取码摘要调用 `/pair/pickup` 取回证书链与加密同步密钥并登录接管。若途中网络中断，请点击「检查这次配对并登录」核对结果，切勿盲目重配。

## 有限 CBOR-seq 授权目录与 60 秒挑战快照

为了让大站点不再受限于单响应体 256 KiB 上限（旧版单包目录在约 97 个账号后就会溢出），V6 将目标列表升级为**有限分块流式目录 `POST /status/targets`**：

- **严格有界流**：服务端在 `12 秒` 超时内按 `application/cbor-seq` 连续输出若干 `kind="account"` 项（每项携带完整 2592 字节账号根公钥及 `1～32` 台设备）和唯一结尾项 `kind="end"`（含汇总 `accounts`、`devices` 与相同 32B `snapshot` 标识），并以干净 EOF 结束。
- **硬上限与防截断**：单条 CBOR 项 ≤ `4096 B`、总流 ≤ `8 MiB`、最多 `2048` 个账号 / `8192` 台设备 / `2304` 个分片（超出返回 `413 DIRECTORY_LIMIT`）。客户端校验序号连续、快照一致、计数吻合且无尾随字节，任何半截流都会整体拒绝（`DIRECTORY_INVALID`）。
- **60 秒挑战签名快照（`POST /status`）**：客户端每 **20 秒** 携带新的 **32 字节随机挑战** 刷新自己与在房设备的 `device-status` COSE_Sign1 快照（有效期 60 秒；在线证书余命 ≤ 60 秒时服务端拒绝签发）。

## 信任库 v1（Trust Store v1）、首次固定与账号级备注

原先的好友同步表已演进为**端到端加密的信任库 v1**，以 `sync_key` 经 AES-256-GCM 加密并通过 `/sync/get` 与 `/sync/put` 做 CAS 乐观并发同步（服务端看不到明文与备注）：

- **约 15.7 倍容量跃升**：信任库不再为每个账号重复存放 2592 字节的完整 ML-DSA-87 根公钥，改为仅存 **48 字节 `root_hash`**（原始根公钥的 SHA-384 摘要），并把明文上限提升至 **`262,080 B`**（接近 256 KiB）——单设备账号容量从约 96 个大幅扩展到约 **1,506 个**（满载时报错 `TRUST_STORE_FULL`，客户端提供「管理未核验设备」清理入口）。
- **设备状态机与首次固定（TOFU）**：每条设备记录包含 `cert_hash`、`state`（`1 = seen` 首次见到，`2 = verified` 已完成人工短码核验）以及最近一次核验时的 `platform`。首次遇到合法设备时，客户端绝不在浏览房间或候场阶段写入信任库，**只在本地 OpenMLS `BUILD` 通过后、发布 Welcome 或提交 `ready` 之前**才将其批量固定为 `seen`。
- **账号级共享私人备注**：私人备注从原来的“按单台设备保存 ≤ 64B”升级为**按账号保存 `1～80` 个 Unicode 码点**，在同一账号名下所有已核验设备间共享，并在客户端界面优先显示。
- **CAS 与同版异文防护**：客户端持久化记录已接受的最高 `account_sync.version` 及对应密文的 SHA-384，同时拦截版本回退与“同版本号下替换不同密文”（`CLIENT_AUTHORIZATION_STALE`）。

## 本地「移除信任」与只读「设备黑名单」

为避免日常操作误伤正在进行的通话，同时明确区分“个人不信任”与“站点永久封禁”，客户端将两项能力彻底拆开：

| 机制 | 生效范围与同步行为 | 对当前通话与后续行为的影响 |
| --- | --- | --- |
| **移除信任（Remove Trust）** | **仅在本机生效**（不调用 `/sync/put`，不发给服务端） | 将该设备的本地核验位清零并隐藏账号备注；若双方正在同房，房间会按下一轮加密报告降为「安全等级受限」，**不会踢人或中断通话**，后续仍可随时在房内重新核验 |
| **设备黑名单（Blacklist）** | **只读视图**，完全来源于服务端签名并经本机核验的永久记录 | 仅展示已被管理员永久封禁的账号与已被撤销的设备；本地永久记忆，无法撤销或回退，阻止任何被封禁/撤销设备再进入新群组 |

## 永久撤销、管理员封禁与自助删除账号

- **本人撤销其他设备（`/revoke`）**：由同账号的另一台有效设备签署 `revoke` COSE 声明（不可撤销当前正在使用的设备）。**撤销父设备不会连带撤销它此前已合法登记的子设备**，丢失父设备后须逐台核查子设备。
- **管理员永久封禁**：`/admin/ban-device` 停用单台设备，`/admin/ban-account` 永久封禁整户（阻止 `.chirpkey` 恢复）；两者均不可逆，并受“禁止清除全站最后一台可用管理员设备”约束。
- **本人自助删除账号（`POST /account/delete/challenge` + `POST /account/delete`）**：现已在 **macOS、iOS/iPadOS、Windows 与 Android 全部四端**上线（入口位于「账号与设置 → 删除账号」）。成员登录状态下需通过本机设备登录私钥完成一轮绑定当前 TLS 隧道的 60 秒 ML-KEM-1024 挑战（请求上限 `128 B`）。若你是站点最后一位可用管理员，服务端会以 **`409 LAST_ADMIN`** 拒绝；否则在同一写事务内由触发器 `erase_member` 清空账号资料、头像、全部设备、审批记录、加密同步库、已上传附件及接收者行并释放昵称，仅在 `retired_identifiers` 中留下互不关联的 48 字节 SHA-384 摘要，防止原账号 ID、设备 ID 或公钥被再次注册。
  - **严格 CBOR `null` 回执确认**：为彻底杜绝网络闪断或旧网关响应造成“服务端未删、本机却先清空钥匙串”的误删风险，`200 /account/delete` 现精确返回 1 字节 **CBOR `null`（`0xf6`）** 作为成功回执（不再返回空映射 `{}`）。若客户端未收到精确的 `null` 回执（`CLIENT_ACCOUNT_DELETION_UNCERTAIN`），会保留本机身份并自动关闭自动登录，提示用户先核实状态再决定是否重试。

---

**参考源码**：[`internal/identity/protocol.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go) · [`internal/httpapi/directory.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [`internal/store/devices.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) · [`internal/store/account_deletion.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go) · [`Client/apple/Shared/TrustBook.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/TrustBook.swift) · [`Client/apple/Shared/StatusDirectory.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/StatusDirectory.swift)
