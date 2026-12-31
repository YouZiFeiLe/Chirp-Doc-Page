---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "拆解 Chirp V6 端到端加密附件管线：双层切块（256 KiB 加密记录与 1 MiB 密文块）、控制面与数据面解耦、单次票据续传与语音优先降速机制。"
---

<script setup>
import AttachmentChunks from '../.vitepress/theme/components/AttachmentChunks.vue'
</script>
# 附件怎样送到每台设备

小满在聊天窗里已经看见了你发出的照片缩略图，点开原图却还要稍候几秒。把百兆原图塞进聊天通道就像让重型货车堵死双车道；Chirp 让「**文件名、缩略图和随机密钥**」坐加密群聊的小轿车先行到达，原件则切成 256 KiB 加密记录、装进 1 MiB 密文块走独立 HTTPS 货运车道，且一旦语音网络抖动，文件自动靠边降速让行——所以大图尚在半路时，你紧跟着敲出的「看左下角那只猫」依然能秒速送达。

如果只想查客户端操作入口，请直接看[发文件](/guide/chat#send)、[另存原件](/guide/chat#save)与[传输卡住了怎么办](/guide/chat#transfer)。需要长期留存的原件，请务必在离房或清空缓存前另存。

## 谁在收件名单上？ {#audience}

服务端为附件预留存储空间时，直接快照那一瞬间**已正式入房的设备名单**作为收件范围。尚未与你完成短码核验的正式成员同样在列，仍在候场排队的成员则严格排除在外。因此，挑选敏感文件前务必先扫一眼当前房间名单。

<AttachmentLifecycleDiagram />

每次正式入房都会分配全新的入房号 `entry_id`。即便同一人拿着同一台手机，退房再进也会领到新编号。服务端按原账号、原登录与原入房号三位一体校验投递资格——只有短暂断线且保住了原入房号，才具备续传该份密文的资格。

| 名单何时变化 | 文件会怎样 |
| --- | --- |
| 还在挑文件 | 有人候场不影响原名单。如果正式名单变了，请先确认现在有谁，再按提示重新选 |
| 已经预留，还没把描述发进聊天 | Apple 客户端会再核对名单。有变化就尝试取消，避免把钥匙交给另一批人 |
| 描述发出，结果不明 | 可能已有设备拿到钥匙。Apple 会尝试取消上传，不会换个轮次再发一次钥匙 |
| 描述已确认发出 | 即使随后有人加入，或房间例行[换钥](/reference/e2ee-v6#rotation)，原收件人仍可在资格和期限内续传同一份密文 |

服务端随时可以切断密文下载，但**已经通过聊天送出的文件密钥永远无法撤回**。只要某位收件人同时拿到了描述密钥与密文，哪怕后续离房、换钥或服务端密文过期，对方本地副本也不会凭空消失。

[发送前的检查](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RoomAttachmentController.swift) · [预留事务](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/attachments.go) · [有人中途加入的测试](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_content_test.go)

## 从选中文件到收到回执 {#path}

1. **端侧离线封装。** 发送端为本次投递生成全新的 `file_id` 与 32 字节随机文件密钥，在本机逐条加密生成密文并计算整份密文的 SHA-384 摘要。
2. **隧道内预留配额。** 经后量子隧道调用 `/files/reserve`，服务端校验当前轮次与正式名单，下发 `transfer_id`、15 分钟硬截止时间以及第 0 块的首张上传票据。
3. **群聊交付钥匙与缩略图。** 发送端将完整文件描述封装进类型 `1` 的加密聊天消息发出。各接收端校验房间上下文、发送者、名单摘要与可选缩略图，并在本机为整份密文预占缓存配额。
4. **外层 HTTPS 分块上传与发布。** 发送端按序号以 `PUT` 依次推送完整密文块，全部落盘后调用 `/files/complete` 封箱，由服务端向收件人推送目录变更事件。
5. **领票下载与签收回执。** 接收端拉取目录、申领单次下载票据并经 `GET` 取回密文块。Apple 端仅在全量校验并安全落盘后才尝试上报 `/files/received`——因此回执丢失并不妨碍本机已能打开原件。

### 断了一次，要从头传吗？ {#resume}

访问外层 HTTPS 路径 `/v6/transfers/{transfer_id}/chunks/{index}` 时，每一次读写都必须出示严格匹配的单次票据。**申领票据传设备生成的 `file_id`，拼接上传/下载地址则用服务端返回的 `transfer_id`。** 除预留回包自带的首张票据外，其余均经 `/files/ticket` 申领；请求方法、块索引或字节区间但凡变动其一，就必须换新票，匹配即销毁。

需要留意一条防并发覆盖规则：对于同一次传输、同一次入房、相同方法与同一块号，[新领的票据会立刻作废前一张旧票](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/transfers.go)，哪怕请求的字节区间互不重叠。因此对同一块分段拉取时，必须消费完一张再申请下一张。

Apple 客户端会根据中断落点精准决定续传起点：

- **描述尚未发布**时，重新核对名单、沿用原 `file_id` 再次预留并查状态；若描述已发出但回执不明，则严格按上方的[名单变化规则](#audience)止损。
- **描述已确认发布**后，恢复上传或下载前先查 `/files/state` 对齐服务端进度；若只是单纯重试刚才失败的单个块请求，直接申领新票即可。

真正动用网络带宽前，终端还会核验本地残留数据的完整性：

- **上传续传**先校验本地密文与服务端已提交块摘要完全吻合，再从第一块未提交处无缝接力，重传始终发送比特级一致的密文；重新在系统里选一次文件则会另起全新任务。
- **Apple 下载续传**先复核已完整的块；未下完的半块可保留至上一个 64 KiB 对齐边界，凑齐后仍须逐项通过块 SHA-384、整份密文 SHA-384 与每条记录的 GCM 标签认证。这些局部片段严格绑定本次入房号。

**单靠文件目录补不回丢失的聊天描述。** 一旦缺少文件密钥，唯一办法是请发送者核对当前名单后重新发送。

若预留响应在半路丢失，[Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/file_storage.go#L138) 会先查状态，确认 404 后沿用原 `file_id` 重试；[Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/RoomAttachments.kt#L436) 同样先查状态，确认 404 后则提示重新选文件。

[控制接口和领票](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/transfers.go) · [服务端读写](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/attachments.go) · [Apple 续传](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentTransport.swift)

## 为什么 1 MiB 要传两块？ {#chunks}

Chirp 采用**加密记录与网络传输块解耦的双层切块设计**：加密层每次最多封印 **256 KiB 明文**并附加 16 字节 GCM 认证标签，网络层则每块装载 **1 MiB 密文**（允许在记录边界之间任意切分）。一份恰好 1 MiB 的原文件会被拆成 4 条加密记录，多出的 `4 × 16 = 64` 字节认证标签恰好溢出第一块，只好单独装进第二块——试着在下方交互器里把文件体积调小 64 字节，立刻就能看到块数回落到 1。

<AttachmentChunks />

| 环节 | 如何核对 |
| --- | --- |
| 加密记录 | 每条独立用 AES-256-GCM 认证。空文件也生成一条记录 |
| 网络块 | 依次拼接记录再切块。每块和整份密文各算 SHA-384 摘要 |
| Apple 的下载请求 | 通常每次最多取 128 KiB，限速时 64 KiB。先核对 HTTP `206`、返回区间和长度 |
| Go 的读写 | 每段最多 64 KiB。上传时分段复查资格，下载时读盘后、写出前再查。已经放行或在途的字节仍可能到达 |

**需要坦白一点：站点能精确反推出原文件大小。** 协议未对密文做随机填充，已知密文总长 `L` 字节时，记录数为 `ceil(L / 262160)`，明文长度即 `L − 16 × 记录数`。站点同时掌握收发范围、时间戳与回执状态；文件名、MIME 类型、缩略图与密钥则全部藏在加密描述里。此外，原图若内嵌 GPS 拍摄位置，拿到原件的收件人同样看得到。

## 上传完成，为什么还会有人被跳过？ {#receipts}

自首次预留起算，**上传与全部收件人的下载共享一个 15 分钟硬窗口**；中途暂停、续传或上传提前完工均不顺延该死线，且分发可能因状态收敛而更早结束。

| 服务端状态 | 含义 |
| --- | --- |
| `reserved`、`uploading`、`paused` | 等待、正在或暂停上传。约 30 秒没有更新可转为暂停，已经在传的块仍可提交 |
| `completed` | 密文已经上传完毕。原收件人仍保有那次入房资格、没有被跳过时可以继续下载。发送者离房或点取消都不能撤回 |
| `delivered` | 没有仍在等待的收件人。可能有人被跳过，站点结束分发 |
| `cancelled`、`expired` | 已取消或到期。上传完成前发送者失去原入房资格，未完成的上传会被取消 |

若某位收件人在预留时压根未建立 `/room/events` 事件流，会被直接记为 `skipped`；原本在线但中途断流，通常享有约 6 秒的重连宽限，超时未归即跳过待收项，失去入房资格则会更早截断。**一旦被标记跳过，后续重连也无法补领这份传输**；若本机没有可用副本，只能请发送方[确认当前名单后重发](/guide/chat#transfer)。任务取消或过期时，未完成的待收项同样归入跳过统计；该汇总视图仅对发送者本次入房可见，分别列出已确认、待收与已跳过人数（不含发送者本人）。

**`received` 只是终端上报的协议回执。** 服务端虽会校验资格、状态与密文摘要，却无从核实对方是否真的解密或点开阅览；反之，回执丢失也不等于对方没拿到文件。想知道小满到底有没有看见左下角那只猫，直接开口问一句最靠谱。

[断流与跳过](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/attachment_state.go) · [状态和清理](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/attachment_state.go)

## 额度、语音优先和清理 {#limits}

| 对象 | 限制 |
| --- | --- |
| 原文件 | 0 到 100 MiB。文件名占 1 至 255 个 UTF-8 字节，禁用 `.`、`..`、路径分隔符、换行等。MIME 类型最多 100 个 UTF-8 字节 |
| 图片 | JPEG、PNG、HEIC、HEIF、WebP、GIF。预览上限 20 MiB、6000 万像素。超过 20 MiB、未超过 100 MiB 的图片可从文件选择器按普通文件发送。Windows 粘贴图片不能这样降级 |
| 加密缩略图 | 文件描述里可以没有这一项。若有，上限 6 KiB。整个聊天包最多 16 KiB |
| Apple 本机缓存 | 每次入房收发合计 512 MiB、1000 项。按整份密文预留，等下载的也占额度 |
| Apple 同时传输 | 同时运行一个发送任务，最多保留 16 条待处理发送记录。同时下载最多两份，其中自动下载最多一份 |
| 站点容量 | 活动密文每房 512 MiB、全站 4 GiB。元数据每房 256 条、全站 4096 条，包含还没清理的终态记录。实际存储空间可能先耗尽 |
| 单个 Go 进程 | 同时处理最多 16 个块传输，内存票据表最多 4096 项 |

**不带缩略图与生成缩略图失败，是截然不同的分支。** 一旦 Apple 或 Android 端将文件判定为应生成预览的图片格式，却解码失败，客户端会主动中止发送。先确认原图未损坏；超过 6000 万像素的超大图可另存低分辨率副本后再传。

**通话永远拥有最高路权。** Apple 客户端常规上行与下行各自限速 8 MiB/s；只要任意一条已订阅、未静音的远端音轨出现链路劣化或抖动达到 40 毫秒，文件上下行立刻双双降挡至 512 KiB/s（重试流量一并计入）；当音轨状态跌至 `lost` 或通话尚未进入 `active` 时，文件传输直接暂停让行。

**缓存面板看似尚有余量，也可能拒收新文件。** 在 Apple 端的「附件缓存」里，除已占用字节外，务必留意「本房间已预留」的体积与份数——排队待下载的密文也会提前占坑，且 Mac 同时打开多个房间时界面可能仅汇总总量。若收到文件描述时配额告罄，客户端会提示错过附件并当场丢弃密钥，语音与文字聊天照常运转。

**两端生命周期彻底解耦，各自清理。** 服务端在分发收敛后立即回收票据与暂存密文（若有读写在途则延迟删除），终态元数据通常保留 5 分钟；服务重启同样终结所有旧传输。Apple 端将密文、局部片段与加密缩略图存于排除系统备份的 `ChirpRoomAttachments` 缓存目录，文件密钥则仅驻留本次入房内存——离房瞬间清除密钥并尝试清理缓存；手动清空缓存会中止本机全部房间的在途传输，已另存到相册或磁盘的文件不受影响。

[带宽策略](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentBandwidth.swift) · [本机缓存](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentCache.swift) · [图片检查](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentImages.swift)

## 实现对照：文件描述和认证数据 {#format}

`C` 表示[确定性 CBOR 编码](https://www.rfc-editor.org/rfc/rfc8949.html#section-4.2)，`++` 连接数组，`||` 连接字节。记录序号 `i` 从 0 开始。

```text
prefix     = [6, sid, session, room_id,
              sender, roster, file_id]
descriptor = C(prefix ++ [name, mime, size,
                          digest, key, thumbnail])
aad(i)     = C(prefix ++ [size, i])
nonce(i)   = 0x00000000 || uint64_be(i)
```

| 字段 | 内容 |
| --- | --- |
| `sid`、`session` | 站点和房间场次，各 32 字节 |
| `room_id`、`sender`、`file_id` | 都是文本。发送方入房号和文件 ID 分别是 64 和 32 个小写十六进制字符 |
| `roster` | 把包括发送者在内的正式成员按原始入房号升序排列。对 `C([[入房号, 账号 ID, 设备 ID], …])` 取 SHA-384，三项均用字节串 |
| `name`、`mime` | 文件名和 MIME 类型文本 |
| `size`、`digest` | 明文总字节数、整份密文的 48 字节摘要。控制接口另传密文长度和十六进制摘要 |
| `key`、`thumbnail` | 文件密钥 32 字节。没有缩略图时为 `null`，有图时依次拼接随机 12 字节 nonce、密文和标签 |

缩略图采用独立的 AES-256-GCM 封装：以 32 字节文件密钥为输入、文件 ID 的 UTF-8 字节为盐、`chirp-v6-attachment-thumbnail` 为 `info`，经 HKDF-SHA384 派生 32 字节子密钥，并将 `aad(i)` 中的记录序号 `i` 替换为文本 `thumbnail`。

记录的 AAD 刻意不包含房间轮号，从而允许原收件人在经历多次 60 秒例行换钥后继续校验同一份密文；文件名、类型与完整摘要则由承载文件描述那一轮的加密群聊保护。所有收到描述的成员持有同一份对称文件密钥，因此单凭文件密文与 GCM 标签无法向房外第三人证明发送者归属，详见[可否认性](/reference/deniability)。

[名单摘要](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RoomIdentity.swift) · [描述和记录](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentCrypto.swift) · [共用测试向量](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/testdata/attachment.cbor)
