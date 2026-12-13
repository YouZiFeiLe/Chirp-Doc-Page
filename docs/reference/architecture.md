---
description: Chirp V6 系统架构全景：单机组件拓扑、WSS 内嵌后量子 TLS 1.3 隧道、隧道内外路由边界、平滑候场建组、四条事件流、SQLite schema 101 与重启语义。
---

# 系统架构与后量子隧道

Chirp V6 以“**单机可运维、全链路后量子认证、内容层端到端加密**”为核心设计目标。在标准自托管拓扑中，一台主机运行 Go 核心服务端 `app`（内嵌外层网关、内层后量子 TLS 1.3 隧道与 SQLite `schema 101` 单库）与 LiveKit `v1.13.11` 媒体转发器（SFU），前端由 Nginx（或内置 SWAG）承接公网 HTTPS。

<NetworkTopologyDiagram />

## 系统模块与数据流全景

<ArchitectureMap />

## 自建 TLS 1.3 后量子隧道 {#pq-tunnel}

在客户端点击「连接服务器」时，连接会分两层建立：**外层**通过普通 HTTPS/WSS 穿越 Nginx，**内层**由客户端 `rustls 0.23` 与服务端 Go `crypto/tls` 在 WebSocket 二进制字节流之上直接完成一套后量子 TLS 1.3 握手并复用 HTTP/2（`h2`）。

<PqTunnelDiagram />

### 内层握手关键约束

1. **连接码与发现清单核验**：客户端读取 `chirp://connect?v=6&origin=...&sid=...&root=...`，先经普通 HTTPS 请求 `GET /.well-known/chirp/v6`（拒绝任何重定向），将固定根指纹、原始根公钥、根证书、离线根签发的委托、在线密钥签发的清单及本机历史最高代次下限一并交给 Rust 核心核验。
2. **固定单套后量子参数**：内层 TLS 1.3 严格限定为 **`TLS_AES_256_GCM_SHA384 (0x1302)`** + **`ML-KEM-1024 (0x0202)`** + **`ML-DSA-87 (0x0906)`** + ALPN **`h2`**，禁用会话恢复与 0-RTT，仅服务端出示证书（不依赖外层发现响应中的 `online_der`，而是在内层握手时实校验服务端证书、主机名与签名）。
3. **48 字节通道绑定导出**：握手完成后，双方以标签 `EXPORTER-Chirp-v6-binding` 和上下文确定性 CBOR `[sid, origin]` 导出 48 字节绑定值。激活与登录挑战的 HMAC 均绑定此值，换隧道必须重新发现、重新握手并申请新挑战。
4. **流控与超时**：WebSocket 单条上行消息上限 `256 KiB`、下行 `64 KiB`；内层握手服务端限时 `10 秒`；HTTP/2 最多 `32` 个并发流、单帧上限 `256 KiB`、`ReadIdleTimeout 20s`、`PingTimeout 10s`、`WriteByteTimeout 15s`、空闲超时 `5 分钟`。

::: tip 隧道与端到端加密的边界
内层后量子隧道的两端是**客户端设备 ↔ Go 服务端**——它让 Nginx 及中间网络无法窥探 `/login`、`/room/signal`、`/admin/*` 等业务控制面，但 Go 处在隧道终点，能读到控制面元数据。房间的**语音、文字、图片与附件**在此之前已由成员设备端到端加密，Go 无法解密内容。
:::

## 隧道内 vs 隧道外路由边界

| 维度 | 隧道内（内层 HTTP/2 `POST`，均经 `/v6/tunnel`） | 隧道外（外层公网或独立网络） |
| --- | --- | --- |
| **身份与资料** | `/register`、`/recover`、`/request`、激活与登录、`/logout`、`/me`、`/devices`、`/revoke`、`/status`、`/sas/*`、`/pair*`、`/sync/*`、`/profile*`（含头像二进制） | `GET /.well-known/chirp/v6`（发现清单）、`GET /v6/tunnel`（WSS 升级）、`GET /livez`、`GET /healthz`、可选 `/` 与 `/assets/*` |
| **房间与聊天** | `/state`、`/events`、入房预检/预留/心跳/离房、`/room/events`、`/room/group/*`（候场回报、两两握手、换钥、确认、许可、音频状态、聊天包） | **无**（全部收敛在隧道内） |
| **语音媒体** | `/room/signal`（双向信令流，4 字节大端长度前缀 protobuf，由 Go 代理至内网 `ws://livekit:7880/rtc/v1`） | 客户端 ↔ LiveKit `7882/UDP` 直连 WebRTC 媒体流（经过逐帧后量子导出密钥保护）；客户端与 Go 之间无公网 `/rtc` |
| **房间附件** | `/files/*`（预留、目录、票据、进度、暂停、完成、取消、回执、`/files/events`）及随聊天包下发的加密描述/缩略图 | 客户端 ↔ Nginx ↔ Go `PUT/GET /v6/transfers/{64-hex}/chunks/{index}`（单次 HMAC 票据、最大 `1 MiB` 密文块、支持 `Range 206`） |
| **空间管理** | `/admin/*`（4 个读接口 + 14 个带 428 二次确认写接口） | 仅主机本地 CLI（`chirp init` / `invite` / `admin bootstrap` / `rotate-online-key`）；外层 `/admin` 固定返回 `404` |
| **网络校时** | — | 客户端直连 NTP `123/UDP`（偏差 > 2s 锁定登录与设备授权） |

