---
description: Chirp V6 完整协议接口与共享 Rust 原生 ABI 参考：外层路由、内层后量子 TLS 1.3 与确定性 CBOR 规范、全部业务与管理端点、HTTP 错误映射及 CHIRP_FRAME_ABI = 2 C 接口。
---

# V6 接口与原生 ABI 参考

本页面向客户端开发者与协议审阅者，浓缩整理 Chirp V6 的**外层 HTTP 路由、内层后量子 TLS 1.3 + 确定性 CBOR / COSE_Sign1 线协议、全量内层端点分类、错误码映射**以及共享 Rust 原生库的 **C ABI（`CHIRP_FRAME_ABI = 2`）**。

## 一、外层公网路由（Nginx 可见）

所有外层路径均不带查询参数；除首页与 `/assets/*` 支持 `HEAD` 外，其余均限定方法：

| 方法与路径 | 说明与响应 |
| --- | --- |
| `GET /`、`HEAD /` | 双语静态落地页（按 `Accept-Language` 返回简中或英文，带 `Content-Language` 与 `Vary: Accept-Language`） |
| `GET /assets/*`、`HEAD /assets/*` | 白名单静态资源：`home.css`、`chirp.png`、`tide.avif`、`tide-night.avif`、`tide.jpg` |
| `GET /livez` | `200` 表示 HTTP 进程存活 |
| `GET /healthz` | `200` 额外确认在线证书未过期且进程内存代次与数据库一致；否则 `503` |
| `GET /.well-known/chirp/v6` | `200 application/cbor`，返回发现材料 `{root, root_der, online_der, delegation, manifest}`（均为字节串）；证书/代次异常返回 `503` |
| `GET /v6/tunnel` | WebSocket 二进制升级入口，承载内层后量子 TLS 1.3 字节流 |
| `PUT /v6/transfers/{64-hex}/chunks/{index}` | 上传完整密文块（≤ 1 MiB，单次 HMAC Bearer 票据），成功 `204` |
| `GET /v6/transfers/{64-hex}/chunks/{index}` | 下载整块或单段 `Range`（单次票据），成功 `200` 或 `206` |

## 二、内层后量子隧道与确定性 CBOR 规则

### 1. 内层 TLS 1.3 严格参数

| 版本 | 密码套件 | 密钥交换 | 服务端签名 | ALPN | 通道导出绑定 |
| --- | --- | --- | --- | --- | --- |
| `TLS 1.3` | `TLS_AES_256_GCM_SHA384` (`0x1302`) | `ML-KEM-1024` (`0x0202`) | `ML-DSA-87` (`0x0906`) | `h2` | 48B `EXPORTER-Chirp-v6-binding`（上下文 `C([sid, origin])`） |

- 仅服务端出示证书，禁用会话恢复与 0-RTT；SNI 为 Origin 主机名（IP 地址留空）。
- WebSocket 读上限 `256 KiB` / 写上限 `64 KiB`；内层握手服务端超时 `10s`；HTTP/2 最大并发流 `32`、单帧 `256 KiB`、`ReadIdleTimeout 20s`、`PingTimeout 10s`、`WriteByteTimeout 15s`、空闲 `5m`。

### 2. 内层请求编码与体积上限

- 内层全部为 **`POST`**，无 `/v6` 前缀与查询串；除 `/room/signal`（`application/vnd.chirp.signal`，4 字节大端长度前缀 protobuf）外，均要求精确 `Content-Type: application/cbor`。
- **空参数必须发 `a0`（空 CBOR 映射 `{}`）**，空请求体直接报 `400`。
- **确定性 CBOR 校验**：映射键按编码后字节序严格排序，Go 解码后按目标结构重编码逐字节比对；拒绝重复键、未知字段、不定长编码、多余标签或尾随字节；嵌套深度 ≤ `16`，单映射 ≤ `32` 对，单数组 ≤ `32` 项；普通响应上限 `257 KiB`。
- **事件流编码**：`/events`、`/room/events`、`/files/events` 返回无分隔符的 `application/cbor-seq`，由客户端按完整对象边界逐个读取。

| 路径分组 | 单次请求体上限 |
| --- | --- |
| `/sas/next`、`/sas/join`、`/sas/cancel`、`/sas/decline` | `256 B` |
| `/room/group/report` | `4 KiB` |
| `/sas/send`、`/room/group/pair` | `5 KiB` |
| `/sas/open` | `8 KiB` |
| `/room/group/chat` | `17 KiB`（内嵌聊天包 ≤ `16 KiB`） |
| `/room/group/offer` | `36 KiB`（内嵌 KeyPackage ≤ `32 KiB`） |
| `/room/group/publish` | `257 KiB`（内嵌 Welcome ≤ `256 KiB`） |
| 其余内层 CBOR 请求 | `256 KiB` |

