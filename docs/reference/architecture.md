---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "剖析 Chirp V6 的三路分层架构：外层 HTTPS 与内层纯后量子 TLS 1.3 隧道的职责边界、Go 网关与 LiveKit SFU 的流量分工，以及全链路零降级约束。"
---

<script setup>
import ArchitectureMap from '../.vitepress/theme/components/ArchitectureMap.vue'
</script>

# 从客户端到服务器

当你在房间里敲下「**门口见**」三个字，小满的屏幕亮了，但站在机房另一头的站点管理员能读到吗？

只要管理员本身就在房间里并接收到了这一轮的组密钥，他当然读得到；但如果他仅仅拥有服务器控制权，所能观测到的边界就止步于「谁进了哪间房、何时有数据包流过」——明文从未离开过参与通话的终端设备。点击下方示意图切换观察视角，直观核对每一跳节点所见的数据形态。

<ArchitectureMap />

为保持视图清晰，图中省去了回程反向代理。实际上，每台终端都与站点维持一条独立隧道：**传输层加密在 Go 网关终止，房间内所有的语音、聊天与文件密文则一直穿透到收件人终端才解封。** 正因这两层边界彻底解耦，服务端既能校验房间密码、调度准入审批与封禁策略，又无法从数据库里翻出任何一段可读的对话历史。

## 能登录，为什么还会没声音？ {#routes}

即便整套服务端部署在同一台宿主机上，控制信令、大文件与实时语音也沿着三条截然不同的网络路径分流。下图以自备 Nginx 反代的默认端口为例；切换至「语音」视角，可以一眼看出哪一段媒体流彻底绕开了反代。

<NetworkTopologyDiagram />

