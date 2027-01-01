---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2027-01-02T05:05:00+08:00'
description: "查阅 82 条隧道内接口的路径、字段、正文上限与 Go 源码，掌握确定性 CBOR 编码、首包声明、事件流、428 管理确认、错误处理与 Rust C-FFI 调用边界。"
---

<script setup>
import RouteIndex from '../.vitepress/theme/components/RouteIndex.vue'
</script>
# 接口与原生调用

能在浏览器里正常打开站点首页，为什么直接向 `/login` 发请求却会收到 404？因为 Chirp 把协议面切分成了内外两层：公网入口只暴露站点发现、隧道接入以及极少数静态和传输路径，让**所有登录、房间控制与管理请求**全部封装在抗量子加密隧道之内，对外完全不可见。

[查接口](#routes) · [第一条请求](#profile) · [处理返回码](#errors) · [Rust 与 C 接口](#abi)

## 反向代理会看到什么 {#public}

公网请求必须严格使用原路径且不附带查询参数。下表列出了 [Go 网关](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go)直接受理的全部公网接口；如果前端部署了反向代理，代理层可能另有超时或请求体上限，配置时请对照[网络配置](/hosting/)逐项核对。

| 方法和路径 | 预期行为与判断方式 |
| --- | --- |
| `GET /`、`HEAD /` | 返回站点首页。当 `Accept-Language` 将中文排在首位时返回简体中文，其余默认返回英文，具体见 `Content-Language` 与 `Vary` 响应头 |
| `GET`、`HEAD` 静态资源 | 仅放行下方列出的 7 个静态文件，其余路径一律拒绝 |
| `GET /livez` | 返回 200 表示服务进程存活且能够响应 HTTP 请求 |
| `GET /healthz` | 返回 200 进一步确认在线证书尚未过期，且进程与数据库的代次保持一致；但登录、语音与附件链路仍需单独验证 |
| `GET /.well-known/chirp/v6` | 返回 `application/cbor`，内含 `root`、`root_der`、`online_der`、`delegation` 和 `manifest` 五个字节串 |
| `GET /v6/tunnel` | 升级为 WebSocket 连接，按接收顺序拼接二进制消息即可还原内层 TLS 字节流 |
| `PUT /v6/transfers/{transfer_id}/chunks/{index}` | 上传单个完整的密文分块，写入成功后返回 204 |
| `GET /v6/transfers/{transfer_id}/chunks/{index}` | 拉取完整密文分块返回 200，拉取单个字节区间 `Range` 返回 206 |

[首页资源清单](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/home.go)仅包含以下 7 个文件：`/assets/coast.css`、`/assets/chirp.png`、`/assets/app-icon.png`、`/assets/horizon.webp`、`/assets/horizon-night.webp`、`/assets/cape.webp`、`/assets/cape-night.webp`。

发现清单、隧道建立、分块上传和分块下载这四类路径都会实时校验在线证书有效期及数据库代次，因此即使首页仍能打开，这些接口也可能返回 503。需要注意两个标识符的长度差异：分块路径中的 `transfer_id` 是服务端签发的 64 位小写十六进制字符串，而领票时使用的文件 `id` 为 32 位；分块序号 `index` 从 0 开始计数。

每个分块请求只能携带单个 `Authorization: Bearer <token>` 请求头，上传与下载均须省略 `If-Range`。一旦请求命中对应的[单次票据](/reference/attachments#resume)，无论后续传输成败，该票据都会被立即核销，重试前必须重新领票。

- `PUT` 请求不得携带 `Range`，必须声明 `Content-Type: application/octet-stream`，并将 `Content-Length` 精确设为该分块完整密文的字节数。
- `GET` 请求的 `Range` 必须与领票时约定的区间文本逐字符一致；拉取整块时双方都须省略区间。重复发送 `Range` 请求头可能导致服务端返回 404。

## 第一条请求应该发什么 {#profile}

建立内层连接前，客户端必须先核验发现响应中的签名材料，并将其与[实际握手呈现的证书](/reference/architecture#pq-tunnel)相互印证。请留意字段语义的区分：连接码里的 `root` 是根公钥指纹，而发现响应里的同名字段是根公钥原文。每一条新建隧道都必须独立完成内层握手与应用协议声明。

1. 内层握手采用严格的单值协商（singleton offer）：客户端只能声明 TLS 1.3、`TLS_AES_256_GCM_SHA384`、ML-KEM-1024、ML-DSA-87 与 `h2`，每一项的[候选列表](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go)都只能有唯一值，不留任何降级或回退余地（另见 [SNI 与扩展限制](/reference/architecture#limits)）。握手完成后，双方以标签 `EXPORTER-Chirp-v6-binding` 和确定性 CBOR 编码的 `[sid, origin]` 为上下文，各自导出 48 字节的连接绑定值。
2. 随后单独发送 `POST /session/profile`。请求头中 `Content-Type` 只能出现一次且必须为 `application/cbor`，正文解码后应为 `{"profile":"chirp-room-security-v1"}`。下方 64 位十六进制文本展示的是**原始 32 字节**的内容，实际发送时请传输二进制字节本身，而不要发送这串十六进制字符。
3. 只有收到 200 响应，并确认响应媒体类型正确、完整 32 字节被原样回显且 HTTP/2 流正常关闭之后，客户端才能在这条隧道上并发发起其他请求。就像过闸门一样，必须等首包回显校验通过再放行后续流量，切勿在等待期间抢先发起登录。

```text
a16770726f66696c657663686972702d726f6f6d2d73656375726974792d7631
```

**用 `/me` 验证你的编码器**　登录成功后，可在同一条 HTTP/2 连接上发送 `POST /me`。即使接口无需任何参数，也必须发送单字节 `a0` 来表示 CBOR 空映射 `{}`，完全为空的请求体会被服务端拒绝。调用成功时应返回 `account, device, name, is_admin`。

[协议声明](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go#L348) · [Go 编解码](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httprequest/cbor.go) · [Windows 客户端](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/tunnel.go)

## 查隧道内接口 {#routes}

下方列出的全部隧道内接口均使用 **POST** 方法，路径中不包含 `/v6` 前缀、查询参数或多余转义。在搜索框中输入 `/room/` 可按前缀筛选房间接口，也可以按字段名、用途检索，或直接展开分组浏览。每条路径旁标注的数字为请求正文上限，固定长度请求与信令帧另行注明；点击「源码」可直接跳转到当前版本对应的 Go 处理函数。

字段旁的 `?` 表示该字段按场景可选出现。`/sas/open` 与 `/sas/join` 中的斜杠用于区分两套场景字段：前者面向好友核验，后者面向本人设备配对。`{}` 表示该接口接受一个空映射。

<RouteIndex />

### 编码时容易漏掉的细节 {#encoding}

- 除 `/room/signal` 外，所有内层请求均使用 `application/cbor`，并严格遵循[确定性 CBOR](https://www.rfc-editor.org/rfc/rfc8949.html#section-4.2.1) 规范，映射键须按其编码后的字节序排列。Go 服务端在反序列化为目标结构后会立刻重新编码，并与收到的原始字节逐一比对，以此消除任何非规范编码带来的歧义。
- 请求体最多允许嵌套 16 层，单个映射最多包含 32 个键值对，单个数组最多包含 32 个元素。重复键、未知字段、不定长编码、多余标签以及尾随字节均会被直接拒绝；带标签的签名对象必须封装在字节串内传递。
- 带有 `omitempty` 标记的字段处于零值时必须省略，例如第 0 块不得写入 `index`。必填布尔字段则必须显式写出，哪怕取值为 `false`。上方索引展示的是解码后的字段集合，其展示顺序并不等同于线上传输时的键排序。
- 身份接口中的账号 ID 与设备 ID 通常编码为 32 字节串，而房间控制中的 `entry_id`、`round` 以及文件 ID 则采用文本串。`/devices` 中的指纹为 48 字节串，申请回执与审批请求则使用完整的十六进制文本。
- 普通响应体上限为 257 KiB。无返回字段的接口在成功时通常回传 `{}`，但**本人删除账号**是唯一例外：仅当状态码为 200 且正文恰好为单字节 `f6`（CBOR `null`）时，才能确认删除已生效。若途中发生断线，请先核对实际状态再决定下一步。

## 从申请到第一间房 {#flow}

| 场景 | 协议先后顺序 |
| --- | --- |
| 第一次注册 | 在本机保存并回读验证 `.chirpkey` 与恢复密码 → `/register` → 核对回执 → `/request` 确认获批 → `/activate/challenge` → `/activate` → 单独发起登录 |
| 用备份恢复 | `/recover` → 核对回执 → `/request` 确认获批 → 登录；若提交结果不明，务必先用原申请号查询状态 |
| 本人配对 | 新设备开启交换、旧设备加入；双方核对短码后，旧设备调用 `/pair` 完成登记并中继领取码，新设备通过 `/pair/pickup` 领取材料后登录 |
| 登录 | `/login/challenge` → `/login` → `/me` → 核对授权；一旦更换底层隧道，必须重新申请挑战 |
| 进房 | 读取 `/state` 或订阅 `/events`；`/room/preflight` 仅做资格预检，`/room/reserve` 才实际占位，两次请求均须传入 `voice_profile="chirp-voice-tree-v2"` |
| 候场和转正 | 占位成功后立刻订阅 `/room/events`，并以返回的 `entry_id` 约每 2 秒发送一次 `/room/heartbeat`；占位约 6 秒到期，每次续期成功都会重新计时。按事件流顺序完成资格检查与建组，待正式切换并取得发送许可后再开始通信 |

无论是首次注册还是备份恢复，客户端都必须核对回执中的申请号、申请类型、账号及完整指纹，注册流程还须额外核对提交的昵称。注册获批后，必须回到原申请设备调用 `/activate`，并以 `backup_confirmed=true` 明确声明**本机已完成备份核验**方可激活。一旦回读或校验失败，应立即中止流程。[注册与核对步骤](/guide/first-call#backup) · [Windows 客户端实现](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/identity.go)

**申请号由客户端在本地生成**　首次提交前，请先持久化保存这串 64 位小写十六进制申请号以及完整申请材料。网络中断导致结果不明时，应先凭原申请号查询服务端状态，只有在确认申请确实未送达后，才可原样重发。[申请校验](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/registration.go)

### 重连怎样避免挤掉另一台设备？ {#reconnect}

同一个账号在任意时刻只允许存在一份活动登录。激活挑战与登录挑战的有效期均为 60 秒，在同一条隧道上发起新的认证操作会立即作废尚未完成的前一份挑战，因此认证步骤必须串行完成；每次登录也都需要重新获取挑战并提交设备证明，而下表中的条件字段专门用于控制服务端是否允许替换既有会话。

| 请求条件 | 适用场景与服务端判定 |
| --- | --- |
| 两项都省略 | 用户本人主动发起登录。成功后会直接替换旧会话，并终止原设备上正在进行的通话 |
| `previous` | 同一台设备执行自动重连。传入上次登录获得的 32 字节 `continuity` 连续性标记，服务端核对设备与标记一致后放行，并沿用原标记 |
| `only_if_idle=true` | 本机重新核验用户身份后尝试空闲登录。仅当该账号当前既无活动登录、也无保留的连续性标记时才会成功 |

普通网络断线通常会保留连续性标记，而正常退出登录或服务端重启则会将其清除。当携带 `previous` 的自动重连收到 409 `LOGIN_EXPIRED` 时，客户端应当提示用户主动登录，或在本机重新解锁后另取挑战尝试空闲登录；因此**自动恢复逻辑**绝不能擅自去掉条件字段后重试。同样，普通 403 也不应被误判为登录过期。[登录条件](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/login.go#L63)

### 配对、核验与头像 {#identity}

**本人配对存在两个重叠的计时窗口**　中继通道只允许传递一次领取码，收发双方必须在发起配对交换后的 5 分钟内完成交付；而凭码领取的 5 分钟倒计时从旧设备登记配对时起算，两段窗口互有重叠。只要交付材料尚未失效，新设备就可以凭原领取码多次重试领取；一旦新设备完成首次成功登录，或遇到设备撤销、账号封禁、服务重启，对应的交付材料都会立即清除。[配对中断怎么处理](/guide/devices#interrupted)

**好友核验**的限时为房内邀请发出后 10 分钟。请求中的 `room_context` 包含 `room, session, from_entry, to_entry, from_hash, to_hash`，接受方必须保留邀请发起时的方向，离开房间后即无法继续使用原邀请。[设备关系与短码](/reference/identity-and-pki)

**头像**必须在客户端提前完成裁切与缩放。服务端只接收 240 × 240 像素的 PNG 图像，图片本身不得超过 240 KiB，完整请求体上限为 256 KiB。文件选择器能够选中的原图并不代表可以直接上传。[服务端检查](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/avatar.go#L50)

## 读事件流和媒体信令 {#streams}

事件流采用 [CBOR 序列](https://www.rfc-editor.org/rfc/rfc8742.html#section-2) 编码（响应类型为 `application/cbor-seq`），将多个完整的 CBOR 对象首尾顺次拼接。底层单次网络读取既可能只拿到半个对象，也可能一次包含多个对象，因此客户端必须维护读缓冲，把尚未拼齐的尾字节留到下一次读取后再继续解码。

| 路径 | 客户端消费规则 |
| --- | --- |
| `/status/targets` | 有限长度流。客户端应在 12 秒内完整收齐同一份快照，确认其中有且仅有一项 `kind="end"` 且以正常 EOF 结束。每个账号片最多含 32 台设备，最多 2304 个账号片外加终项；单项不超过 4096 字节，总计不超过 8 MiB |
| `/events` | 每次收到完整的大厅快照（含邀请列表）时，直接整份替换本地大厅状态，切勿把快照当作增量补丁处理 |
| `/room/events` | 每个入房号独占一条事件流，严格按接收顺序驱动建组、轮次切换与聊天。一旦已建立的流意外断开，[服务端会立即释放这次入房](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go)；客户端须马上停止通信、刷新大厅并重新预留，不能沿用旧的 `entry_id` 或尝试补拉聊天记录 |
| `/files/events` | 收到修订号通知后再去拉取目录或文件详情；通知到达的次数并不代表已传输的字节进度 |

**目录只是待核验的清单**　它最多可容纳 2048 个账号与 8192 台设备，且已撤销设备和已封禁账号同样会出现在列表中。客户端在收齐快照后，应先核对序号、偏移量、终项计数以及本机自身条目，再对清单中的每一台设备（包括自己）逐一调用 `/status`，用各自独立的新挑战验证签名授权及有效期。仅仅因为某台设备出现在目录里，绝不足以放行通信。[目录内容](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go#L105) · [客户端核对](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/authority.go#L495)

**媒体信令采用独立的长度分帧格式**　正式入房后，客户端通过 `Chirp-Room` 和 `Chirp-Entry` 请求头指明房间与入房号，`/room/signal` 的请求与成功响应均使用 `application/vnd.chirp.signal`。每一帧由 4 字节大端无符号长度前缀开场，紧随其后的是不超过 256 KiB 的消息正文。

客户端必须先发出第一帧，再等待服务端返回响应头，服务端对首帧的等待时限为 5 秒。首帧可以是零长度帧，表示等收到 JOIN 之后再开始媒体协商；也可以直接发送预先生成的 Protobuf `SessionDescription`，要求类型为 `offer`、SDP 非空，且不含轨道映射或未知字段。Go 网关据此构造协议版本 16 的 LiveKit 加入请求，并关闭自动订阅。

随后的上行帧必须是非空的 `SignalRequest`，下行帧则为 `SignalResponse`。任何空上行帧或不在[允许列表](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go#L222)中的消息类型都会导致信令流被立即中止。如果网关无法连通底层媒体服务，可能在流建立前直接返回 502。

可选请求头 `Chirp-Media-SDK` 只接受单个小写值：`swift`、`android` 与 `windows` 分别映射为 LiveKit 的 `SWIFT`、`ANDROID` 与 `GO`，省略时视为 `UNKNOWN`；空值、多值或其他取值均会被拒绝。该字段仅作为提示，帮助媒体服务优先协商[混合密钥交换](/reference/architecture#media-dtls-pq)，本身既不授予权限，也不保证最终协商结果。

[目录边界](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [事件写入](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/stream.go) · [信令](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) · [房间换轮](/reference/e2ee-v6#rotation)

## 管理写入为什么返回 428？ {#intent}

管理写操作引入了类似「两阶段提交」的意图确认机制，以批准一份注册申请为例：客户端界面把两次往返封装成了[一次人工确认操作](/hosting/admin-console#confirm)，但在协议层实现客户端时，必须妥善保留第一次发送时的**原始请求字节**内容。

1. 以管理员身份登录后，先将 `request` 和 `fingerprint` 发送到 `/admin/approve`，此时不附带 `Chirp-Intent` 请求头。
2. 服务端会返回 HTTP 428。客户端须核对响应中的 `operation` 与原路径一致、`digest` 等于原请求正文的 SHA-384 字节串、且 `challenge` 为 64 位小写十六进制字符串，再把待审批申请与完整指纹清晰呈现给管理员。
3. 管理员确认无误后，客户端须在挑战签发后的 60 秒内，使用同一登录会话、同一路径以及完全相同的原始正文字节重发请求，并附上 `Chirp-Intent: <challenge>`。如果管理员取消操作，停留在第二步即可。

每条隧道在同一时刻只会保留一个待确认挑战：发起新挑战会直接覆盖旧挑战，而任何一次确认尝试都会立即消费当前挑战。若遇到超时或响应不明，应先刷新申请列表核实状态，确认仍有必要时再重新触发两步确认。[管理处理函数](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/adminhttp/admin.go#L34)

## 按返回码决定下一步 {#errors}

处理异常时，应先同时检查 HTTP 状态码与响应媒体类型。内层接口的错误体通常是一个 CBOR 文本值，而 428 与 `ROUND_REPLACED` 会返回 CBOR 映射；流式接口在建流前可能只返回状态码或纯文本，建流后则可能直接断开流；公网分块接口则可能返回 JSON 错误体或反向代理网关响应。

| HTTP | 错误语义与推荐动作 |
| --- | --- |
| 400 | `INVALID` 提示检查确定性 CBOR 编码、字段长度、组合关系及语音协议；`RESERVED_NICKNAME` 需更换昵称。请求体超限时也可能只返回空正文 |
| 403、404 | `DENIED` 应依次排查授权状态、口令及入房资格，切勿直接断定账号已被封禁；`NOT_FOUND` 则需核对路径、目标对象与版本 |
| 409 | `PROFILE_REQUIRED` 说明首包协议声明尚未完成；`PROFILE_MISMATCH` 应立即停止业务并核对客户端与服务端版本 |
| 409 | `LOGIN_EXPIRED` 转入[重连流程](#reconnect)；`LAST_ADMIN` 表示必须保留至少一位可用管理员；`SAS_PEER_BUSY` 需先刷新邀请状态 |
| 409 | `ROOM_FULL` 等待空位释放；`CONFLICT` 重读当前阶段与修订号；续许可时遇到 `ROUND_REPLACED` 须按下方专项规则处理 |
| 413 | `ATTACHMENT_QUOTA` 提示检查附件空间与记录上限；`DIRECTORY_LIMIT` 须联系管理员处理，绝不能靠丢弃部分设备来绕过目录上限 |
| 415、428 | 415 核对请求 `Content-Type`；428 按[管理确认](#intent)流程执行两步提交 |
| 429 | `BUSY` 通常意味着触发限流或队列已满，应主动降频并重新核对各步骤剩余时限 |
| 503 | `BUSY` 可能是口令派生或头像处理正忙，稍后退避重试即可；`MAINTENANCE` 则需查看站点维护窗口 |
| 500 | `INTERNAL` 需核查站点健康状态，并留存脱敏后的时间戳、版本号与复现步骤以供排查 |

**续许可遇到 `ROUND_REPLACED` 时的严格校验**　如果本地已经完成换轮，直接丢弃这份迟到的旧回复即可。若回复仍对应当前续租请求，客户端必须先确认本机已对候选轮次发送过 `accept`，且成员资格与名单依然有效；随后逐项比对 `session, entry_id, round` 是否匹配当前场次、本人入房号与活动轮，同时确认 `replacement` 与 48 字节的 `hash` 与本地候选及确认摘要完全吻合。任意一项不符都必须视为无效回复。

仅当上述条件全部满足时，客户端才应立刻停止在旧轮次上发送，转而等待房间事件流上按序下发的切换决定；核对决定后先以无许可状态激活新轮次，再重新申请发送许可。其他任何 409 响应都不得触发这条路径。[Windows 处理](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/permit.go#L405) · [Apple 处理](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/GroupSession.swift#L1003)

**限流按请求分组采用令牌桶控制**　每条隧道中，预检、预留与房间快照共享每秒补充 32 次、最大突发 48 次的额度。按「每秒补充 / 最大积攒」格式计，回报接口为 8/16，心跳为 4/8，登录后的 `/sas/open` 为 2/10；`/account/delete/challenge` 最多积攒 3 次，每 5 秒补充 1 次。房间流上的建组、许可与聊天另行共享 32/48 的独立额度，当余额低于 3 次时，剩余令牌会优先保留给许可与聊天。

[错误映射](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go#L487) · [客户端错误码查询](/reference/error-codes) · [诊断日志](/reference/chirplog)

## 身份签名对象 {#cose}

Chirp 的身份与授权证明统一封装为带标签 18 的 [COSE_Sign1](https://www.rfc-editor.org/rfc/rfc9052.html#section-4.2) 结构：受保护头为 `{1: -50}` 的确定性 CBOR 编码，未保护头固定为 `{}`，外部附加认证数据为空字节串。所有载荷均以四元组 `[6, kind, sid, origin, …]` 开头，下表按顺序列出了各类对象的后续字段。所有时间戳均采用 Unix 秒，`H` 表示对原始字节求 SHA-384 摘要。

| 类型与签发者 | 载荷后续元素（按顺序） |
| --- | --- |
| `delegation`（站点根） | 代次、生效时间、到期时间、在线签名公钥 |
| `manifest`（在线密钥） | 代次、`H(完整委托)` |
| `device`（账号根或上级设备） | 账号 ID、设备 ID、父摘要、签发公钥、登录公钥、互认公钥 |
| `revoke`（本人另一台设备） | 账号 ID、签发设备证书摘要、目标设备 ID、目标证书摘要 |
| `device-status`（在线密钥） | 代次、挑战、签发时间、刷新时间、到期时间、账号版本、账号 ID、账号根、设备 ID、证书链、封禁标志、撤销标志、证据 |

首张设备证书的父摘要取自账号根公钥的 SHA-384 摘要，后续派生的设备证书则取完整上级证书的 SHA-384 摘要。[身份格式](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go) · [授权和信任](/reference/identity-and-pki)

## 共享 Rust 核心的 C 接口 {#abi}

多端客户端通过 C-FFI 共享同一套 Rust 核心。每个站点会话都应持有独立的 `ChirpMLSContext`，具体操作号、参数顺序与内存所有权约定均以[同版本头文件](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h)为准。常量 `CHIRP_FRAME_ABI = 2` 专门约束本机 FFI 调用约定，与网络层的应用协议声明彼此独立。

- `chirp_mls_call` 仅在调用期间借用输入缓冲区：返回 0 表示成功，−1 表示请求被拒绝，−2 表示语音内部失败或发生 panic，宿主此时必须立即停用并清理本次入房。所有非空输出缓冲区都须原样交还 `chirp_mls_buffer_free` 释放且仅释放一次，并确保全部调用返回后再销毁上下文。
- 操作号按功能域清晰划分：1–12 负责身份与备份，20–28 负责隧道、登录与状态校验，30–38 负责短码与设备配对；40–46 处理房间与握手，50–54 与 60 处理建组与确认，57–59 处理聊天消息，63–69 处理轮次、许可、授权、切换与暂停。
- 操作 70–73 分别用于设置本机核验位图、准备报告、在接受前执行复核以及读取当前视图；74–76 则面向同名单轮换场景，依次完成生成挑战、准备补充报告与执行切换。需要注意，读取核验视图本身并不会授予任何发送权限。

**实时语音帧另走低开销的 `chirp_voice_*` 通道**　发送方向接受 1 至 4096 字节明文输入，加密输出比输入多 30 字节；Apple、Android 与 Windows 官方客户端在实际发送时均将输入上限控制在 1070 字节以内（[怎样查超长帧](/reference/chirplog#voice)）。接收方向接受 31 至 4126 字节密文输入，解密输出减少 30 字节。调用时发送端传入真实的采集轮号，接收端传 `NULL`，且输入与输出缓冲区严禁内存重叠。

| `chirp_voice_frame` | 宿主应采取的动作 |
| --- | --- |
| `0 OK` | 核对实际写入长度，在交付媒体栈前再次校验平台绑定与本地回执；本地回执严禁发往网络 |
| `1 STALE` | 属于重复帧、过期帧或滑窗外帧，直接静默丢弃 |
| `2 DENIED` | 丢弃该帧，并回查平台绑定、发送开关、采集轮号与发送许可状态 |
| `3 AUTH` | 认证失败或来源轮次无法唯一确定，直接丢弃 |
| `4 BUFFER` | 检查输入长度与输出容量，切勿重复使用已经分配出去的帧号 |
| `5 TX_EXHAUSTED` | 当前轮次已耗尽全部 65,536 个帧号，等待正常换轮即可 |
| `6 INTERNAL` | 核心已主动关闭语音会话，立即停用收发双向并执行清理 |
| `7 BUSY` | 核心正忙或达到处理预算上限，直接丢弃当前帧，以免阻塞其他音轨 |

**务必区分两个回执校验接口的成功返回值与失败清零语义**　发送前应检查 `chirp_voice_valid(...) == 1`，而接收端则须检查 `chirp_voice_valid_source(...) == CHIRP_FRAME_OK`（其数值为 0），同时确认返回的来源轮次有效且 `remaining_ms > 0`。来源轮次既可能是当前活动轮，也可能是处于宽限期内的上一轮；上一轮回执在签发时即冻结当时的活动轮截止（新轮未领许可时取硬截止），且此后每次成功缩短许可的操作 65 也会同步收紧已签发收发回执的上限（每个绑定最多保留最近 32 次缩短历史，超出容量时更早的旧回执提前拒绝），后续续租绝不能恢复已缩短的时间，复查时仍同时受回执、历史缩短上限、当前授权、活动轮与实际来源期限中最早者约束。同样，操作 65 若在最后一次提交采样时因新许可或旧轮到期而被拒，音频进度、显示与核验报告都不会提交生效，仅消费已认领的票据并清理过期状态。该查询只读不写，既不会续期也不会消费回执；`chirp_voice_frame` 失败时会将可写的 `written` 归零、清空回执并保持输出缓冲区原值，`chirp_voice_valid_source` 失败则会清零所有可写的来源轮次与 `remaining_ms` 输出，宿主绝不可交付残留数据。

在多线程生命周期管理上，请跨线程持有强引用，切换音轨前先解除绑定，离开房间时则先撤销上下文再排空全部在途回调。

[语音调用边界](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/ffi.rs) · [逐帧语音](/reference/e2ee-v6#per-frame-voice) · [回执与交付形式化验证](/reference/formal-verification#phase-4) · [构建和联调](/development/testing)