## 登录、平滑候场与四条事件流

<AuthAndJoinSequence />

房间最多容纳 **`10` 个名额（含候场预留者）**。「占了名额 → 成为正式成员 → 本机许可与媒体就绪」是三个独立阶段：等待新人补齐双向核验期间，正式成员继续通话、聊天、传文件与正常 60 秒换钥。

<GroupStateMachineDiagram />

### 四条并发事件与查询通道

客户端在同一条内层 HTTP/2 连接上并发驱动多条流（均采用无分隔符的 `application/cbor-seq`，由流解码器按完整 CBOR 对象边界切分）：

| 路径 | 语义 | 关键约束 |
| --- | --- | --- |
| `/events` | 大厅快照（本人资料、房间目录、正式成员、候场人数、维护状态、核验邀请） | 仅作展示，占位仍以预留写事务为准 |
| `/room/events` | 绑定单一 `entry_id` 的有序房间流（候场、握手、建组、切换 `switch`、聊天） | 每个 `entry_id` 仅允许一条流，断流触发移出本次入房；仅凭查询快照不能激活新轮 |
| `/files/events` | 房间附件目录修订号推送 | 收到修订号后重新拉取目录与传输状态 |
| `/status` | 单台设备的 32 字节随机挑战签名授权快照（COSE_Sign1） | 非订阅流，由客户端每 20 秒轮询刷新并结合本地防回退记录校验 |

## 标识符体系与双端存储模型

### 核心标识符分工

| 标识 | 形态与生命周期 |
| --- | --- |
| `origin`、`sid`、`root` | 站点 HTTPS 原文、32B 随机站点号、离线根公钥 SHA-384 指纹，共同固定站点身份 |
| `account_id`、`device_id` | 各 32B 随机标识；设备核验另绑 48B 完整叶证书 SHA-384 指纹 |
| `room_id` | `1～64` 位区分大小写 ASCII 字母/数字/`_`/`-`（默认大厅 `friends`），改名不变 |
| `session`、`entry_id` | 一场连续通话共享 `session`；成员每次入房分配独立 `entry_id`（离房重进换新号） |
| `roster_revision` | 正式成员增减或身份替换时递增；候场占位、分配别名与例行换钥不改变它 |
| `round`、`confirmation` | 每次建组候选分配新 `round`；客户端结合建组意图与组认证值导出 48B `confirmation` |
| 媒体别名 | Go 仅向正式成员分配的随机 LiveKit 参与者身份；离开时通过触发器写入 `session_cleanup` |
| `file_id`、`transfer_id` | 前者由发送端生成（32 位小写无连字符 UUID）进入 AAD，后者（64 位小写 hex）用于服务端外层分块 URL |

### 服务端存储与重启语义

服务端仅维护一份开启 WAL 与外键约束的 SQLite 单库 **`chirp.db`（`PRAGMA user_version = 101`）**：

- **长期持久化**：站点与在线代次、注册/维护设置、申请与审批、成员资料与头像、设备证书链与公钥去重表、永久封禁与本人撤销声明、加密好友同步表密文与版本、房间配置与 Argon2id 密码哈希、删除标记。
- **运行态与内存**：活动登录、配对交付、入房预留/准入、媒体清理待办 `session_cleanup`（后台每轮最多取 128 项调用 LiveKit 移除，失败按 ≥5 秒重试）与文件元数据在库中跟踪；登录挑战、428 确认、核验中继、候场回报、建组候选、事件队列和单次分块票据**全部仅驻留 Go 内存**，服务端无持久化聊天记录。
- **进程启动清理（`ResetRuntime`）**：`chirp serve` 获取数据目录独占文件锁后，在打开外层监听前通过单事务重置全部旧登录、未领取配对与进行中的附件传输（到期标 `expired`，已完成标 `delivered`，未完成标 `cancelled`）。因此**重启后无法接续旧通话，共享数据库也无法让第二个进程接管在线房间**。

---

**参考源码**：[`internal/httpserver/tunnel.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go) · [`internal/store/schema.sql`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/schema.sql) · [`internal/store/instance.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go) · [`internal/group/hub.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go) · [`internal/httpapi/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go)
