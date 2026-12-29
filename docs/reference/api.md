---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6 完整协议接口与共享 Rust 原生 ABI 参考：外层静态与传输路由、内层后量子 TLS 1.3 与 chirp-room-security-v1 首包锁定、全量内层端点、HTTP 错误映射及 CHIRP_FRAME_ABI = 2 C 接口（含 Ops 70–76 与 chirp_voice_valid_source）。
---

# V6 接口与原生 ABI 参考

本页面向客户端开发者与协议审阅者，系统梳理 Chirp V6 的**外层 HTTP 路由、内层后量子 TLS 1.3 + 确定性 CBOR / COSE_Sign1 线协议、全量内层端点与请求体上限、HTTP 错误映射**以及共享 Rust 原生库的 **C ABI（`CHIRP_FRAME_ABI = 2`）**。

## 一、外层公网路由（反向代理可见）

所有外层路径均不带查询参数；除首页与 `/assets/*` 支持 `HEAD` 外，其余均严格限定 HTTP 方法：

| 方法与路径 | 说明与响应 |
| --- | --- |
| `GET /`、`HEAD /` | Coast 双语静态落地页（按 `Accept-Language` 最高优先级返回简体中文或英文，含 3 标签架构 SVG、6 项特性与开发者留言，带 `Content-Language`、`Vary: Accept-Language` 与严格 `CSP`） |
| `GET /assets/*`、`HEAD /assets/*` | 白名单静态资源：`coast.css`、`chirp.png`、`app-icon.png`、`horizon.webp`、`horizon-night.webp`、`cape.webp`、`cape-night.webp` |
| `GET /livez` | `200` 表示 HTTP 进程存活 |
| `GET /healthz` | `200` 额外确认在线证书未过期且进程内存代次与数据库一致；否则 `503` |
| `GET /.well-known/chirp/v6` | `200 application/cbor`，返回发现材料 `{root, root_der, online_der, delegation, manifest}`（均为字节串）；证书或代次异常返回 `503` |
| `GET /v6/tunnel` | WebSocket 二进制升级入口，承载内层后量子 TLS 1.3 字节流 |
| `PUT /v6/transfers/{64-hex}/chunks/{index}` | 上传完整密文块（≤ `1 MiB`，单次 HMAC Bearer 票据），成功返回 `204` |
| `GET /v6/transfers/{64-hex}/chunks/{index}` | 下载整块或单段 `Range`（单次票据），成功返回 `200` 或 `206` |

## 二、内层后量子隧道、应用协议锁定与 CBOR 规则

### 1. 内层 TLS 1.3 严格参数

| 版本 | 密码套件 | 密钥交换 | 服务端签名 | ALPN | 通道导出绑定 |
| --- | --- | --- | --- | --- | --- |
| `TLS 1.3` | `TLS_AES_256_GCM_SHA384` (`0x1302`) | `ML-KEM-1024` (`0x0202`) | `ML-DSA-87` (`0x0906`) | `h2` | 48B `EXPORTER-Chirp-v6-binding`（上下文 `C([sid, origin])`） |

- 仅服务端出示证书，禁用会话恢复与 0-RTT；SNI 为 Origin 主机名（IP 留空）。
- **强制首包 `POST /session/profile`**：每条新隧道必须最先发送恰好 `32` 字节的确定性 CBOR `{"profile":"chirp-room-security-v1"}` 并收到原样 32 字节回显；未先声明访问其他路径返回 `409 PROFILE_REQUIRED`，协议不符返回 `409 PROFILE_MISMATCH`。
- WebSocket 读上限 `256 KiB` / 写上限 `64 KiB`；内层握手服务端超时 `10s`；HTTP/2 最大并发流 `32`、单帧 `256 KiB`、`ReadIdleTimeout 20s`、`PingTimeout 10s`、`WriteByteTimeout 15s`、空闲 `5m`。

### 2. 内层请求编码与体积上限