- **登录、聊天与入房协商**全部复用 `443/TCP` 内的后量子隧道。宿主机自备 Nginx 时，连接转发至 `127.0.0.1:18115` 的 Go 服务；采用[配套 HTTPS 容器](/hosting/http-01)时，反代则经由容器内部网络直连 `app:18115`。
- **附件传输**采用「控制面领票、数据面分流」的设计：终端先在隧道内申请预留并换取单次票据，服务端直接锁定预留瞬间**已正式入房**的设备名单（请求体本身不接受客户端自报收件人）。随后终端经外层 HTTPS 独立上传或拉取[加密文件块](/reference/attachments#path)，单块密文上限 1 MiB。外层反代可以看到块路径、请求头与字节规模，因此切勿在反代日志中记录含票据的请求头。
- **实时语音**直接发往作为 SFU（选择性转发单元）的 LiveKit，由它把同一份加密载荷扇出给订阅者。五人通话时，发言者无需分别建立四条点对点连接来成倍消耗上行带宽；代价则是每台终端都必须能直达该媒体转发节点。

[默认编排](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml)让 LiveKit 直接收发 `7882/UDP`，未启用 TCP 回退通道或 TURN 中继。若全员登录顺畅却集体无声，优先排查[媒体地址、端口与防火墙策略](/hosting/operations#ports)；若仅在特定网络环境下静默，先切换网络对照，再核对[声音与设备](/guide/audio-and-profile)。

## 已经有 HTTPS，为什么还要一条隧道？ {#pq-tunnel}

外层 HTTPS 好比挂号信封，确认你没寄错大楼（域名）；内层纯后量子 TLS 1.3 隧道才是装在里面的「**钛合金防篡改保险箱**」，只有大楼里的 Go 网关握有对应钥匙——哪怕中间换了反代或外层证书，客户端依然只认刻在站点根里的那枚身份印记。

<PqTunnelDiagram />

1. **以站点连接码锚定信任根。** 连接码写入公开地址 `origin`、32 字节站点编号 `sid` 与站点根公钥的 SHA-384 指纹 `root`。发现接口严格禁止跟随 HTTP 重定向；响应携带完整的 `root` 原始公钥，客户端先校验指纹与根证书，再沿信任链逐级核验根签发的委托、在线密钥签署的清单、有效期以及本机持久化的代次下限。[站点身份与换证](/reference/identity-and-pki)
2. **协议升级为二进制 WebSocket。** 客户端发起 `GET /v6/tunnel`，经 [Nginx](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml#L177) 透传并由 [Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L231) 接受升级后，双方将此连接作为纯二进制字节流载体。
3. **执行内层纯后量子握手与通道绑定。** 客户端的 [rustls](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/tunnel.rs#L224) 直接校验 [Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L87) 在本次握手中实时出示的证书、主机名、在线公钥与签名。握手落定后，双方基于 `EXPORTER-Chirp-v6-binding` 与确定性 CBOR 编码的 `[sid, origin]` 导出 48 字节通道绑定值；账号激活、登录与本人删号的挑战证明全部锚定于此，断线重连必须重新申领挑战。[通道绑定](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L251) · [登录证明](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/login.go)
4. **先宣誓协议档位，再放行业务流。** 新隧道上的首个应用请求强制为 `POST /session/profile`。客户端提交声明 `chirp-room-security-v1` 的 32 字节 CBOR 载荷，必须校验服务端原样回显后方可继续。若收到 `409`，请对照[首包示例与错误分支](/reference/api#profile)排查。

### 对接客户端时的硬性条件 {#limits}

内层隧道推行**零降级单选策略**（singleton offer）：[TLS 1.3](https://www.rfc-editor.org/rfc/rfc8446.html) 握手中的协议版本、密钥交换组、签名算法、密码套件与 ALPN 各只允许报出唯一一项；哪怕在列表末尾附带一个经典回退项，也会被服务端当场拒之门外。

| 项目 | 要求 |
| --- | --- |
| 密钥交换与服务端签名 | [ML-KEM-1024](https://csrc.nist.gov/pubs/fips/203/final)（`0x0202`）和 [ML-DSA-87](https://csrc.nist.gov/pubs/fips/204/final)（`0x0906`） |
| 加密套件与 ALPN | `TLS_AES_256_GCM_SHA384`（`0x1302`）和 `h2`，也就是 [HTTP/2](https://www.rfc-editor.org/rfc/rfc9113.html) |
| 连接身份 | SNI 对应站点主机名，IP 地址不发 SNI。无需客户端证书，禁用会话恢复、预共享密钥和 0-RTT |
| WebSocket | 只用二进制消息。服务端每条最多收 256 KiB、发 64 KiB。消息边界与 TLS 记录、HTTP/2 帧无关 |
| [Go 端时限和流量限制](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L161) | 内层握手 10 秒。最多 32 条并发流，接收帧上限 256 KiB。读空闲 20 秒发探测，等回应 10 秒，写入无进展限 15 秒。连接空闲上限 5 分钟 |

## 大厅有空位，为什么还要等？ {#streams}

大厅视图呈现的是上一刻的状态快照。若两位成员同时点击最后一个空位，最终归属只有在服务端原子化提交预留记录时才尘埃落定。每间房严格限定 **10 个名额，候场者同样计入配额**；即便成功占位，也不意味着终端已经拿到当前通话轮次的加密材料。

在真正进入通话前，终端会先交叉核对站点授权与本机已知身份。资格无误的新成员会自动排队触发新一轮建组，无需先与房内全员手动对完短码才能入座。新轮准备期间，原成员只要当前许可尚未过期即可照常交谈；待切换决定落地，新成员才会接收到此后发出的语音与聊天。一旦许可失效，客户端立即暂停受影响方向的收发。[房间换钥过程](/reference/e2ee-v6#rotation)

| 沿同一条隧道发出的请求 | 能用它来决定什么 |
| --- | --- |
| `/events` | 用新快照刷新资料、成员、候场人数、维护和邀请。真正占位看 `/room/reserve` |
| `/room/events` | 每次入房只开一条有序流。按事件处理建组、`switch` 和聊天。不能用一次查询替代切换事件 |
| `/files/events` | 目录修订号变了，重新读可见文件和状态。通知次数与已传字节数无关 |
| `/status/targets` 和 `/status` | 先完整读完一次有限目录，再逐台带新挑战查签名授权。出现在目录里也可能已被撤销 |
| `/room/signal` | 正式入房后才用的双向媒体信令。这里传协商消息，声音另走 UDP |

接口细节请参阅[事件序列和信令格式](/reference/api#streams)与[房间协调器](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go)。

### 一次通话里有哪些编号？ {#ids}

| 标识 | 什么时候会变 |
| --- | --- |
| 账号和设备 | [`/me`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) 返回 `account` 和 `device`，各 32 字节。给原账号添一台设备，新设备有独立的编号和证书指纹 |
| 房间 | 大厅列表用 `room_id`，[申请入房](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sessions.go)时传 `room`。改显示名不改编号。默认大厅是 `friends`。编号允许 1～64 个区分大小写的 ASCII 字母、数字、下划线或连字符 |
| `session`、`entry_id` | 房内还有其他成员留守时，你退出再进，场次 `session` 不变，但会获得新的入房号 `entry_id`。最后一位正式成员离开后，下一场另起编号 |
| `roster_revision`、`round` | 前者记录正式名单的变化，后者标识一次建组候选。相同成员例行换钥也会有新轮号 |
| 媒体别名 | Go 为正式入房分配的临时 LiveKit 身份，离房后进入清理队列 |
| `file_id`、`transfer_id` | `/files/ticket` 用字段 `id` 传设备生成的文件编号。块地址用服务端分配的传输编号 `transfer_id`，取块还需要票据 |

## 语音途中的两层保护 {#media-dtls-pq}

成员正式入房后，[Go 网关](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go#L85)为其临时媒体别名签发[一分钟有效的入场凭证](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/room/service.go#L58)，并由网关代连内网 `ws://livekit:7880/rtc/v1`。终端既拿不到这张凭证，也无需暴露公网 `/rtc` 入口；这一分钟仅约束凭证兑换入场的时效，通话本身不受此限。

**第一层：终端与 LiveKit 之间的传输保护。** WebRTC 通过 DTLS 为 SRTP 协商链路密钥。在两端支持的链路上，优先启用 [DTLS 1.3](https://www.rfc-editor.org/rfc/rfc9147.html) 与后量子混合密钥交换组 `X25519MLKEM768`。LiveKit 1.14.1 [识别客户端 SDK](https://github.com/livekit/livekit/blob/v1.14.1/pkg/rtc/clientinfo.go#L128-L131) 后，可在[应答时担任 DTLS 服务端](https://github.com/livekit/livekit/blob/v1.14.1/pkg/rtc/transport.go#L465-L467)，并在启用混合交换时[优先选用该组](https://github.com/livekit/livekit/blob/v1.14.1/pkg/rtc/transport.go#L397-L409)。

| 客户端 | `Chirp-Media-SDK` 的值 | 媒体实现 |
| --- | --- | --- |
| [Apple](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) | `swift` → `SWIFT` | LiveKit Swift 2.21.0，WebRTC 150.7871.10 |
| [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/libs.versions.toml) | `android` → `ANDROID` | LiveKit Android 2.32.0，WebRTC 150.7871.10 |
| [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) | `windows` → `GO` | LiveKit Go 2.20.1，Pion DTLS 4.0.4 |

这项可选请求头仅用于声明客户端所用的媒体栈，本身不赋予任何权限，也不等同于某次握手实际落地的密钥组证明。三端均允许在必要时回落至经典 `X25519`，具体策略可对照 [WebRTC 默认优先级](https://github.com/webrtc-sdk/webrtc/blob/45da21b2e48019b9b7c4ef158e73aad7cfb7793e/rtc_base/ssl_stream_adapter.cc#L151-L179)与 [Windows 兼容性测试](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/rtc_test.go#L150)。

**第二层：发言者到听众之间的端到端保护。** 音频在终端完成 Opus 编码后即刻按帧独立加密，接收端须验签解密双双通过才交付解码器。LiveKit 仅能看到包长与 [Opus 首字节](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/frame.rs#L28)（用于路由与基础帧解析），语音主体全程为密文，且该首字节同样纳入附加认证数据（AAD）校验。详见[逐帧语音保护](/reference/e2ee-v6#per-frame-voice)。

## 重启之后留下什么？ {#storage}

计划重启前，请先提醒房内成员另存所需文件。服务重新拉起后，已注册成员、登记设备和房间配置完好如初，但进行中的通话、尚未领取的配对交付以及传输中的文件均会清零重来。若重启恰好打断了设备配对，请[先核对新机是否已保存身份](/guide/devices#interrupted)。

| 位置 | 保存的内容 |
| --- | --- |
| [`data/chirp.db`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/schema.sql) | 站点、代次、申请、账号与头像、设备、封禁与撤销、加密的信任库、房间和密码校验值等。也跟踪登录、预留、配对交付、媒体清理和文件投递状态 |
| `data/keys/` | 按代保存的证书、委托、清单、在线密钥和媒体凭据。运行中的应用只读挂载，根备份另存 |
| `data/attachments/` | 根目录编排里的临时密文。源码编排单独挂载卷。不要把其他文件放进去 |
| `log/` | Go 的日志与数据目录分开，默认保留当天和前六天。反代、宿主机的日志另算 |
| Go 进程内存 | 登录挑战、管理确认、核验中继、建组状态、短期事件队列、单次票据。站点没有持久聊天记录 |

[SQLite](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/store.go) 启用了 WAL 日志、外键约束与 `secure_delete`，仅接受空库或架构严格匹配的 `user_version = 102`。直接拷贝运行中的主库文件极易遗漏 WAL 中的未落盘事务；同样，删除账号也无法追溯抹除此前做过的历史备份。[停机与备份](/hosting/maintenance#backup-and-check) · [目录清单](/hosting/operations#paths)

Go 进程对数据目录持有独占锁。对外放行流量前，[`ResetRuntime`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go) 会在单一事务内清理上一轮生命周期残留的活跃登录、配对交付与文件传输状态——因此把数据库拷到另一台机器也无法接管内存里的通话现场。离线生成邀请码不会触发此重置。

## 还有哪些连接不经过站点？ {#other-connections}

[Apple](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/NetworkClock.swift)、[Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/NetworkClock.kt) 与 [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/network_time.go) 终端还会经 `123/UDP` 向 `time.windows.com`、`ntp.aliyun.com` 和 `time.cloudflare.com` 校准网络时间，防止本机时钟漂移导致证书与授权快照误判。客户端绝不修改系统时钟；若偏差超过 2 秒或校时失败，请排查设备时钟与网络连通性。

macOS 官网直装版、Windows 与 Android 客户端还会发起独立的 HTTPS 请求访问 `getchirp.youzifeile.com/api/releases` 检查版本更新；Apple 商店版则完全交由商店渠道分发。详见[更新检查与隐私](/privacy#updates)。
