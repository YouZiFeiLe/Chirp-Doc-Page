---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:06:39+08:00'
description: "顺着一份文件看收件范围、单次票据、断点续传和回执。输入文件大小，试算加密后会多出几个网络块。"
---

<script setup>
import AttachmentChunks from '../.vitepress/theme/components/AttachmentChunks.vue'
</script>
# 附件怎样送到每台设备

小满看见了你发的照片，点开却还要等。聊天先送到的是**文件名、缩略图和钥匙**。原件加密后另走一条路。这样一张大照片还在上传时，下一句「看左下角那只猫」也能先发出去。

想找按钮？看[发文件](/guide/chat#send)、[另存原件](/guide/chat#save)和[传输卡住了怎么办](/guide/chat#transfer)。要保留原件，请在离房或清缓存前另存。

## 谁在收件名单上？ {#audience}

站点为文件预留空间时，按当时**正式入房的设备**确定收件范围。还没和你核对过短码的正式成员也在范围内。只在候场的人不在。选文件前，先看一眼房间名单。

<AttachmentLifecycleDiagram />

每次正式进入房间都有一个入房号。即便还是同一人、同一台手机，离开再回来，入房号也换了。站点用原来的账号、登录和入房号核对资格。短暂断线且保住原入房，才有机会接着传。

| 名单何时变化 | 文件会怎样 |
| --- | --- |
| 还在挑文件 | 有人候场不影响原名单。如果正式名单变了，请先确认现在有谁，再按提示重新选 |
| 已经预留，还没把描述发进聊天 | Apple 客户端会再核对名单。有变化就尝试取消，避免把钥匙交给另一批人 |
| 描述发出，结果不明 | 可能已有设备拿到钥匙。Apple 会尝试取消上传，不会换个轮次再发一次钥匙 |
| 描述已确认发出 | 即使随后有人加入，或房间例行[换钥](/reference/e2ee-v6#rotation)，原收件人仍可在资格和期限内续传同一份密文 |

站点可以停止继续提供文件。**已经给出去的钥匙收不回来。** 拿到描述的人如果还保存了密文，离房、换钥或服务器到期都不会让这份副本自动消失。

[发送前的检查](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RoomAttachmentController.swift) · [预留事务](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/attachments.go) · [有人中途加入的测试](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_content_test.go)

## 从选中文件到收到回执 {#path}

1. **发送端准备文件。** 为这一次发送生成新的文件 ID 和随机密钥，在本机加密，算出整份密文的摘要。
2. **站点预留空间。** 隧道内的 `/files/reserve` 检查房间当前轮次和名单，返回传输号、截止时间和下一块的上传票据。首次预留给的是第 0 块的票。
3. **聊天送钥匙。** 发送端把文件描述放进类型 `1` 的加密聊天消息。接收端核对房间、发送方、名单和可选缩略图，尝试为整份密文预留本机空间。
4. **上传并发布原件。** 发送端按顺序用 `PUT` 传完整的密文块，再用 `/files/complete` 确认上传完成。站点通知接收端文件目录有变化。
5. **下载和确认。** 接收端查目录，领票后用 `GET` 下载。Apple 客户端验证并缓存成功后才尝试发 `/files/received`。回执没送达，本机也可能已经能打开文件。

### 断了一次，要从头传吗？ {#resume}

每次读写外层 HTTPS 地址 `/v6/transfers/{transfer_id}/chunks/{index}` 都要用一张匹配的单次票据。**领票用文件 ID，组成下载或上传地址时用站点返回的传输号。** 除了预留时已拿到的票，后续用 `/files/ticket` 申请。换请求方法、块号或下载区间都要换票。票据一旦匹配就被消耗。

同一次传输、同一次入房、相同请求方法和块号，领新票时[旧票会失效](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/transfers.go)，即使请求的区间不同。要分段下载同一块，请用完一张再申请下一张。

Apple 客户端会根据中断的位置自动决定从哪一步继续。

- **还没发布描述**，客户端先核对名单，用原文件 ID 预留，再查状态。描述已经发出但结果不明时，按上方的[名单变化说明](#audience)处理。
- **描述已确认发出**，客户端恢复上传或下载时先查 `/files/state` 核对进度。只重试刚才那个块请求时，可以直接领新票。

续传前，客户端还会确认本机留下的内容能不能用。

- **上传**先校验本机密文和已提交的块摘要，从第一块未提交的地方继续。重传用相同密文。把文件再选一次会创建全新的发送任务。
- **Apple 下载**会复核完整块。半块可以留到上一个 64 KiB 边界，凑齐后仍要验证块摘要、整份密文摘要和每条记录的认证标签。只有这次入房能接着用这些片段。

**只剩文件目录**也补不回丢失的聊天描述。缺了钥匙，请发送者核对当前名单后重发。

如果站点预留的回包丢失，[Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/file_storage.go#L138) 会先查状态，确认 404 后可以按原 ID 再试。[Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/RoomAttachments.kt#L436) 只查状态，确认 404 后要重新选择文件。

[控制接口和领票](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/transfers.go) · [服务端读写](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/attachments.go) · [Apple 续传](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentTransport.swift)

## 为什么 1 MiB 要传两块？ {#chunks}

设备每次最多加密 **256 KiB 明文**，每条记录多出 16 字节认证标签。网络每块装 **1 MiB 密文**，可以在记录中间切开。恰好 1 MiB 的原文件有四条记录，多出来的 64 字节只好另装一块。试试把原文件减小 64 字节。

<AttachmentChunks />

| 环节 | 如何核对 |
| --- | --- |
| 加密记录 | 每条独立用 AES-256-GCM 认证。空文件也生成一条记录 |
| 网络块 | 依次拼接记录再切块。每块和整份密文各算 SHA-384 摘要 |
| Apple 的下载请求 | 通常每次最多取 128 KiB，限速时 64 KiB。先核对 HTTP `206`、返回区间和长度 |
| Go 的读写 | 每段最多 64 KiB。上传时分段复查资格，下载时读盘后、写出前再查。已经放行或在途的字节仍可能到达 |

**站点看得到准确大小。** 文件没有填充。密文长 `L` 字节时，记录数为 `ceil(L / 262160)`，原文件长度为 `L − 16 × 记录数`。站点还知道收发范围、时间和回执状态。文件名、类型、缩略图和密钥都在加密描述里。原照片若附有拍摄位置，收到原件的人也能看到这部分信息。

## 上传完成，为什么还会有人被跳过？ {#receipts}

从首次预留算起，**上传和下载共用 15 分钟**。暂停、续传和上传完成都不延长时间。也可能提前结束。

| 服务端状态 | 含义 |
| --- | --- |
| `reserved`、`uploading`、`paused` | 等待、正在或暂停上传。约 30 秒没有更新可转为暂停，已经在传的块仍可提交 |
| `completed` | 密文已经上传完毕。原收件人仍保有那次入房资格、没有被跳过时可以继续下载。发送者离房或点取消都不能撤回 |
| `delivered` | 没有仍在等待的收件人。可能有人被跳过，站点结束分发 |
| `cancelled`、`expired` | 已取消或到期。上传完成前发送者失去原入房资格，未完成的上传会被取消 |

预留时，收件人若从未连上房间事件流 `/room/events`，会直接记为 `skipped`。原来连着、中途断了，通常有约 6 秒恢复。超过宽限仍未恢复会跳过待收项。失去入房资格可能更早结束。**这次收件一旦被跳过，重连也不能补领。** 本机没有可用副本时，请发送方[核对现在的名单后重发](/guide/chat#transfer)。取消或超时后，汇总把剩余待收项也算作跳过。汇总只给发送者本次入房查看，分别统计已确认、待收和已跳过的收件人，发送者本人不计入。

**`received` 是设备回执。** 服务器检查资格、状态和摘要，无法据此确认对方真的下载、解密或读过文件。反过来，没回执也不等于没收到。要确认小满看见了那只猫，最直接的办法还是问一句。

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

**没有缩略图和生成失败是两件事。** Apple 和 Android 把文件识别为需要预览的图片后，如果无法生成预览，就会中止这次发送。先确认原图可以打开。图片超过 6000 万像素时，可以另存一份分辨率较低的副本再试。

**通话优先。** Apple 客户端平时上传、下载各限 8 MiB/s。已订阅、未静音的音轨中，有一条质量差或抖动达到 40 毫秒，上下行就各降到 512 KiB/s。重试也算流量。质量为 `lost` 或通话还没到 `active` 时暂停。

**缓存看着没满，也可能放不下下一份文件。** 在 Apple 的「附件缓存」里，除了实际占用，也看一下「本房间已预留」的大小和份数。待下载的文件也占额度。Mac 同时开了多个房间时，可能只显示总占用。接到描述时如果额度不足，客户端会提示错过附件，丢弃这份密钥。聊天和通话可以继续。

**两端各自清理。** 服务器结束分发后清理票据和暂存密文，有读写在途就稍后再删。终态记录通常再保留 5 分钟。服务重启也会结束旧传输。Apple 把密文、片段和加密缩略图放在排除备份的 `ChirpRoomAttachments` 缓存中，文件密钥只留在本次入房的内存里。离房会清掉本次密钥并尝试删除缓存。手动清空会停止本机所有房间的附件传输，已另存的副本保留。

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

缩略图单独用 AES-256-GCM。以文件密钥为输入，HKDF-SHA384 派生 32 字节子密钥。盐是文件 ID 的 UTF-8 字节，`info` 为 `chirp-v6-attachment-thumbnail`。附加认证数据把 `i` 换成文本 `thumbnail`。

记录的认证数据没有轮号，所以换钥后仍能核验原来的密文。文件名、类型和完整摘要由发送描述那一轮的聊天保护。收到描述的成员都持有同一份文件密钥。仅凭文件和标签无法向第三人证明发送者，详见[可否认性](/reference/deniability)。

[名单摘要](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RoomIdentity.swift) · [描述和记录](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentCrypto.swift) · [共用测试向量](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/testdata/attachment.cbor)
