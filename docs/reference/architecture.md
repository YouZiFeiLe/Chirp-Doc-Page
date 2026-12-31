---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:06:39+08:00'
description: "一句话如何抵达对方的设备？沿着聊天和语音两条路径，看懂 Nginx、Go 和 LiveKit 的分工，找出能登录却听不到声音的原因。"
---

<script setup>
import ArchitectureMap from '../.vitepress/theme/components/ArchitectureMap.vue'
</script>

# 从客户端到服务器

你在房间里打了三个字，**「门口见」**。小满看得到，站点管理员能看到吗？

如果管理员也在房间里，收到了这条消息，那当然能。只靠运行服务器，他能知道谁在房里、什么时候有流量，却读不到这三个字。试着在图里切换视角，看看每一站收到的东西。

<ArchitectureMap />

图中省略了回程的反向代理。两台设备分别连到站点，各有一条隧道。**隧道在 Go 服务结束，房间内容的加密一直延伸到收件人的设备。** 这也解释了为什么服务器能检查房间密码、处理申请和封禁，却不能从数据库里调出一段聊天记录。

## 能登录，为什么还会没声音？ {#routes}

用同一台机器部署，几种流量也会分开走。下面以自备 Nginx 的默认端口为例。选择「语音」，看看哪一段不经过反代。

<NetworkTopologyDiagram />

