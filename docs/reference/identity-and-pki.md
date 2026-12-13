---
description: Chirp V6 站点 PKI 离线根与在线代次、COSE_Sign1 账号设备信任链（≤8）、三种二维码 URI、四包承诺 PQ-SAS、设备配对与 5 分钟领取、60 秒授权快照与加密好友表同步规范。
---

# 站点 PKI、设备信任与同步

Chirp V6 以**显式密码学信任链**取代了 V5 的 Passkeys / WebAuthn 体系：站点有自己的离线根与可轮换在线密钥，每个个人账号有自己的 ML-DSA-87 账号根与可逐级签发、最深 8 层的设备证书链，而所有成员间的房间端到端加密都锚定在**具体设备的证书指纹**之上。

## 站点与账号两套后量子 PKI 体系

<DeviceTrustTreeDiagram />

### 1. 站点两级 PKI（离线根 → 在线证书代次）

- **离线站点根（ML-DSA-87）**：仅在 `chirp init` 时生成，32 字节根种子立刻用 Argon2id + AES-256-GCM 封装进离线 `server-root.chirproot`；常驻服务绝不持有站点根私钥。
- **在线证书与委托（`generation = 1, 2, ...`）**：每次 `init` 或 `rotate-online-key` 由离线根签发一份有效期 **1 个日历年** 的 `delegation.cose`（COSE_Sign1，`{1: -50}`）与对应在线证书 `online.der`、在线签名私钥 `online.key`，再由在线私钥签署绑定该委托 SHA-384 摘要的 `manifest.cose`。
- **单调代次防回退**：客户端按归一化后的 `(host, port)` 记住首次确认的 `sid`、`root` 公钥 SHA-384 指纹与已见最高 `generation`。正常轮换在线证书时 `chirp://connect` 连接码逐字不变；同一地址更换站点根、实例号或代次回退均会被客户端立即拦截。

### 2. 账号根与三用途隔离的设备证书链（≤ 8 层）

每个账号拥有 32 字节随机 `account_id`、ML-DSA-87 **账号根密钥**（仅存于注册/恢复时的本地操作与 `.chirpkey`，不保存在日常设备钥匙串中）以及 32 字节 **好友表同步密钥**。

每台设备由账号根（注册/恢复首台）或已登记有效上级设备（本人配对）签发一张 COSE_Sign1 设备证书，证书链从根到叶严格排列，**最大深度 8 张**；设备指纹定义为**末张完整 COSE 设备证书字节的 SHA-384（96 位十六进制）**。每张设备证书独立绑定三把不同用途的公钥（服务端全局查重，防止同一公钥换号或混用）：

| 设备密钥对 | 算法 | 唯一允许的用途 |
| --- | --- | --- |
| **签发密钥（Sign）** | ML-DSA-87 | 为本人的另一台设备签发子设备证书；对本人其他设备签署永久撤销声明 `revoke` |
| **登录密钥（Login）** | ML-KEM-1024 | 解封装服务端发来的激活与登录挑战，结合 48B TLS 绑定值计算 HMAC-SHA384 |
| **互认密钥（Peer）** | ML-KEM-1024 | 好友核验、本人配对的四包承诺 PQ-SAS，以及房间内两两 `pqKK` 握手 |

## 三种二维码与 URI 格式

三种 URI 均把字段放在 URL 查询串中，二进制字段使用**无填充 Base64URL** 编码（Apple 客户端限制单码最多 `4096` UTF-8 字节）：

| URI 前缀 | 用途与查询字段 | 操作者必须亲自核对 |
| --- | --- | --- |
| `chirp://connect` | 连接站点：`v=6, origin, sid, root`（站点根公钥 SHA-384 指纹） | 独立信道核对站点地址与 `root=` 完整字符（区分大小写） |
| `chirp://verify` | 好友设备核验：`sid, origin, account, device, fingerprint` | 确认对方本人身份，并在扫码后**仍须逐组核对三组四位数字** |
| `chirp://pair` | 本人新设备配对：`sid, origin, session, hash`（中继会话号与新机候选材料 SHA-384） | **仅扫描自己本人控制的新硬件**，核对三组数字后签发子证书（切勿替好友扫码） |

::: tip 三种比对值切勿混淆
- **服务器根指纹**：Base64URL 字符串，用于连接站点时核对 `root=`。
- **完整设备证书指纹**：96 位十六进制字符，用于管理员审批注册/恢复与核验设备详情（通话中的 12 位短指纹仅为前 12 位缩写）。
- **当次核验安全码**：三组四位数字（`0000`～`8191`，含前导零），由四包承诺 PQ-SAS 当次动态派生。
:::

