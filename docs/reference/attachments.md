---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6 房间附件传输技术规范：双路径分离交付、名单绑定的 CBOR 描述与 AAD 公式、256 KiB 加密记录与 1 MiB 外层分块边界、配额与语音优先带宽策略、单次票据续传与 15 分钟生命周期。
---

# 房间附件传输规范

Chirp V6 的房间文件与图片采用**按预留时在场正式成员名单定向投递**与**双路径隔离架构**：文件解密密钥、文件名、MIME、完整密文摘要与可选缩略图走**房间加密聊天（类型 `1`）**，文件密文本体则按 `1 MiB` 块经**外层 HTTPS 凭单次 HMAC 票据**分块传输。单独拿到聊天卡片或单独拿到外层密文块都无法还原原件。

在 `chirp-room-security-v1` 下，**所有已正式入房的成员（包括尚未人工短码核验的设备）都会出现在预留接收名单中**；如果当前房间处于「安全等级受限」，在发送敏感文件前建议先查看成员列表或完成房内 PQ-SAS 核验。

<AttachmentLifecycleDiagram />

## 含钥描述、缩略图与记录 AAD 精确公式

每个文件独立生成随机 32 字节文件密钥 `key` 与 32 位小写无连字符 UUID `file_id`。设 `C(x)` 为确定性 CBOR 编码，`++` 表示数组拼接，记录序号 `i` 从 `0` 开始：

```text
roster     = SHA-384(C([[entry_id, account_id, device_id], ...]))  // 含发送者，按 entry_id 原始字节升序
prefix     = [6, sid(32B), session(32B), room_id, sender(64-hex), roster(48B), file_id(32-hex)]
descriptor = C(prefix ++ [name, mime, plaintext_size, ciphertext_sha384(48B), key(32B), thumbnail])
aad(i)     = C(prefix ++ [plaintext_size, i])
nonce(i)   = 0x00000000 || uint64_be(i)
```

- **可选加密缩略图**：由同一文件密钥经 `HKDF-SHA384(salt=UTF8(file_id), ikm=key, info="chirp-v6-attachment-thumbnail", len=32)` 派生独立 32B 子密钥，以随机 12B nonce 做 AES-256-GCM 加密，AAD 将记录号替换为文本 `"thumbnail"`（`nonce || ct || tag` 总长 ≤ `6 KiB`，放入类型 `1` 聊天包，总聊天包 ≤ `16 KiB`）。无缩略图时 `thumbnail` 为 `null`。
- **换轮不破坏记录验签**：单条记录的 AAD 绑定站点、场次、房间、发送入房号、原始名单摘要、文件 ID、明文总长与序号，**不含轮号**。因此正在上传或下载的大文件跨过 60 秒无感换轮时无需重新加密，而之后才入房的新成员因不在原 `roster` 与服务端投递范围中而无法获取密钥或下载分块。
- **元数据提示**：文件长度不做填充——服务端可根据密文总长 `L` 推算出记录数 `ceil(L / 262160)` 与明文总长 `L - 16 × 记录数`；原图也可能内嵌 EXIF 拍摄信息，端到端加密保护传输过程但不会自动剥离原文件内部元数据。

## 两层分块：256 KiB 加密记录 vs 1 MiB 外层网络块

| 层级 | 分段单位 | 完整性与安全校验 |
| --- | --- | --- |
| **端到端加密记录** | 每条最多 **`256 KiB`（262,144 B）明文**（空文件也产生 1 条 16B 标签记录） | AES-256-GCM + 16B 标签（单条密文上限 262,160 B） |
| **外层 HTTPS 网络块** | 顺序拼接全部密文记录，每块最多 **`1 MiB`（1,048,576 B）密文** | 每块计算 SHA-384，全文件拼接再计算整份密文 SHA-384 |
| **客户端分段下载** | Apple 正常单次 `Range` 请求 **`128 KiB`**，语音受限时降为 **`64 KiB`** | 校验 HTTP `206` 与区间长度；凑满整块才验块 SHA-384，全文件收齐后逐条验 GCM |
| **服务端流式复核** | Go 读写每 **`64 KiB`** 复查一次原准入、接收资格与在线条件 | 及时中止已离房、删号或被撤权设备的后续传输 |

### 典型尺寸换算样例