### 3. COSE_Sign1 签名对象格式（Tag 18）

受保护头固定确定性编码 `{1: -50}`（ML-DSA-87），未保护头 `{}`，外部 AAD 为空，载荷统一为 `[6, kind, sid, origin, ...]`：

| `kind` | 签发者 | 载荷后续元素 |
| --- | --- | --- |
| `delegation` | 站点离线根 | `generation, not_before, not_after, online_verify_pk` |
| `manifest` | 站点在线密钥 | `generation, SHA-384(delegation.cose)` |
| `device` | 账号根 / 上级设备 | `account_id, device_id, parent_digest, sign_pk, login_pk, peer_pk` |
| `revoke` | 本人其他设备 | `account_id, issuer_cert_digest, target_device_id, target_cert_digest` |
| `device-status` | 站点在线密钥 | `generation, challenge(32B), issued_at, refresh_at, expires_at, revision, account, account_root, device, cert_chain, banned, revoked, evidence` |

## 三、内层业务与管理端点全览

| 分组 | 核心路径 | 主要职责 |
| --- | --- | --- |
| **注册、恢复与登录** | `/register`、`/recover`、`/request`、`/activate/challenge`、`/activate`、`/login/challenge`、`/login`、`/logout` | 审批申请与查询（无需登录凭 64-hex 查询回执）、激活、绑定本次 TLS 的 ML-KEM-1024 + HMAC-SHA384 登录（含 `only_if_idle`） |
| **设备、资料与同步** | `/me`、`/devices`、`/revoke`、`/status`、`/sync/get`、`/sync/put`、`/profiles`、`/profile/name`、`/profile/avatar` | 个人信息、设备目录、本人签名撤销、32B 挑战授权快照、CAS 加密好友表同步、昵称与头像（≤ 5 MB、≤ 8192px、≤ 32 MP） |
| **短码核验与配对** | `/sas/open`、`/sas/join`、`/sas/send`、`/sas/next`、`/sas/cancel`、`/sas/decline`、`/pair`、`/pair/pickup` | 好友四包承诺 PQ-SAS（10 分钟）与本人设备配对（5 分钟中继登记与一次性领取） |
| **大厅、入房与信令** | `/state`、`/events`、`/room/check`、`/room/reserve`、`/room/heartbeat`、`/room/leave`、`/room/events`、`/room/signal` | 大厅目录与流、入房预检与占位（上限 10 槽，心跳 ~2s / 超时 ~6s）、有序房间流、单 PeerConnection 双向媒体信令代理（LiveKit `protocol 16`） |
| **群组建组、许可与聊天** | `/room/group/report`、`/room/group/pair`、`/room/group/offer`、`/room/group/consent`、`/room/group/publish`、`/room/group/ready`、`/room/group/accept`、`/room/group/abort`、`/room/group/permit`、`/room/group/chat` | 候场双向信任回报、三包 `pqKK`、OpenMLS 建组与最终确认、每秒续租媒体许可（`refresh_ms=1000`、`ttl_ms≤3000`、携带 37B `audio_boxes`）、对称 MAC 聊天与文件描述投递 |
| **文件控制** | `/files/reserve`、`/files/list`、`/files/ticket`、`/files/progress`、`/files/pause`、`/files/complete`、`/files/cancel`、`/files/received`、`/files/events` | 固定原接收名单预留（15 分钟 TTL）、单次外层分块票据签发、状态查询与自报接收回执 |
| **空间管理（读）** | `/admin/settings`、`/admin/requests`、`/admin/members`、`/admin/rooms` | 4 个读接口，传 `{}`，无需二次确认 |
| **空间管理（写 · 428）** | `/admin/registration`、`/admin/approve`、`/admin/reject`、`/admin/reset-name`、`/admin/ban-account`、`/admin/ban-device`、`/admin/room/{kick,create,rename,description,password,clear-password,delete}`、`/admin/maintenance` | 14 个写接口，首次不带头返回 `428 {challenge, operation, digest}`（60s），核对后带 `Chirp-Intent: <64-hex>` 原字节二次提交 |

## 四、HTTP 状态码与业务错误映射

普通内层错误响应体通常为单个 CBOR 文本值（`428` 与 `ROUND_REPLACED` 返回映射；外层分块返回 JSON 或网关响应）：