- **登录、聊天和入房协商**共用 `443/TCP` 上的隧道。宿主机 Nginx 可把连接转给 `127.0.0.1:18115` 的 Go 服务。用[配套 HTTPS 容器](/hosting/http-01)时，反代从容器网络访问 `app:18115`。
- **发文件**时，设备在隧道里申请传输并领票。服务器按预留时已正式入房的成员确定收件人，请求里没有可选的收件人名单。设备通过外层 HTTPS 单独传[加密文件块](/reference/attachments#path)，每块密文最多 1 MiB。反代能看到块路径、请求头和传输量。不要记录带票据的请求头。
- **说话**时，设备把已经加密的音频交给 LiveKit，由它向订阅者转发。这样的媒体服务器叫 SFU。五个人通话，发言者不用分别给四个人建立直连。代价是每台设备都得能连到这个转发点。

[默认编排](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml)让 LiveKit 直接收发 `7882/UDP`，没有启用 TCP 备用通道或 TURN 中继。如果所有人都能登录却都听不到声音，先核对[媒体地址、端口和防火墙](/hosting/operations#ports)。只在某个网络下无声，可以换网络对照，再查[声音与设备](/guide/audio-and-profile)。

## 已经有 HTTPS，为什么还要一条隧道？ {#pq-tunnel}

HTTPS 帮助设备确认自己连到了正确的域名。站点还要回答另一个问题，**这个域名后面的服务，还是邀请我加入的那一座吗？** 管理员可以换外层证书、改反代，设备仍应认得原来的站点根。

<PqTunnelDiagram />

1. **从连接码开始。** 设备记住公开地址 `origin`、32 字节站点编号 `sid` 和根公钥的 SHA-384 指纹 `root`。发现请求不跟随重定向。响应里的 `root` 是原始公钥，设备据此核对指纹和根证书，再检查根签署的委托、在线密钥签署的清单、期限及本机记住的代次下限。[站点身份与换证](/reference/identity-and-pki)
2. **升级到 WebSocket。** 客户端发出 `GET /v6/tunnel`。[Nginx](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml#L177) 转发升级请求，[Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L231) 接受后，双方开始传输二进制消息。
3. **在里面握手。** 客户端的 [rustls](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/tunnel.rs#L224) 核对 [Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L87) 在这次握手里真正出示的证书，包括主机名、在线公钥和签名。握手后双方以 `EXPORTER-Chirp-v6-binding` 和确定性 CBOR 编码的 `[sid, origin]` 导出 48 字节。激活、登录和本人删号的挑战证明都用到它。断线重连后要重新取挑战。[通道绑定](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L251) · [登录证明](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/login.go)
4. **先声明协议，再做业务。** 新隧道的首条请求必须是 `POST /session/profile`。设备发出声明 `chirp-room-security-v1` 的 32 字节 CBOR 数据，核对原样回显后才继续。遇到 `409` 时，先查[首包示例与错误分支](/reference/api#profile)。

### 对接客户端时的硬性条件 {#limits}

内层只接受一组 [TLS 1.3](https://www.rfc-editor.org/rfc/rfc8446.html) 参数。版本、密钥交换组、签名算法、密码套件和应用协议各报一项。加上备用项也会被拒绝。

| 项目 | 要求 |
| --- | --- |
| 密钥交换与服务端签名 | [ML-KEM-1024](https://csrc.nist.gov/pubs/fips/203/final)（`0x0202`）和 [ML-DSA-87](https://csrc.nist.gov/pubs/fips/204/final)（`0x0906`） |
| 加密套件与 ALPN | `TLS_AES_256_GCM_SHA384`（`0x1302`）和 `h2`，也就是 [HTTP/2](https://www.rfc-editor.org/rfc/rfc9113.html) |
| 连接身份 | SNI 对应站点主机名，IP 地址不发 SNI。无需客户端证书，禁用会话恢复、预共享密钥和 0-RTT |
| WebSocket | 只用二进制消息。服务端每条最多收 256 KiB、发 64 KiB。消息边界与 TLS 记录、HTTP/2 帧无关 |
| [Go 端时限和流量限制](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L161) | 内层握手 10 秒。最多 32 条并发流，接收帧上限 256 KiB。读空闲 20 秒发探测，等回应 10 秒，写入无进展限 15 秒。连接空闲上限 5 分钟 |

## 大厅有空位，为什么还要等？ {#streams}

大厅显示的是刚才那一刻的快照。你和小满同时点进最后一个空位，只有服务器完成预留时才知道谁占到了它。每间房共 **10 个名额，候场也算在内**。占到位也不等于已经拿到了这轮通话的密钥。

设备先核对授权和已知身份。符合条件的新人可以自动排队建组，无需先和每个人手动核对短码。准备期间，原成员在当前许可有效时仍能交谈。切到新一轮后，新人才会收到之后发出的内容。许可失效时，客户端会暂停相应收发。[房间换钥过程](/reference/e2ee-v6#rotation)

| 沿同一条隧道发出的请求 | 能用它来决定什么 |
| --- | --- |
| `/events` | 用新快照刷新资料、成员、候场人数、维护和邀请。真正占位看 `/room/reserve` |
| `/room/events` | 每次入房只开一条有序流。按事件处理建组、`switch` 和聊天。不能用一次查询替代切换事件 |
| `/files/events` | 目录修订号变了，重新读可见文件和状态。通知次数与已传字节数无关 |
| `/status/targets` 和 `/status` | 先完整读完一次有限目录，再逐台带新挑战查签名授权。出现在目录里也可能已被撤销 |
| `/room/signal` | 正式入房后才用的双向媒体信令。这里传协商消息，声音另走 UDP |

接口实现见[事件序列和信令格式](/reference/api#streams)与[房间协调器](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go)。

### 一次通话里有哪些编号？ {#ids}

| 标识 | 什么时候会变 |
| --- | --- |
| 账号和设备 | [`/me`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) 返回 `account` 和 `device`，各 32 字节。给原账号添一台设备，新设备有独立的编号和证书指纹 |
| 房间 | 大厅列表用 `room_id`，[申请入房](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sessions.go)时传 `room`。改显示名不改编号。默认大厅是 `friends`。编号允许 1～64 个区分大小写的 ASCII 字母、数字、下划线或连字符 |
| `session`、`entry_id` | 小满留在房里，你出去再进，场次不变，你的入房号会变。最后一位正式成员离开后，下一场另起编号 |
| `roster_revision`、`round` | 前者记录正式名单的变化，后者标识一次建组候选。相同成员例行换钥也会有新轮号 |
| 媒体别名 | Go 为正式入房分配的临时 LiveKit 身份，离房后进入清理队列 |
| `file_id`、`transfer_id` | `/files/ticket` 用字段 `id` 传设备生成的文件编号。块地址用服务端分配的传输编号 `transfer_id`，取块还需要票据 |

## 语音途中的两层保护 {#media-dtls-pq}

正式入房后，[Go 网关](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go#L85)用临时别名签发[一分钟有效的入场凭证](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/room/service.go#L58)，自己连内网 `ws://livekit:7880/rtc/v1`。客户端拿不到这张签入凭证，也不用访问公网 `/rtc`。这一分钟限制的是使用凭证加入的时间，通话可以更长。

**设备到 LiveKit 这一段**使用 WebRTC。DTLS 为 SRTP 协商密钥。在支持的链路上，双方可以用 [DTLS 1.3](https://www.rfc-editor.org/rfc/rfc9147.html) 和混合组 `X25519MLKEM768`。LiveKit 1.14.1 [识别 SDK](https://github.com/livekit/livekit/blob/v1.14.1/pkg/rtc/clientinfo.go#L128-L131) 后可在[应答时担任 DTLS 服务端](https://github.com/livekit/livekit/blob/v1.14.1/pkg/rtc/transport.go#L465-L467)，在启用混合交换时[优先选用这个组](https://github.com/livekit/livekit/blob/v1.14.1/pkg/rtc/transport.go#L397-L409)。

| 客户端 | `Chirp-Media-SDK` 的值 | 媒体实现 |
| --- | --- | --- |
| [Apple](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) | `swift` → `SWIFT` | LiveKit Swift 2.21.0，WebRTC 150.7871.10 |
| [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/libs.versions.toml) | `android` → `ANDROID` | LiveKit Android 2.32.0，WebRTC 150.7871.10 |
| [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) | `windows` → `GO` | LiveKit Go 2.20.1，Pion DTLS 4.0.4 |

这个可选请求头只说明客户端用的 SDK。它不授予权限，也不能证明某次连接实际选了哪个组。三端都允许普通 `X25519`，可以对照 [WebRTC 的默认顺序](https://github.com/webrtc-sdk/webrtc/blob/45da21b2e48019b9b7c4ef158e73aad7cfb7793e/rtc_base/ssl_stream_adapter.cc#L151-L179) 和 [Windows 的兼容性测试](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/rtc_test.go#L150)。

**从发言者到听众这一段**还有一层独立保护。声音在设备上编码后就按帧加密，接收端验证通过才解码播放。LiveKit 能看到包长和 [Opus 的第一个字节](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/frame.rs#L28)，但语音主体仍是密文。这个首字节也参与认证。详见[逐帧保护](/reference/e2ee-v6#per-frame-voice)。

## 重启之后留下什么？ {#storage}

重启前先通知房里的人保存需要的文件。重新开站后，原来的成员和房间还在，通话、未领取的配对和进行中的传输却不能接着用。已经登记的设备仍会保留。若重启时碰巧正在配对，请[先看新机有没有保存成功](/guide/devices#interrupted)。

| 位置 | 保存的内容 |
| --- | --- |
| [`data/chirp.db`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/schema.sql) | 站点、代次、申请、账号与头像、设备、封禁与撤销、加密的信任库、房间和密码校验值等。也跟踪登录、预留、配对交付、媒体清理和文件投递状态 |
| `data/keys/` | 按代保存的证书、委托、清单、在线密钥和媒体凭据。运行中的应用只读挂载，根备份另存 |
| `data/attachments/` | 根目录编排里的临时密文。源码编排单独挂载卷。不要把其他文件放进去 |
| `log/` | Go 的日志与数据目录分开，默认保留当天和前六天。反代、宿主机的日志另算 |
| Go 进程内存 | 登录挑战、管理确认、核验中继、建组状态、短期事件队列、单次票据。站点没有持久聊天记录 |

[SQLite](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/store.go) 启用 WAL、外键和 `secure_delete`，只接受空库或结构匹配的 `user_version = 102`。复制运行中的单个主库文件可能漏掉 WAL 里的写入。删除账号也无法追溯清除此前的备份。[停机与备份](/hosting/maintenance#backup-and-check) · [目录清单](/hosting/operations#paths)

服务进程独占数据目录。对外处理请求前，[`ResetRuntime`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go) 在同一事务里清理上一轮运行留下的登录、配对交付和传输。另一台机器只拿到数据库，也接不过内存里的通话。生成邀请不会触发这次重置。

## 还有哪些连接不经过站点？ {#other-connections}

[Apple](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/NetworkClock.swift)、[Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/NetworkClock.kt) 和 [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/network_time.go) 还会经 `123/UDP` 向 `time.windows.com`、`ntp.aliyun.com` 和 `time.cloudflare.com` 核对时间。客户端不会替你修改系统时钟。时差超过 2 秒或无法完成检查时，请核对设备时间和网络。

macOS 官网版、Windows 和 Android 可通过独立的 HTTPS 请求访问下载站 `getchirp.youzifeile.com/api/releases` 检查更新。Apple 商店版通过商店更新。详见[更新检查与隐私](/privacy#updates)。
