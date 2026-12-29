---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6 系统架构全景：单机组件拓扑、WSS 内嵌后量子 TLS 1.3 隧道与 chirp-room-security-v1 锁定、隧道内外路由边界、资格自动排队建组、四条事件流、SQLite schema 102 与重启语义。
---

# 系统架构与后量子隧道

Chirp V6 以“**单机易运维、全链路后量子认证、内容层端到端加密**”为核心设计原则。在标准的自托管拓扑中，一台主机运行 Go 核心服务端 `app`（内嵌外层网关、内层后量子 TLS 1.3 隧道与 [SQLite](https://zh.wikipedia.org/wiki/SQLite) `schema 102` 单库）和 LiveKit `v1.14.1` 选择性转发单元（[SFU](https://zh.wikipedia.org/wiki/WebRTC)），前端由 Nginx（或内置 SWAG）承接公网 HTTPS 流量。

<NetworkTopologyDiagram />

## 系统模块与数据流全景

<ArchitectureMap />

## 自建 TLS 1.3 后量子隧道与协议锁定 {#pq-tunnel}

当客户端连接一座站点时，传输通道会分两层建立：**外层**走标准 HTTPS / WebSocket 穿过反向代理，**内层**则由客户端 `rustls 0.23` 与服务端 Go `crypto/tls` 在二进制 WebSocket 字节流之上直接完成一套纯后量子 [TLS 1.3（RFC 8446）](https://datatracker.ietf.org/doc/html/rfc8446) 握手，随后在隧道内复用 [HTTP/2](https://zh.wikipedia.org/wiki/HTTP/2)（`h2`）。

<PqTunnelDiagram />

### 内层握手与首包锁定约束

1. **连接码与发现清单核验**：客户端解析 `chirp://connect?v=6&origin=...&sid=...&root=...` 后，先经外层 HTTPS 请求 `GET /.well-known/chirp/v6`（严格禁止 HTTP 重定向），将固定根指纹、原始根公钥、根证书、离线根签发的委托、在线密钥签发的清单及本机历史最高代次下限一并交给 Rust 核心验证。
2. **单一后量子套件、零降级**：内层 TLS 1.3 只接受单一组合——对称套件 **`TLS_AES_256_GCM_SHA384 (0x1302)`**、密钥封装 **[`ML-KEM-1024 (0x0202)`](https://csrc.nist.gov/pubs/fips/203/final)**、服务端签名 **[`ML-DSA-87 (0x0906)`](https://csrc.nist.gov/pubs/fips/204/final)** 与 ALPN **`h2`**。隧道禁用会话恢复与 0-RTT，且只由服务端出示证书（不依赖外层发现响应里的 `online_der`，而是在内层握手现场实校验服务端证书、主机名与签名）。
3. **强制应用协议首包（`chirp-room-security-v1`）**：每条新建立的内层隧道都必须将 **`POST /session/profile`** 作为第一个业务请求，提交固定 32 字节的确定性 [CBOR（RFC 8949）](https://datatracker.ietf.org/doc/html/rfc8949) 报文 `{"profile":"chirp-room-security-v1"}`，并核对服务端原样回显的 32 字节。未先声明就访问任意接口会立刻被拒绝（`409 PROFILE_REQUIRED`），协议名不符则直接返回 `409 PROFILE_MISMATCH`——不做协商，也不允许向旧协议回退。
4. **48 字节通道绑定导出**：握手完成后，双方以标签 `EXPORTER-Chirp-v6-binding` 和上下文确定性 CBOR `[sid, origin]` 导出 48 字节通道绑定值。账号激活、设备登录以及自助删号挑战的 HMAC 都与该值强绑定，换隧道就必须重新完成发现、握手、协议锁定并申请新挑战。
5. **流控与超时边界**：外层 WebSocket 上行单帧上限 `256 KiB`、下行 `64 KiB`；内层握手服务端限时 `10 秒`；HTTP/2 最多 `32` 条并发流、单帧上限 `256 KiB`、`ReadIdleTimeout 20s`、`PingTimeout 10s`、`WriteByteTimeout 15s`、连接空闲超时 `5 分钟`。

::: tip 隧道加密与端到端加密的分界
内层后量子隧道保护的是**客户端设备 ↔ Go 服务端**这段控制通道：反向代理与中间网络看不到 `/login`、`/room/signal`、`/admin/*` 等任何业务细节。但 Go 处于隧道终点，能读到控制面元数据；房间内的**语音、文字、图片与附件**在进入网络之前已由成员设备端到端加密，Go 与 LiveKit 均无法解密。
:::

## 隧道内与隧道外的路由边界

| 业务领域 | 隧道内（内层 HTTP/2 `POST`，均经 `/v6/tunnel`） | 隧道外（外层公网或独立网络） |
| --- | --- | --- |
| **协议与身份** | `/session/profile`、`/register`、`/recover`、`/request`、激活与登录、`/logout`、`/account/delete*`、`/me`、`/devices`、`/revoke`、`/status`、`/status/targets`、`/sas/*`、`/pair*`、`/sync/*`、`/profile*` | `GET /.well-known/chirp/v6`（发现清单）、`GET /v6/tunnel`（WSS 升级）、`GET /livez`、`GET /healthz`、静态首页 `/` 与 `/assets/*`（Coast 页面与架构图） |
| **房间与聊天** | `/state`、`/events`、`/room/preflight`、`/room/reserve`、`/room/heartbeat`、`/room/leave`、`/room/events`、`/room/group/*`（资格回报、两两握手、换钥、加密核验报告、许可、聊天包） | **无**（全部收敛在隧道内） |
| **语音媒体** | `/room/signal`（双向媒体信令流，4 字节大端长度前缀 protobuf，可选 `Chirp-Media-SDK` 头，由 Go 代理至内网 `ws://livekit:7880/rtc/v1`） | 客户端 ↔ LiveKit `7882/UDP` 直连 WebRTC 语音流（传输层优先 **DTLS 1.3 + `X25519MLKEM768`**，内容层独立逐帧后量子加密）；公网不开放 `/rtc` |
| **房间附件** | `/files/*`（预留、目录、票据、进度、暂停、完成、取消、回执、`/files/events`）及随聊天包交付的文件密钥与加密缩略图 | 客户端 ↔ Nginx ↔ Go `PUT/GET /v6/transfers/{64-hex}/chunks/{index}`（单次 HMAC 票据、最大 `1 MiB` 密文块、支持 `Range 206`） |
| **空间管理** | `/admin/*`（4 个读接口 + 14 个带 428 二次确认写接口） | 仅主机本地 CLI（`chirp init` / `init-demo` / `invite` / `admin bootstrap` / `rotate-online-key`）；外层 `/admin` 固定返回 `404` |
| **网络校时** | — | 客户端直连 [NTP](https://zh.wikipedia.org/wiki/%E7%BD%91%E7%BB%9C%E6%97%B6%E9%97%B4%E5%8D%8F%E8%AE%AE) `123/UDP`（偏差超过 2 秒时拦截登录与设备配对） |

## WebRTC 媒体传输与 DTLS 1.3 混合后量子协商 {#media-dtls-pq}

在内层控制隧道使用纯后量子 `ML-KEM-1024 + ML-DSA-87` 的同时，Chirp 也将客户端与 LiveKit SFU 之间的 `7882/UDP` 实时语音传输层升级为 **[DTLS 1.3（RFC 9147）](https://www.rfc-editor.org/rfc/rfc9147.html)** 与 **[`X25519MLKEM768`（RFC 10024）](https://www.rfc-editor.org/rfc/rfc10024.html)** 混合后量子密钥交换（[IANA TLS Supported Groups](https://www.iana.org/assignments/tls-parameters/tls-parameters.xhtml#tls-parameters-8) 编号 `0x11ec`）：

<MediaDtlsHybridDiagram />

- **信令侧的 SDK 声明与归一化**：客户端在建立内层 `/room/signal` 流时，可通过可选 HTTP 请求头 `Chirp-Media-SDK` 上报小写单值 `swift`、`android` 或 `windows`。Go 网关 [`internal/httpapi/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) 会将其映射为 LiveKit `ClientInfo.SDK` 枚举（`SWIFT`、`ANDROID` 与 `GO`，因 Windows 媒体层基于 LiveKit Go SDK），不透传原始请求头，也不赋予任何额外权限；省略时默认 `UNKNOWN`，空值、重复或非法值直接返回 `400`。
- **LiveKit `1.14.1` 主动选择混合后量子组**：LiveKit `v1.14.1` 识别上述 SDK 后，在 `7882/UDP` 上以 DTLS Server 角色应答，并在 `ServerHello` 中协商 **`DTLS 1.3 (0xFEFC)`** 与 **`X25519MLKEM768 (0x11ec)`**（附带 `1120` 字节的服务端混合公钥份额）。
- **三端实现与经典回退**：Apple 与 Android 依托 WebRTC `150.7871.10` 默认支持组发起协商；Windows 通过 [`Client/windows/scripts/Prepare-LiveKit.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) 构建私有引擎并集成 **Pion DTLS `v4.0.4`**，按 `X25519MLKEM768 → X25519 → P-256 → P-384` 的顺序提供支持组。三端均保留经典 `X25519` 回退能力以保障兼容。
- **与端到端语音加密完全正交**：DTLS 1.3 混合后量子保护的是**客户端到 SFU 这一跳的传输通道**（SRTP 密钥协商与抗“先截获、后解密”）；房间内的每一帧语音在此之前已由端到端的 **OpenMLS `0x0022` + 16 层二叉密钥树** 独立加密，LiveKit 既看不见明文语音，也无法通过改变 DTLS 组来削弱端到端加密强度。

## 资格自动入房、平滑增员与四条通道

<AuthAndJoinSequence />

每间房最多容纳 **`10` 个名额（含候场预留者）**。在 `chirp-room-security-v1` 下，**「具备合法通信资格」与「完成人工短码核验」正式解耦**：通过站点授权目录校验且无封禁、无身份冲突的设备互报 `eligible` 即可自动排入后台建组，首次建组通过后在本地固定对方身份（TOFU）并接入端到端加密通话；新人排队与预建期间，房内原成员持续通话、聊天、传文件与无感换钥，不受打断。

<GroupStateMachineDiagram />

### 四条并发事件流与目录查询通道

客户端在同一条内层 HTTP/2 隧道上并发维护多条流（事件流与授权目录均采用无分隔符的 `application/cbor-seq`，由解码器按完整 CBOR 对象边界顺序切分）：

| 路径 | 职责与语义 | 关键约束 |
| --- | --- | --- |
| `/events` | 大厅快照流（本人资料、房间目录、正式成员、候场人数、维护窗口、房内核验邀请） | 仅用于界面展示，实际占位仍以 `/room/reserve` 写事务为准 |
| `/room/events` | 绑定单一 `entry_id` 的有序房间流（候场、握手、建组、无感切换 `switch`、聊天） | 每个 `entry_id` 仅允许一条活跃流，断流触发移出本次入房；绝不凭静态查询快照激活新轮 |
| `/files/events` | 房间附件目录修订号推送 | 收到新修订号后再按需刷新目录与传输状态 |
| `/status/targets` 与 `/status` | `/status/targets` 以有限 CBOR-seq 分块下发全站待查授权目标；`/status` 对单台设备签发带 32B 挑战的 60 秒授权快照 | `/status/targets` 最多 `2304` 块、`8 MiB`、限时 `12s`；`/status` 由客户端每 20 秒轮询刷新并结合本地防回退历史核验 |

## 标识符体系与双端存储模型

### 核心标识符分工

| 标识 | 形态与生命周期 |
| --- | --- |
| `origin`、`sid`、`root` | 站点 HTTPS 原文、32B 随机站点实例号、离线根公钥 SHA-384 指纹，共同锚定一座站点 |
| `account_id`、`device_id` | 各 32B 随机标识；设备可信状态另绑 48B 账号根摘要 `root_hash` 与 48B 完整叶证书 SHA-384 指纹 |
| `room_id` | `1～64` 位区分大小写 ASCII 字母/数字/`_`/`-`（默认大厅 `friends`），房间改名时保持不变 |
| `session`、`entry_id` | 一场连续通话共享 `session`；成员每次入房分配独立 `entry_id`（离房重进换新号） |
| `roster_revision` | 仅在正式成员增减或身份替换时递增；候场占位、媒体别名分配与同名单例行换钥均不改变它 |
| `round`、`confirmation` | 每次建组候选分配新 `round`；客户端结合建组意图与组认证值导出 48B `confirmation` |
| 媒体别名 | Go 仅向正式成员分配的随机 LiveKit 参与者身份；离房或删号时由数据库触发器写入 `session_cleanup` |
| `file_id`、`transfer_id` | 前者由发送端生成（32 位小写无连字符 UUID）进入 AAD，后者（64 位小写 hex）用于外层分块 URL |

### 服务端存储（SQLite `schema 102`）与重启语义

服务端仅维护一份开启 WAL 与外键约束的 SQLite 单库 **`chirp.db`（`PRAGMA user_version = 102`）**，不支持从旧版 `schema 101` 或 V5 原地升级：

- **长期持久化**：站点与在线代次、注册/维护设置、申请与审批、成员资料与头像、设备证书链与公钥去重表、永久封禁与本人撤销声明、加密信任库密文与版本、房间配置与 Argon2id 密码哈希、删除标记，以及新增的 **`retired_identifiers`** 表（成员自助删除账号后，触发器 `erase_member` 清除其资料、设备、同步数据与上传记录，仅保留互不关联的 48B SHA-384 摘要用于阻止旧身份或旧公钥被复用）。
- **独立送审/体验模式**：`chirp init-demo` 会额外签发一份由离线根背书的 `data/keys/demo-recovery` 清单；仅当服务以 `chirp serve --demo` 启动时，才对清单内预置的 3 把演示账号根公钥开放恢复自动批准（详见[独立体验与送审站点](/hosting/app-review)）。
- **运行态与内存**：活动登录、配对交付、入房预留/准入、媒体清理队列 `session_cleanup`（后台每轮最多处理 128 项调用 LiveKit 移除，失败按 ≥ 5 秒重试）与文件元数据由数据库跟踪；登录与删号挑战、428 确认、核验中继、资格回报、建组候选、加密核验报告缓存、事件队列和单次分块票据**全部仅驻留 Go 内存**，服务端绝不落盘聊天历史。
- **进程启动清理（`ResetRuntime`）**：`chirp serve` 获取数据目录独占文件锁后，在打开外层监听前通过单事务重置全部旧登录、未领取配对与进行中的附件传输（到期标 `expired`，已完成标 `delivered`，未完成标 `cancelled`）。因此**重启后不会接续旧通话，共享数据库也无法让第二个进程接管在线房间**。

---

**参考源码**：[`internal/httpserver/tunnel.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go) · [`internal/httpapi/server.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) · [`internal/httpapi/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) · [`internal/httpapi/directory.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [`internal/store/schema.sql`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/schema.sql) · [`internal/store/account_deletion.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go) · [`internal/group/hub.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go)
