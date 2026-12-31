---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2027-01-01T02:21:07+08:00'
description: "查 82 条隧道内接口的路径、字段、正文限制和 Go 源码，核对首包、事件流、管理确认、错误处理及 Rust 原生调用。"
---

<script setup>
import RouteIndex from '../.vitepress/theme/components/RouteIndex.vue'
</script>
# 接口与原生调用

在浏览器里能打开站点首页，为什么直接向 `/login` 发请求却得到 404？因为站点只把发现、隧道入口和少数其他路径放在公网。**登录、房间和管理请求都在隧道里面。**

[查接口](#routes) · [第一条请求](#profile) · [处理返回码](#errors) · [Rust 与 C 接口](#abi)

## 反向代理会看到什么 {#public}

使用原路径，不加查询参数。下表是 [Go 网关](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go)直接接收的请求。反向代理还可能有自己的限制，部署时请核对[网络配置](/hosting/)。

| 方法和路径 | 如何判断结果 |
| --- | --- |
| `GET /`、`HEAD /` | 站点首页。`Accept-Language` 首选中文时给简体中文，其余默认英文。见 `Content-Language` 和 `Vary` |
| `GET`、`HEAD` 静态资源 | 仅下方列出的 7 个文件 |
| `GET /livez` | 200 说明进程能答复 |
| `GET /healthz` | 200 还说明在线证书未过期、进程和数据库的代次一致。登录、语音和附件仍要单独试 |
| `GET /.well-known/chirp/v6` | `application/cbor`，返回 `root`、`root_der`、`online_der`、`delegation` 和 `manifest` 五个字节串 |
| `GET /v6/tunnel` | 升级 WebSocket。二进制消息按顺序拼成内层 TLS 字节流 |
| `PUT /v6/transfers/{transfer_id}/chunks/{index}` | 上传完整密文块，成功返回 204 |
| `GET /v6/transfers/{transfer_id}/chunks/{index}` | 取整块返回 200，取单段 `Range` 返回 206 |

[首页资源清单](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/home.go)包括 `/assets/coast.css`、`/assets/chirp.png`、`/assets/app-icon.png`、`/assets/horizon.webp`、`/assets/horizon-night.webp`、`/assets/cape.webp`、`/assets/cape-night.webp`。

发现清单、建立隧道、上传块和下载块这四类请求都要检查在线证书和数据库代次。即使首页正常，它们也可能返回 503。块地址里的 `transfer_id` 是站点返回的 64 个小写十六进制字符，领票时的文件 `id` 只有 32 个。块号从 0 开始。

每个块请求只带一个 `Authorization: Bearer <token>`。上传和下载都省略 `If-Range`。匹配[单次票据](/reference/attachments#resume)后，即使请求失败也要换票。

- `PUT` 不带 `Range`，`Content-Type` 为 `application/octet-stream`，`Content-Length` 等于该块完整密文的字节数。
- `GET` 的 `Range` 必须与领票时的区间原文完全相同。取整块时两边都省略区间。不要重复发送 `Range`，否则可能返回 404。

## 第一条请求应该发什么 {#profile}

先核验发现材料和[实际握手的证书](/reference/architecture#pq-tunnel)。连接码里的 `root` 是根公钥指纹，发现响应里的同名字段是公钥本身。每条新隧道都要单独完成握手和应用协议声明。

1. 内层握手只报 TLS 1.3、`TLS_AES_256_GCM_SHA384`、ML-KEM-1024、ML-DSA-87 和 `h2`。每一项的[候选列表](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go)都只能有这一个值。另看 [SNI 和扩展限制](/reference/architecture#limits)。双方用 `EXPORTER-Chirp-v6-binding` 和 `[sid, origin]` 的确定性 CBOR 编码导出 48 字节连接绑定值。
2. 单独发 `POST /session/profile`。`Content-Type` 只能出现一次，值为 `application/cbor`。正文解码后是 `{"profile":"chirp-room-security-v1"}`。下方是**32 字节的十六进制表示**（64 个字符），不要发送这串文本。
3. 收到 200，核对媒体类型、完整的 32 字节原样回显及正常结束。然后才能并发发其他请求。不要一边等回显一边抢先登录。

```text
a16770726f66696c657663686972702d726f6f6d2d73656375726974792d7631
```

**用 `/me` 试一下编码。** 登录后在同一条 HTTP/2 连接上发 `POST /me`。无参数也要发一个字节 `a0`，表示空映射 `{}`。空正文会被拒绝。成功时应看到 `account, device, name, is_admin`。

[协议声明](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go#L348) · [Go 编解码](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httprequest/cbor.go) · [Windows 客户端](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/tunnel.go)

## 查隧道内接口 {#routes}

以下全部使用 **POST**，路径不加 `/v6` 前缀、查询参数或额外转义。输入 `/room/` 只看以它开头的路径。也可以搜字段、用途，或展开一组查看。每条路径旁的数字是请求正文上限，固定长度和信令帧另有标注。「源码」直达这一版的处理函数。

`?` 表示字段是否出现取决于场景。`/sas/open` 和 `/sas/join` 里的斜杠分开两组字段，前一组用于好友核验，后一组用于本人配对。`{}` 表示传空映射。

<RouteIndex />

### 编码时容易漏掉的细节 {#encoding}

- 除 `/room/signal`，内层请求都用 `application/cbor`。按[确定性 CBOR](https://www.rfc-editor.org/rfc/rfc8949.html#section-4.2.1)编码。映射按键编码后的字节顺序排列。Go 解码到目标结构后再编码，逐字节比对。
- 请求最多嵌套 16 层，单个映射最多 32 对、数组最多 32 项。拒绝重复键、未知字段、不定长编码、额外标签和尾随字节。带标签的签名对象放在字节串里。
- 带 `omitempty` 的字段为零值时省略。第 0 块不用写 `index`。必填的布尔值要明确发送，即使是 `false`。字段清单表示解码后的值，不能拿显示顺序做编码顺序。
- 身份接口中的账号和设备 ID 通常是 32 字节串。房间控制的 `entry_id`、`round` 以及文件 ID 则是文本。`/devices` 里的指纹是 48 字节串，申请回执和审批请求用完整的十六进制文本。
- 普通响应最多 257 KiB。没有返回字段时，成功通常回 `{}`。**本人删除账号是例外**，仅在 200 且正文恰好是一个字节 `f6`（CBOR `null`）时确认成功。断线后先核对结果。

## 从申请到第一间房 {#flow}

| 场景 | 先后顺序 |
| --- | --- |
| 第一次注册 | 在本机保存并回读验证 `.chirpkey` 和恢复密码 → `/register` → 核对回执 → `/request` 确认批准 → `/activate/challenge` → `/activate` → 另外登录 |
| 用备份恢复 | `/recover` → 核对回执 → `/request` 确认批准 → 登录。申请结果不明时，先用原申请号查询 |
| 本人配对 | 新机开交换，旧机加入。核对数字后，旧机 `/pair` 登记并中继领取码，新机 `/pair/pickup` 领取后登录 |
| 登录 | `/login/challenge` → `/login` → `/me` → 核对授权。更换隧道后重新申请挑战 |
| 进房 | 查 `/state` 或订阅 `/events`。`/room/preflight` 只检查，`/room/reserve` 才占位。两次都要传 `voice_profile="chirp-voice-tree-v2"` |
| 候场和转正 | 预留成功就订阅 `/room/events`，用返回的 `entry_id` 约每 2 秒发 `/room/heartbeat`。位置约 6 秒到期，每次成功续期重新计时。依次完成资格检查和建组，等正式切换并取得许可后通信 |

注册和恢复都要核对回执里的申请号、申请类型、账号和完整指纹。注册还要比对提交的昵称。**注册获批后，回申请设备调用 `/activate`，用 `backup_confirmed=true` 声明本机已核对备份。** 回读或验证失败就停下。[注册与核对步骤](/guide/first-call#backup) · [Windows 客户端实现](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/identity.go)

**申请号由设备生成。** 首次提交前，保存由 64 个小写十六进制字符组成的申请号和申请材料。结果不明时先查原申请。确认未送达再原样补交。[申请校验](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/registration.go)

### 重连怎样避免挤掉另一台设备？ {#reconnect}

同一账号只有一份活动登录。激活和登录挑战各有 60 秒有效期，同一隧道发起下一次认证会使前一份挑战失效。请完成一次再开始下一次。每次登录都要申请新挑战并完成设备证明。下面的条件只决定是否允许替换登录。

| 请求条件 | 什么时候用 |
| --- | --- |
| 两项都省略 | 本人主动登录。成功会替换原登录，原设备的通话也会结束 |
| `previous` | 同一设备自动重连。传上次登录取得的 32 字节 `continuity`。站点检查上次的设备和标记，成功后沿用原标记 |
| `only_if_idle=true` | 本机重新核验本人后尝试空闲登录。站点必须既没有该账号的活动登录，也没有保留的登录标记 |

普通断线可能保留标记。处理完退出登录或服务重启会清除标记。带 `previous` 得到 409 `LOGIN_EXPIRED` 时，让用户主动登录，或在本机重新解锁后另取挑战，尝试空闲登录。**自动恢复时不要去掉条件重试。** 普通 403 也不能当作登录过期。[登录条件](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/login.go#L63)

### 配对、核验与头像 {#identity}

**配对有两个计时起点。** 领取码只能中继一次，收发都要在配对发起后 5 分钟内完成。凭码领取的 5 分钟从登记时算，两个时限会重叠。只要交付材料仍有效，新机就可以凭原码重试领取。新机首次成功登录、撤销、封禁或服务重启会清除对应交付材料。[配对中断怎么处理](/guide/devices#interrupted)

**好友核验**从房内邀请发出起最多 10 分钟。`room_context` 包含 `room, session, from_entry, to_entry, from_hash, to_hash`。接受方保留发起时的方向。离房后不能拿原邀请继续。[设备关系与短码](/reference/identity-and-pki)

**头像**要先在客户端裁切缩放。服务器只收 240 × 240 像素 PNG，图片最多 240 KiB，完整请求最多 256 KiB。原图能被客户端选中，不代表可以原样上传。[服务端检查](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/avatar.go#L50)

## 读事件流和媒体信令 {#streams}

[CBOR 序列](https://www.rfc-editor.org/rfc/rfc8742.html#section-2)把对象依次拼接。响应类型是 `application/cbor-seq`。一次网络读取可能只得到半个对象，也可能一次得到几个。保留没读完的字节，下一次接着解码。

| 路径 | 客户端应当怎么读 |
| --- | --- |
| `/status/targets` | 有限序列。12 秒内取齐同一快照，核对唯一 `kind="end"` 和正常 EOF。每个账号片最多 32 台设备，最多 2304 个账号片，另有终项。每项最多 4096 字节，合计不超过 8 MiB |
| `/events` | 收到整份大厅快照就替换旧状态，含邀请。不要把快照当成增量 |
| `/room/events` | 每个入房号保持一条流，按顺序处理建组、切换和聊天。已建立的流断开后，[服务端会释放这次入房](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go)。停止本次通信，刷新大厅并重新预留。不能沿用旧 `entry_id` 或补拉聊天 |
| `/files/events` | 收到修订号后查目录或文件状态。通知次数不能代表已传字节数 |

**目录只是待核对的清单。** 它最多包含 2048 个账号和 8192 台设备，撤销的设备和被封禁的账号也在内。先核对完整快照的序号、偏移、终项计数和本机记录。再逐台调用 `/status`，包括自己的设备。用各自的新挑战验证签名授权和有效期，不能凭目录里有这台设备就放行。[目录内容](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go#L105) · [客户端核对](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/authority.go#L495)

**媒体信令单独分帧。** 正式入房后用 `Chirp-Room` 和 `Chirp-Entry` 标明房间和入房号。`/room/signal` 请求及成功响应均为 `application/vnd.chirp.signal`。每帧先给 4 字节大端长度，随后是最多 256 KiB 的消息正文。

先发第一帧再等响应头，服务端等首帧 5 秒。可以发零长度帧，等 JOIN 后再协商。也可发提前准备的 Protobuf `SessionDescription`，类型为 `offer`，SDP 非空，不带轨道映射和未知字段。Go 构造协议版本 16 的 LiveKit 加入请求，关闭自动订阅。

后续上行帧是非空的 `SignalRequest`，下行是 `SignalResponse`。空的上行帧或不在[允许列表](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go#L222)里的消息会中止流。网关连不上媒体服务时，可能在建立流之前返回 502。

可选的 `Chirp-Media-SDK` 只接受单个小写值。`swift`、`android`、`windows` 分别对应 LiveKit 的 `SWIFT`、`ANDROID`、`GO`。省略时是 `UNKNOWN`。空值、多值或其他值会被拒绝。这条提示有助于媒体服务优先协商[混合密钥交换](/reference/architecture#media-dtls-pq)，不授予权限，也不保证协商结果。

[目录边界](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [事件写入](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/stream.go) · [信令](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) · [房间换轮](/reference/e2ee-v6#rotation)

## 管理写入为什么返回 428？ {#intent}

以批准一份注册申请为例。管理员界面把两次请求做成了[一次确认操作](/hosting/admin-console#confirm)。实现客户端时要保留第一次发送的**原始字节**。

1. 以管理员身份登录后，把 `request` 和 `fingerprint` 发到 `/admin/approve`，不带 `Chirp-Intent`。
2. 收到 428，核对 `operation` 等于原路径，`digest` 等于原正文的 SHA-384 字节串，`challenge` 是 64 个小写十六进制字符。把待批申请和完整指纹展示给管理员。
3. 管理员确认后，在挑战签发后 60 秒内，用同一登录、路径和原正文再发一次，加上 `Chirp-Intent: <challenge>`。取消就停在第二步。

每条隧道同时只留一个待确认挑战。新挑战会覆盖旧的，尝试确认就会消费。超时或回包不明时先刷新申请列表。确实需要再操作时重新请求确认。[管理处理函数](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/adminhttp/admin.go#L34)

## 按返回码决定下一步 {#errors}

先看状态和响应类型。内层错误通常是一个 CBOR 文本值。428 和 `ROUND_REPLACED` 返回映射。流开始前可能只有状态或普通文本，开始后可能直接断流。外层分块另有 JSON 错误或网关响应。

| HTTP | 结果和下一步 |
| --- | --- |
| 400 | `INVALID` 检查编码、长度、字段组合和语音协议。`RESERVED_NICKNAME` 换昵称。请求过大也可能只返回空正文 |
| 403、404 | `DENIED` 检查授权、密码和入房资格，不能直接推断已封禁。`NOT_FOUND` 检查路径、对象和版本 |
| 409 | `PROFILE_REQUIRED` 检查首包顺序。`PROFILE_MISMATCH` 停止业务并核对双方版本 |
| 409 | `LOGIN_EXPIRED` 转到[重连流程](#reconnect)。`LAST_ADMIN` 保留可用管理员。`SAS_PEER_BUSY` 先刷新邀请 |
| 409 | `ROOM_FULL` 等空位。`CONFLICT` 重读当前阶段和修订号。续许可的 `ROUND_REPLACED` 另行处理，见下文 |
| 413 | `ATTACHMENT_QUOTA` 检查文件容量和记录数。`DIRECTORY_LIMIT` 联系管理员，不要靠忽略部分设备绕过目录限制 |
| 415、428 | 415 核对媒体类型。428 按[管理确认](#intent)处理 |
| 429 | `BUSY` 可能触发限流或队列已满。降低频率，核对剩余时间 |
| 503 | `BUSY` 可能是密码或头像处理繁忙，稍后再试。`MAINTENANCE` 查看维护状态 |
| 500 | `INTERNAL` 检查站点状态，保留脱敏的时间、版本和复现步骤 |

**续许可遇到 `ROUND_REPLACED`。** 如果已经换轮，丢弃旧回复。若回复仍对应当前续租，先确认本机已经对候选发出 `accept`，资格和名单仍有效。`session, entry_id, round` 必须对应原场次、本人入房号和活动轮，`replacement` 和 48 字节的 `hash` 必须对应本机候选和它的确认摘要。不符时按无效回复处理。

全部匹配后立即停止旧发送，等待自己房间流上的有序切换决定。核对决定后按无许可激活，再申请新许可。其他 409 不能触发这条路径。[Windows 处理](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/permit.go#L405) · [Apple 处理](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/GroupSession.swift#L1003)

**限流按请求分组。** 每条隧道中的预检、预留和房间快照共用每秒 32 次、最多突发 48 次的额度。下列数字依次是每秒补充次数和最多积攒次数。回报为 8/16，心跳 4/8，登录后的 `/sas/open` 为 2/10。`/account/delete/challenge` 最多积攒 3 次，每 5 秒补 1 次。建组、许可和聊天另共用房间流的 32/48 额度。余额不足 3 次时优先留给许可和聊天。

[错误映射](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go#L487) · [客户端错误码查询](/reference/error-codes) · [诊断日志](/reference/chirplog)

## 身份签名对象 {#cose}

Chirp 使用带标签 18 的 [COSE_Sign1](https://www.rfc-editor.org/rfc/rfc9052.html#section-4.2)。受保护头为 `{1: -50}` 的确定性编码，未保护头为 `{}`，外部附加数据为空字节串。载荷都以 `[6, kind, sid, origin, …]` 开头。下表按顺序列出余下元素。时间为 Unix 秒，`H` 表示对原始字节取 SHA-384。

| 类型和签发者 | 余下元素 |
| --- | --- |
| `delegation` 站点根 | 代次、生效时间、到期时间、在线签名公钥 |
| `manifest` 在线密钥 | 代次、`H(完整委托)` |
| `device` 账号根或上级设备 | 账号 ID、设备 ID、父摘要、签发公钥、登录公钥、互认公钥 |
| `revoke` 本人另一台设备 | 账号 ID、签发设备证书摘要、目标设备 ID、目标证书摘要 |
| `device-status` 在线密钥 | 代次、挑战、签发时间、刷新时间、到期时间、账号版本、账号 ID、账号根、设备 ID、证书链、封禁标志、撤销标志、证据 |

第一张设备证书的父摘要取账号根公钥的摘要，后续取完整上级证书的摘要。[身份格式](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go) · [授权和信任](/reference/identity-and-pki)

## 共享 Rust 核心的 C 接口 {#abi}

每个站点会话使用独立的 `ChirpMLSContext`。操作号、参数顺序和所有权以[同版头文件](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h)为准。`CHIRP_FRAME_ABI = 2` 描述本机调用约定，和应用协议声明分开。

- `chirp_mls_call` 只在调用期间借用输入。0 成功，−1 拒绝，−2 表示语音内部失败或 panic，要停用并清理本次入房。非空输出缓冲区原样交还 `chirp_mls_buffer_free` 一次，所有调用结束后再释放上下文。
- 身份和备份用操作 1–12，隧道、登录与状态用 20–28，短码与配对用 30–38。房间和握手用 40–46，建组与确认用 50–54、60，聊天用 57–59。63–69 处理轮次、许可、授权、切换和暂停。
- 70–73 分别设置本机核验位图、准备报告、在接受前复核、读取当前视图。74–76 为同名单轮换生成挑战、准备补充报告、执行切换。读取核验视图本身不会授予发送权限。

**实时语音另走 `chirp_voice_*`。** 发送输入 1 至 4096 字节，输出多 30 字节，Apple、Android 和 Windows 客户端实际发送时都把输入限制在 1070 字节以内。[怎样查超长帧](/reference/chirplog#voice) 接收输入 31 至 4126 字节，输出少 30 字节。发送传入真实采集轮号，接收传 `NULL`。输入输出缓冲区不得重叠。

| `chirp_voice_frame` | 宿主应如何处理 |
| --- | --- |
| `0 OK` | 核对写入长度，交付前再查平台绑定和本地回执。回执不得上网 |
| `1 STALE` | 重复、过期或窗口外，丢弃 |
| `2 DENIED` | 丢弃，核对绑定、开关、采集轮号和许可 |
| `3 AUTH` | 认证失败或来源轮次不明确，丢弃 |
| `4 BUFFER` | 检查输入和容量，不重用已经分配的帧号 |
| `5 TX_EXHAUSTED` | 本轮已分配 65,536 帧，等待正常换轮 |
| `6 INTERNAL` | 核心已关闭语音会话，立即停用所有方向并清理 |
| `7 BUSY` | 忙或达到处理上限，丢弃这一帧，避免阻塞其他音轨 |

**这两个回执接口的成功值不同。** 发送前检查 `chirp_voice_valid(...) == 1`。接收端检查 `chirp_voice_valid_source(...) == CHIRP_FRAME_OK`（值为 0），同时确认返回的来源轮有效且 `remaining_ms > 0`。来源可能是当前轮，也可能是宽限内的上一轮。查询不会续期或消费回执。检查失败就丢弃，不能交付缓冲区的旧内容。

跨线程持有强引用，换轨先解绑，离房先撤销再排空回调。

[语音调用边界](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/ffi.rs) · [逐帧语音](/reference/e2ee-v6#per-frame-voice) · [构建和联调](/development/testing)