| 原文件大小 | 256 KiB 加密记录数 | GCM 标签增量 | 密文总字节数 | 1 MiB 外层网络块数 |
| --- | ---: | ---: | ---: | ---: |
| `0 B`（空文件） | `1` | `16 B` | `16 B` | `1` 块（16 B） |
| `1 MiB`（1,048,576 B） | `4` | `64 B` | `1,048,640 B` | **`2` 块**（第 0 块 1 MiB，第 1 块 64 B） |
| `100 MiB`（上限） | `400` | `6,400 B` | `104,864,000 B` | **`101` 块** |

> 一块网络数据可能恰好截断在一条加密记录中间：服务端和断点续传按网络块管理，客户端解密按加密记录认证。

## 配额上限与「语音优先」带宽策略

| 维度 | V6 代码锁定限额 |
| --- | --- |
| **单文件明文** | `0～100 MiB`；文件名 `1～255` UTF-8 字节（禁 `.`、`..`、路径分隔符与换行）；MIME ≤ `100` UTF-8 字节 |
| **图片预览解码** | JPEG / PNG / HEIC / HEIF / WebP / GIF，≤ `20 MiB` 且 ≤ `6000 万` 像素（超 20 MiB 按普通文件传至 100 MiB；预览仅解第一帧） |
| **客户端本地缓存** | 单次入房收发合计按完整密文预留 ≤ **`512 MiB` / `1000` 项**；缓存不足时提示错过附件并丢弃密钥，**不破坏聊天序号与通话** |
| **客户端并发** | 同一时刻最多 `1` 个上传运行（待处理上传队列上限 `16`）；最多 `2` 个并行下载（自动下载最多占 `1` 槽） |
| **发送交互** | **macOS、iOS/iPadOS、Windows 与 Android 全部四端已统一**：在系统文件或相册选择器中选定即立即开始加密上传（不再额外弹出旧版接收人预览确认单）；若选文件期间房间正式名单发生变化，会中止本次发送并提示重新选择 |
| **服务端容量与并发** | 活动密文每房 ≤ **`512 MiB`**、全站 ≤ **`4 GiB`**；元数据每房 ≤ `256` 条、全站 ≤ `4096` 条；单 Go 进程最多 `16` 路并发块传输、内存票据表上限 `4096` |
| **语音优先限速（Apple）** | 正常上下行各 `8 MiB/s`；任一已订阅未静音音轨质量差或抖动 `≥ 40 ms` 时各降至 **`512 KiB/s`**；质量为 `lost` 或通话未达 `active` 时自动暂停文件传输 |

## 单次票据、断点续传、15 分钟 TTL 与清理

- **单次 HMAC Bearer 票据**：每次向 `/v6/transfers/{transfer_id}/chunks/{index}` 发 `PUT` 或 `GET` 都必须先经内层 `/files/ticket` 申领一次性票据；匹配使用后立即失效，断线重试须先经 `/files/state` 核对进度再领新票。
- **固定 15 分钟倒计时**：自 `/files/reserve` 首次预留成功起固定计时 **15 分钟**，暂停、续传或上传完成均不延期。
- **状态机与跳过判定**：
  - 服务端状态依次经历 `reserved` → `uploading` / `paused`（约 30 秒无更新转暂停）→ `completed`（上传完毕后即使发送者离房或点取消也不可撤回）→ `delivered`（无 `pending` 接收者）或终态 `cancelled` / `expired`。
  - 接收者预留时无活跃 `/room/events` 且超出约 6 秒断流宽限时自动标为 `skipped`；`/files/received` 是接收端验证缓存后的自报回执，不要求出示文件密钥，不能单独构成已阅读证明。
- **服务端与本机独立清理**：
  - Go 在传输终结且无在途读写后删除票据与密文块，终态元数据通常保留 5 分钟后回收；成员自助删号时触发器也会同步清理其上传的附件及接收行；服务重启立即终结所有旧传输。
  - Apple 将密文、片段与加密缩略图存于排除系统备份的 `ChirpRoomAttachments` 缓存目录，文件密钥仅存本次入房内存；离开房间或点「清空全部附件缓存」即清密钥并删缓存，需要长期保留的文件请务必在离房前另存导出。

---

**参考源码**：[`internal/store/attachments.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/attachments.go) · [`internal/httpapi/attachments.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/attachments.go) · [`internal/httpapi/transfers.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/transfers.go) · [`Client/apple/Shared/AttachmentCrypto.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentCrypto.swift) · [`Client/apple/Shared/AttachmentBandwidth.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentBandwidth.swift)