## 四包承诺 PQ-SAS 与本人设备配对

<VerificationFlowDiagram />

### 好友核验要点

- 发起方与接受方经服务端 `/sas/open` → `/sas/join` → `/sas/send` / `/sas/next` 中继 4 个承诺消息包，防止任一方在看到对方随机数后再挑选己方随机值操纵短码。
- 双方从共享协商材料导出 39 位熵，映射为**三组 `0000`～`8191` 的四位十进制数**（逐位读出，含前导零）并互相校验角色确认标签。
- 好友核验自发起起最多 **10 分钟** 有效；等待期间本机不可同时发起另一份核验。确认后双方各自填写单行私人备注（≤ 64 字节 UTF-8）并写入加密好友表。

### 本人新设备配对与 5 分钟领取

- **新机**生成新设备 ID 与三对新密钥，调用 `/sas/open` 展示 `chirp://pair`（含 `pair-candidate` 摘要），限时 **5 分钟**。
- **已登录旧机**扫码并核对三组数字，通过本机系统认证后，用旧机的 ML-DSA-87 签发密钥签出子设备证书（检验链长 ≤ 8），用协商密钥封装 **32 字节好友同步密钥**（**绝不传输账号根种子**），并经 `/pair` 登记至服务端。
- **新机**通过 `/pair/pickup` 凭一次性领取码摘要取回证书链与加密同步密钥；若网络中断，可点击「检查这次配对并登录」查询领取结果，切勿未核对就盲目重配。

## 60 秒挑战授权快照与永久撤销

客户端每 **20 秒** 通过 `/status` 携带新的 **32 字节随机挑战** 查询自己与相关联系人的最新授权状态。服务端用当前在线密钥签发有效期 **60 秒** 的 COSE_Sign1 `device-status` 快照（在线证书剩余寿命 ≤ 60 秒时拒绝签发完整快照），包含：
- `generation`、32B `challenge`、签发/建议刷新/过期时间戳；
- `members.revision`（该账号单调递增的授权版本号）；
- `account`、账号根、`device`、完整证书链、`banned`（账号封禁标志）、`revoked`（设备撤销标志）及可选本人撤销证据 `[revoke.cose, issuer_chain]`。

**永久撤权规则**：
- **本人撤销**：由同一账号的另一台有效设备签署 `revoke` COSE 声明（不可撤销当前正在使用的设备）；**撤销父设备不会连带撤销它此前已经成功登记的子设备**，丢失父设备后需逐台核查子设备。
- **管理员封禁**：`/admin/ban-device` 停用单台设备，`/admin/ban-account` 永久封禁整户（阻止 `.chirpkey` 恢复）；两者均不可逆，并受「禁止清除全站最后一台可用管理员设备」约束。
- **客户端永久记忆**：客户端本地一旦确认某账号被永久封禁或某设备被永久撤销，会将其记入本地授权历史，即使未来遭遇回放攻击也拒绝重新信任。

## 加密好友表同步（`/sync/get` 与 `/sync/put`）

好友列表（含已核验设备的账号 ID、设备 ID、完整证书指纹与私人备注）在同账号的多台设备之间通过服务端密文同步：

- **端到端加密**：使用 32 字节 `sync_key`（注册生成、存入 `.chirpkey` 并随配对安全分发）在本地 AES-256-GCM 加密，服务端只保存版本号 `account_sync.version` 与密文 `sealed`，**看不到好友关系图或私人备注**。
- **CAS 乐观并发与同版异文防护**：更新好友表通过 `/sync/put` 携带预期旧版本号做原子递增；客户端拉取 `/sync/get` 后除拒绝版本倒退外，若本地已记录某版本号对应的密文 SHA-384 摘要，还拒绝**同一版本号下出现不同密文**（触发 `CLIENT_AUTHORIZATION_STALE` 告警）。
- **与配对/恢复的关系**：新配对或恢复的设备可立即拉取并解密自己的好友表认出旧好友，但**好友那边仍须为你的这台新设备单独做一次 PQ-SAS 核验**——因为 Chirp 信任的是具体设备证书而非泛化账号。

---

**参考源码**：[`internal/identity/protocol.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go) · [`internal/store/devices.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) · [`Client/apple/MLS/native/src/identity.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/identity.rs) · [`Client/apple/Shared/SocialIdentity.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/SocialIdentity.swift) · [`Client/apple/Shared/AuthorizationAuthority.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AuthorizationAuthority.swift)
