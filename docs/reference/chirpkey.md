---
description: Chirp V6 恢复与根备份格式（Format v2）技术规范：确定性 CBOR 封装、Argon2id + AES-256-GCM 精确参数、.chirpkey 与 server-root.chirproot 差异及常见排障。
---

# 恢复与根备份格式（v2）

Chirp V6 将个人账号恢复文件（`.chirpkey`）与服务器离线根备份（`server-root.chirproot`）统一收敛为 **Format v2 确定性 CBOR 封装格式**（Go 与 Rust 共用同一套编解码与跨语言向量验证）。旧版 V5 恢复文件与早期仅含 64 字节明文的开发版备份均无法在 V6 客户端或服务端读取。

<ChirpKeyLayoutDiagram />

## Format v2 二进制结构与精确密码参数

整个文件是一段确定性 CBOR 数组（`version = 2`），记 `C(x)` 为确定性 CBOR 编码：`kind` 与 `origin` 为文本串，其余字段（除整数 `2`）均为原始字节串：

```text
header = [2, kind, sid, origin, salt, nonce]
file   = C([2, kind, sid, origin, salt, nonce, ciphertext_with_tag])
```

| 字段 / 参数 | 规范取值与说明 |
| --- | --- |
| **`version`** | 固定整数 `2` |
| **`kind`** | `"chirpkey"`（个人账号恢复）或 `"chirproot"`（站点离线根备份） |
| **`sid`** | 32 字节站点实例编号（明文可见，用于防跨站误用） |
| **`origin`** | 签发时使用的 HTTPS 站点地址原文（明文可见；不含服务器根指纹，连接时仍须独立核对站点） |
| **`salt`** | 每份文件独立随机生成的 16 字节盐 |
| **`nonce`** | 每份文件独立随机生成的 12 字节 AES-GCM nonce |
| **口令要求** | 按 UTF-8 字节计数 **`16～1024` 字节**（含空格，不自动归一化外观相近字符） |
| **密钥派生（KDF）** | **Argon2id**：内存 `65536 KiB`（64 MiB）、迭代 `3` 轮、并行度 `4`，派生 32 字节密钥 |
| **认证加密（AEAD）** | **AES-256-GCM**，以 `C(header)` 作为附加认证数据（AAD），密文末尾追加 16 字节认证标签 |
| **文件大小上限** | Apple 客户端读取个人 `.chirpkey` 时仅接受非空且 ≤ **`4096` 字节**的普通文件 |

### 两种备份的明文载荷对比

| 特性 | `.chirpkey`（`kind = "chirpkey"`） | `server-root.chirproot`（`kind = "chirproot"`） |
| --- | --- | --- |
| **保管人** | 个人账号持有者 | 站点运维者（离线介质） |
| **明文布局（96B / 32B）** | `account_root_seed (32B) \|\| sync_key (32B) \|\| account_id (32B)`（加 16B 标签共 **`112 B`**） | `server_root_seed (32B)`（加 16B 标签共 **`48 B`**） |
| **默认文件名** | `<昵称>_<平台>_YYYY-MM-DD.chirpkey`（暴露昵称，可自由改名） | `server-root.chirproot` |
| **恢复能力** | 在原站点签发新设备证书并提交 `/recover` 审批、解密原好友表 | 在停机的原站点数据库上运行 `chirp rotate-online-key` 签发下一代在线证书 |
| **额外前置条件** | 原站点存在已激活且未封禁的账号记录，且须**管理员批准** | 历史连续的 `chirp.db`、`data/keys/` 与 `livekit.keys` |
| **绝不包含的内容** | 原设备私钥、房间密钥、聊天历史、通话录音、本地防回退历史 | 在线代次、数据库、LiveKit 凭据、管理员审批权限 |

## 换机优先选配对 vs 使用 `.chirpkey` 恢复

| 对比项 | 本人已有设备配对（`chirp://pair`） | 使用 `.chirpkey` 恢复（`/recover`） |
| --- | --- | --- |
| **是否需要旧设备在线** | 是（旧机扫描新机配对码并核对三组数字） | 否（全设备丢失时使用） |
| **是否需要管理员审批** | **否**（旧机直接签发子设备证书，链深 ≤ 8） | **是**（管理员核对 64 位申请号与 96 位指纹后批准） |
| **是否传递账号根种子** | **否**（仅安全交付子证书与 32B 好友同步密钥） | 本地从 `.chirpkey` 临时解出根种子签发证书，绝不上传至站点 |
| **好友设备重新核验** | 好友仍须为你的新设备做一次 PQ-SAS 核验 | 好友仍须为你的新设备做一次 PQ-SAS 核验，且新机无旧授权防回退历史 |

::: warning 注册导出后的回读校验与防覆盖
日常设备钥匙串**不保存账号根种子**，因此注册完成后无法从已登录设备重新导出 `.chirpkey`。注册时客户端强制要求先保存文件、再通过系统选择器重新选中并逐字节回读解密校验，确认与当前注册账号匹配后才允许提交审批。退出流程后重新开始注册会生成全新账号——切勿用新注册的备份覆盖已获批账号的备份。
:::

## 常见故障排查

| 现象 | 原因与处理 |
| --- | --- |
| **「无法读取文件」** | 确认文件已从网盘完整下载到本地且为 ≤ 4096B 的常规文件 |
| **「文件与本次申请不符」** | 注册回读校验必须选中刚导出的那一份，哪怕同天同昵称的另一份备份也不匹配 |
| **「无法校验恢复文件」** | 核对是否连错站点（同域名重建的新站 `sid` 不同）、文件是否损坏或密码原文不一致；改扩展名无法转换旧版 V5 格式 |
| **注册已批却无法恢复** | 首次注册的审批与激活是两步；未激活的账号不可走恢复，须回原申请设备点「解锁并登录」激活 |
| **文件与口令同时疑似泄露** | 持文件与口令者可离线签发合法证书并解开密文好友表；应通知管理员暂停审批可疑恢复，**因恢复不会更换账号根与同步密钥**，确认失陷后应封禁旧账号并另建新号重新核验 |

---

**参考源码**：[`internal/identity/recovery.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/recovery.go) · [`Client/apple/MLS/native/src/recovery.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/recovery.rs) · [`Client/apple/Shared/RecoveryFile.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RecoveryFile.swift) · [`scripts/identity-vectors/interop_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go)