| HTTP | 错误体 | 含义与客户端策略 |
| --- | --- | --- |
| `400` | `INVALID` / `RESERVED_NICKNAME` | 检查确定性 CBOR / 类型 / 长度；昵称含保留称谓或链接则换名重试 |
| `403` | `DENIED` | 身份、权限、房间密码或入房资格不符（单凭此值不能断定封禁） |
| `404` | `NOT_FOUND` | 路径、对象或版本不存在 |
| `409` | `LOGIN_EXPIRED` / `SAS_PEER_BUSY` / `ROUND_REPLACED` / `ROOM_FULL` / `CONFLICT` | 登录已失效需重登；核验忙；许可续租遇到换轮替换；房满或版本冲突 |
| `413` | `ATTACHMENT_QUOTA` | 超过附件并发或容量配额（外层 413 另查代理 `client_max_body_size`） |
| `415` | 空 | `Content-Type` 未与路径严格匹配 |
| `428` | `{challenge, operation, digest}` | 管理员 60 秒二次意图确认挑战 |
| `429` / `503` | `BUSY` / `MAINTENANCE` | 限流或密码/头像繁忙（退避重试）；站点维护中 |
| `500` | `INTERNAL` | 记录脱敏时间戳、步骤与版本排查服务端 JSONL 日志 |

## 五、共享 Rust 原生库 C ABI（`CHIRP_FRAME_ABI = 2`）

[`Client/apple/MLS/native/include/ChirpMLSNative.h`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h) 为 Swift、Kotlin/JNI 与 Windows Go/C# 提供两套正交接口：

1. **控制总线 `chirp_mls_call`**：每个站点会话持有独立 `ChirpMLSContext`；标量时长为大端 `UInt64`，二进制 ID 32B，摘要 48B，列表为确定性 CBOR。
   - 返回值：`0` 成功、`-1` 拒绝、`-2` 内部失败或捕获 panic（遇 `-2` 必须立即停用并清理本次入房）。
   - 内存所有权：所有非空输出缓冲区（含错误信息）必须原样传给 `chirp_mls_buffer_free` 释放恰好一次；禁止将参数或输出写入诊断日志。
   - 关键操作号（`CHIRP_*`）：`40 ROOM_ENTER`、`41~43 PAIR_*`、`44 REMOVE`、`45 ROOM_LEAVE`、`46 RETIRE`、`50~52 PREPARE/CONSENT/BUILD`、`53 ACTIVATE`、`54 DISCARD`、`57~59 CHAT_*`、`60 VERIFY_READY`、`63 ROUND_START`、`64~65 PERMIT_BEGIN/FINISH`、`66~67 AUTH_BEGIN/FINISH`、`68 SWITCH_BEGIN`、`69 SUSPEND`（`55, 56, 61, 62` 已停用）。

2. **零拷贝实时语音接口 `chirp_voice_*`**：供实时音频线程脱离控制锁独立调用（`acquire` / `bind` / `intent` / `frame` / `valid` / `permitted` / `unbind` / `revoke` / `take_switch_drops`）。
   - 发送输入 `1～4096 B`（Apple 限 `≤ 1070 B`），输出预留 `len + 30 B`；接收输入 `31～4126 B`，输出预留 `len - 30 B`。
   - **休眠感知单调时钟**：Apple 使用 `mach_continuous_time`，Android/Linux 使用 `CLOCK_BOOTTIME`，Windows 使用 `QueryInterruptTimePrecise`；时钟异常或倒退直接关闭会话。

| `chirp_voice_frame` 返回码 | 语义与宿主动作 |
| --- | --- |
| `0 OK` | 检查写入长度，交付网络/解码前再调用同一绑定的 `chirp_voice_valid` 核验回执 |
| `1 STALE` | 重复、过期或超出 32 槽 / 500 ms 窗口，静默丢弃 |
| `2 DENIED` | 绑定、开关意愿、采集轮号或当前许可不符，丢弃 |
| `3 AUTH` | 认证标签失败或跨轮命中歧义，丢弃 |
| `4 BUFFER` | 缓冲区参数或容量错误，绝不重用已分配帧号 |
| `5 TX_EXHAUSTED` | 本轮已用完 65,536 帧，暂停发送等待换轮 |
| `6 INTERNAL` | Rust 已强制关闭语音会话，宿主立即停用所有方向并清理 |
| `7 BUSY` | 锁忙或触发 1 秒 64 次失败限额，丢弃本包避免阻塞其他音轨 |

---

**参考源码**：[`internal/httpapi/server.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) · [`internal/httprequest/cbor.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httprequest/cbor.go) · [`internal/adminhttp/admin.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/adminhttp/admin.go) · [`Client/apple/MLS/native/include/ChirpMLSNative.h`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h) · [`Client/apple/MLS/native/src/voice/ffi.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/ffi.rs)