- 内层一律为 **`POST`**，无 `/v6` 前缀与查询串；除 `/room/signal`（`application/vnd.chirp.signal`，4 字节大端长度前缀 protobuf）外，均要求精确 `Content-Type: application/cbor`。
- **空参数必须发 `a0`（空 CBOR 映射 `{}`）**，空请求体直接返回 `400`。
- **确定性 CBOR（[RFC 8949](https://datatracker.ietf.org/doc/html/rfc8949)）校验**：键按编码后字节序严格排序，服务端解码后按目标结构重编码逐字节比对；拒绝重复键、未知字段、不定长编码、多余标签或尾随字节；嵌套深度 ≤ `16`，普通响应上限 `257 KiB`。
- **流式响应**：`/events`、`/room/events`、`/files/events` 与有限授权目录 `/status/targets` 均返回 `application/cbor-seq`（`/status/targets` 限时 `12s`、每项 ≤ `4096 B`、总量 ≤ `8 MiB`、最多 `2304` 块，以 `kind="end"` 与干净 EOF 结尾）。

| 路径分组 | 单次请求体上限 |
| --- | ---: |
| `/session/profile` | 恰好 `32 B` |
| `/account/delete/challenge`、`/account/delete` | `128 B` |
| `/sas/next`、`/sas/cancel`、`/sas/decline` | `256 B` |
| `/sas/join`（含 6 字段 `room_context`） | `512 B` |
| `/room/group/{report,ready,readies,accept,permit}` | `4 KiB` |
| `/sas/send`、`/room/group/pair` | `5 KiB` |
| `/sas/open` | `8 KiB` |
| `/room/group/chat`（内嵌聊天包 ≤ `16 KiB`） | `17 KiB` |
| `/room/group/offer`（内嵌 KeyPackage ≤ `32 KiB`） | `36 KiB` |
| `/room/group/publish`（内嵌 Welcome ≤ `256 KiB`） | `257 KiB` |
| 其余内层 CBOR 请求 | `256 KiB` |

### 3. COSE_Sign1 签名对象格式（[RFC 9052](https://datatracker.ietf.org/doc/html/rfc9052) Tag 18）

受保护头固定确定性编码 `{1: -50}`（ML-DSA-87），未保护头 `{}`，外部 AAD 为空，载荷统一为 `[6, kind, sid, origin, ...]`：

| `kind` | 签发者 | 载荷后续元素 |
| --- | --- | --- |
| `delegation` | 站点离线根 | `generation, not_before, not_after, online_verify_pk` |
| `manifest` | 站点在线密钥 | `generation, SHA-384(delegation.cose)` |
| `device` | 账号根 / 上级设备 | `account_id, device_id, parent_digest, sign_pk, login_pk, peer_pk` |
| `revoke` | 本人其他设备 | `account_id, issuer_cert_digest, target_device_id, target_cert_digest` |
| `device-status` | 站点在线密钥 | `generation, challenge(32B), issued_at, refresh_at, expires_at, revision, account, account_root, device, cert_chain, banned, revoked, evidence` |

## 三、内层业务与管理端点全览

当前内层路由表共包含 **82** 条经静态核查的内层隧道路径（覆盖最新 `/account/delete/challenge` 与 `/account/delete`）：

| 分组 | 精确路径 | 主要职责 |
| --- | --- | --- |
| **协议锁定** | `/session/profile` | 新隧道首包固定声明并回显 `chirp-room-security-v1` |
| **注册、恢复、登录与删号** | `/register`、`/recover`、`/request`、`/activate/challenge`、`/activate`、`/login/challenge`、`/login`、`/logout`、`/account/delete/challenge`、`/account/delete` | 审批申请与 64-hex 回执查询、激活、绑定本次 TLS 的 ML-KEM-1024 + HMAC-SHA384 登录（含 `only_if_idle`）与本人自助删号（`1 次 / 5s` 限流、`LAST_ADMIN` 保护；`200 /account/delete` 精确返回 1 字节 **CBOR `null` (`0xf6`)** 回执而非空映射 `{}`） |
| **设备、目录、资料与同步** | `/me`、`/devices`、`/revoke`、`/status/targets`、`/status`、`/sync/get`、`/sync/put`、`/profiles`、`/profile/name`、`/profile/avatar`、`/profile/avatar/set`、`/profile/avatar/delete` | 个人信息、设备目录、本人撤销、有界 CBOR-seq 全站目录、32B 挑战授权快照、CAS 加密信任库 v1 同步、昵称与头像（≤ 5 MB、≤ 8192px、≤ 32 MP） |
| **房内核验与本人配对** | `/sas/open`、`/sas/join`、`/sas/send`、`/sas/next`、`/sas/cancel`、`/sas/decline`、`/pair`、`/pair/pickup` | 绑定 6 字段 `room_context` 的房内四包承诺 PQ-SAS（10 分钟）与本人新机配对（5 分钟中继登记与一次性领取） |
| **大厅、入房与信令** | `/state`、`/events`、`/room/preflight`、`/room/reserve`、`/room/heartbeat`、`/room/leave`、`/room/events`、`/room/signal` | 大厅目录与流、入房预检与占位（要求 `voice_profile="chirp-voice-tree-v2"`，上限 10 槽，心跳 ~2s / 超时 ~6s）、有序房间流、双向媒体信令代理（LiveKit `protocol 16`，支持可选 `Chirp-Media-SDK` 请求头） |
| **建组、核验报告、无感换轮与聊天** | `/room/group/report`、`/room/group/state`、`/room/group/pair`、`/room/group/abort`、`/room/group/offer`、`/room/group/offers`、`/room/group/consent`、`/room/group/consents`、`/room/group/packages`、`/room/group/publish`、`/room/group/welcome`、`/room/group/ready`、`/room/group/readies`、`/room/group/accept`、`/room/group/permit`、`/room/group/chat` | 资格回报（`eligible` / `unavailable` / `blocked`）、三包 `pqKK`、OpenMLS 建组、26B/42B 加密核验报告、同名单无感换轮 `Q` 交换（`readies`）与 35B `rotate_boxes` 首装（`accept` → `switch.rotate_init`）、每秒许可续租（携带 37B `audio_boxes` + 42B `trust_boxes`）与对称 MAC 聊天 |
| **文件控制** | `/files/reserve`、`/files/catalog`、`/files/state`、`/files/ticket`、`/files/pause`、`/files/complete`、`/files/cancel`、`/files/received`、`/files/events` | 固定预留名单（15 分钟 TTL）、目录与分块摘要查询、单次外层分块票据签发、状态流转与自报接收回执 |
| **空间管理（读）** | `/admin/settings`、`/admin/requests`、`/admin/members`、`/admin/rooms` | 4 个读接口，传 `{}`，无需二次确认 |
| **空间管理（写 · 428）** | `/admin/registration`、`/admin/approve`、`/admin/reject`、`/admin/reset-name`、`/admin/ban-account`、`/admin/ban-device`、`/admin/room/{kick,create,rename,description,password,clear-password,delete}`、`/admin/maintenance` | 14 个写接口，首次不带头返回 `428 {challenge, operation, digest}`（60s），核对后带 `Chirp-Intent: <64-hex>` 原字节二次提交 |

### `/room/signal` 可选请求头：`Chirp-Media-SDK`

为了协助 LiveKit `v1.14.1` 识别客户端媒体栈并优先协商 **DTLS 1.3 + `X25519MLKEM768`**，[`internal/httpapi/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) 在 `/room/signal` 上接受一个严格白名单化的可选单值请求头 `Chirp-Media-SDK`：

| `Chirp-Media-SDK` 取值 | Go 网关映射的 LiveKit `ClientInfo.SDK` | 说明 |
| --- | --- | --- |
| `swift` | `ClientInfo.SWIFT` | macOS / iOS / iPadOS 端（LiveKit Swift + FFI `0.20.0`） |
| `android` | `ClientInfo.ANDROID` | Android 端（LiveKit Android `2.32.0` + FFI `0.20.0`） |
| `windows` | `ClientInfo.GO` | Windows 端（媒体层基于 LiveKit Go SDK + Pion DTLS `v4.0.4`） |
| 省略（未携带） | `ClientInfo.UNKNOWN` | 兼容旧客户端或未声明场景 |
| 空值、多值或任何其他字符串 | 直接拒绝并返回 `400` | 严格区分大小写，不透传原始头，且绝不参与鉴权决策 |

## 四、HTTP 状态码与业务错误映射

普通内层错误响应体通常为单个 CBOR 文本值（`428` 与 `ROUND_REPLACED` 返回映射；外层分块返回 JSON 或代理响应）：

| HTTP | 错误体 | 含义与客户端策略 |
| --- | --- | --- |
| `400` | `INVALID` / `RESERVED_NICKNAME` | 检查确定性 CBOR / 类型 / 长度；昵称含保留称谓或链接则换名重试 |
| `403` | `DENIED` | 身份、权限、房间密码或入房资格不符（单凭此值不能断定封禁） |
| `404` | `NOT_FOUND` | 路径、对象或版本不存在 |
| `409` | `PROFILE_REQUIRED` / `PROFILE_MISMATCH` / `LOGIN_EXPIRED` / `LAST_ADMIN` / `SAS_PEER_BUSY` / `ROUND_REPLACED` / `ROOM_FULL` / `CONFLICT` | 未声明或协议版本不匹配；登录失效；站点最后一位管理员禁止自删；核验忙；换轮替换；房满或版本冲突 |
| `413` | `ATTACHMENT_QUOTA` / `DIRECTORY_LIMIT` | 超过附件并发/容量配额，或全站授权目录超过流控上限 |
| `415` | 空 | `Content-Type` 未与路径严格匹配 |
| `428` | `{challenge, operation, digest}` | 管理员 60 秒二次意图确认挑战 |
| `429` / `503` | `BUSY` / `MAINTENANCE` | 限流或密码/头像繁忙（退避重试）；站点维护中 |
| `500` | `INTERNAL` | 记录脱敏时间戳、步骤与版本排查服务端 JSONL 日志 |

## 五、共享 Rust 原生库 C ABI（`CHIRP_FRAME_ABI = 2`）

[`Client/apple/MLS/native/include/ChirpMLSNative.h`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h) 为 Swift、Kotlin/JNI 与 Windows Go/C# 提供两套正交接口：

1. **控制总线 `chirp_mls_call`**：每个站点会话持有独立 `ChirpMLSContext`；标量时长为大端 `UInt64`，二进制 ID 32B，摘要 48B，列表为确定性 CBOR。
   - 返回值：`0` 成功、`-1` 拒绝、`-2` 内部失败或捕获 panic（遇 `-2` 必须立即停用并清理本次入房）。
   - 内存所有权：所有非空输出缓冲区（含错误信息）必须原样交还 `chirp_mls_buffer_free` 释放恰好一次；严禁将输入或输出写入日志。
   - 核心操作号（`CHIRP_*`）：
     - 身份、备份与隧道：`1~12`（账号/设备/证书/撤销/委托/清单/v2 备份）、`20~28`（PQ TLS 1.3 隧道、绑定、登录、状态验签与在线到期时间）、`30~38`（四包承诺 PQ-SAS 与配对候选）。
     - 房间、建组与聊天：`40~46`（入房、`pqKK` 握手、移除、离房、废弃）、`50~54`（准备、同意、建组、`ACTIVATE`、`DISCARD`）、`57~60`（聊天与 `VERIFY_READY`）、`63~69`（`ROUND_START`、`PERMIT_BEGIN/FINISH`、`AUTH_BEGIN/FINISH`、`SWITCH_BEGIN`、`SUSPEND`；`55, 56, 61, 62` 永久停用）。
     - **房间安全与无感换轮新增（`70~76`）**：`70 TRUST_SET`（写入本机 2B 核验位图返回 `row_rev`）、`71 TRUST_READY`（生成 26B 候选报告）、`72 TRUST_CHECK`（提交 `accept` 前复核）、`73 TRUST_VIEW`（导出活动轮核验视图，不授予媒体许可）、`74 ROTATE_CHALLENGE`（生成 32B 换轮挑战 `Q`）、`75 ROTATE_REPORT`（封装 35B `rotate_boxes`）、`76 ROTATE_ACTIVATE`（原子激活同名单新轮、首份许可与初始状态证明）。

2. **零拷贝实时语音接口 `chirp_voice_*`**：供实时音频线程脱离控制锁独立调用（`acquire` / `bind` / `intent` / `frame` / `valid` / **`valid_source`** / `permitted` / `unbind` / `revoke` / `take_switch_drops`）。
   - 发送输入 `1～4096 B`（Apple 限 `≤ 1070 B`），输出预留 `len + 30 B`；接收输入 `31～4126 B`，输出预留 `len - 30 B`。
   - **`chirp_voice_valid_source(binding, receipt, source_round[32], *remaining_ms)`**：接收端专用的源轮核验函数，返回该帧所属真实活动轮或旧宽限轮 ID 及精确剩余整毫秒数，绝不续期或消费回执，任何失败均清零输出并丢弃帧。
   - **休眠感知单调时钟**：Apple 用 `mach_continuous_time`，Android/Linux 用 `CLOCK_BOOTTIME`，Windows 用 `QueryInterruptTimePrecise`；时钟异常或倒退直接关闭会话。

| `chirp_voice_frame` 返回码 | 语义与宿主动作 |
| --- | --- |
| `0 OK` | 检查写入长度，交付网络/解码前再复核 `chirp_voice_valid`（或接收端 `chirp_voice_valid_source`） |
| `1 STALE` | 重复、过期或超出 32 槽 / 500 ms 窗口，静默丢弃 |
| `2 DENIED` | 绑定、开关意愿、采集轮号或当前许可不符，丢弃 |
| `3 AUTH` | 认证标签失败或跨轮命中歧义，丢弃 |
| `4 BUFFER` | 缓冲区参数或容量错误，绝不重用已分配帧号 |
| `5 TX_EXHAUSTED` | 本轮已用完 65,536 帧，暂停发送等待下一次常规换轮 |
| `6 INTERNAL` | Rust 已强制关闭并置零语音会话，宿主立即停用所有方向并清理 |
| `7 BUSY` | 锁忙或触发 1 秒 64 次失败限额，丢弃本包避免阻塞其他音轨 |

---

**参考源码**：[`internal/httpapi/server.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) · [`internal/httpapi/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) · [`internal/httpapi/directory.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [`internal/httpapi/transfers.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/transfers.go) · [`internal/httpserver/home.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/home.go) · [`Client/apple/MLS/native/include/ChirpMLSNative.h`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h) · [`Client/apple/MLS/native/src/voice/ffi.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/ffi.rs)
