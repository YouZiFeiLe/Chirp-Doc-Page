---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2027-01-01T02:24:27+08:00'
description: "用一次三人通话看懂房间如何建组、换钥、接收乱序语音和传送文件。内含可操作的密钥树、逐包流量计算和实现公式。"
---

# 房间里的端到端加密

你和两位朋友在聊天。一句话分成许多语音包，晚到一两个包，大家通常还能听懂。换成三条文字，中间少了一条，客户端为什么不直接显示第三条？

语音得赶上播放，文字得保住顺序。Chirp 在同一轮通话里，给它们选了两种不同的密钥用法。

| 房间内的操作 | 设备怎样处理 |
| --- | --- |
| [说一句话](#per-frame-voice) | 每个 Opus 编码包用一把密钥。发言人只上传一份，LiveKit 转给订阅者 |
| [发一条文字](#chat) | 每位发送者有独立的消息链。正文加密一次，另给每位接收者一枚认证码 |
| [发照片或文件](/reference/attachments#path) | 文件密钥单独随机生成，随加密描述传给当时的接收者。原件分块传，缩略图另派生密钥 |
| [核验一位朋友](#reports) | 设备把自己的核验结果分别加密报告给其他成员。短码留在核验双方的设备上 |

[怎样建组](#group) · [什么时候换钥](#rotation) · [动手拆一棵树](#binary-key-tree) · [算流量](#bandwidth)

## 谁能拿到这一轮的密钥？ {#group}

房间可以一直叫「海边小屋」，人却会来来去去。**一轮对应一份确定的设备名单和一次新的建组。** 你在候场时听不到房间里的声音。就算下一轮正在为你准备，也得等设备收到切换决定，确认自己正式加入。

1. **核对名单。** 设备检查[证书和当前授权](/reference/identity-and-pki#directory)、记住的身份与永久拒绝记录。第一次相遇的合法设备也能参加。Go 服务端根据双方的通信资格和入房号确定候选名单。
2. **两两建通道。** 三个人有三对设备。缺少现成通道的每一对，通过 Go 中继三包 `pqKK` 消息，用 ML-KEM-1024、设备互认密钥和临时密钥建立分方向的秘密。同一场通话里，入房号和完整身份都没变的设备对可以复用通道。
3. **商定这次建组。** 各自生成新挑战和临时签名密钥。按入房号排序，第一位创组，其他人各交一份一次性的 KeyPackage。设备两两核对同意标签，确认彼此看到的建组提议一致。
4. **在本机建组。** 创建者用 OpenMLS 添加成员，Go 转发加密的 Welcome。各端核对组编号、套件、树中位置、入房号和临时公钥，再导出本轮材料。Go 负责安排顺序，不是组成员。
5. **等切换决定。** 本机检查通过并[记住新身份](/reference/identity-and-pki#sync)后，各端提交 `ready`。等 Go 开放 `verify_ready`，设备验证收到的就绪标签和逐人报告，再提交 `accept`。Go 收齐确认并复核名单，通过 `/room/events` 发出 `switch`。设备核对后才启用新轮，首次入房还要领媒体许可。

候选设备在第 4 步就可能持有新材料。取消候选会让正常客户端丢弃这次准备的状态，无法收回已经交到其他设备上的副本。

::: details 给实现者 · 建组摘要与方向标签

Chirp 每轮新建一个组。当前共享核心固定使用 `0x0022`（ML-KEM-1024、AES-256-GCM、SHA-384、ML-DSA-87）。BasicCredential 使用入房号。单人组从 epoch 0 开始，多人组一次提交增员，到 epoch 1。界面上的轮次计数另算。

下式中 `C` 表示确定性 CBOR，`H` 是 SHA-384，`M` 取 HMAC-SHA384 的前 32 字节。`||` 表示原字节拼接。`s` 和 `r` 是发送、接收入房号，`pair(s,r)` 是这个方向的两两密钥。

```text
S = ["chirp-room-security-v1", sid, origin, room_id, session]
R = [[entry, account, device_id, cert_hash], ...]
T = [kind, base, roster_revision]
J = H(C(["chirp-voice-tree-v2", sid, origin, room_id,
         session, candidate_id, [[entry, device_id, cert_hash], ...]]))
B = H(C(["round", S, candidate_id, T, R, J]))

intent = H("chirp-room-security-v1/intent" || B
           || creator_entry || C(fingerprints) || C(offers))
confirmation = H("chirp-v6-confirmation" || intent || epoch_authenticator)
consent(s,r) = M(pair(s,r), "round_consent" || intent || s || r)
ready(s,r) = M(pair(s,r), "round_ready" || confirmation || s || r)
```

- `origin` 和 `room_id` 是原样文本。会话、设备编号、入房号和摘要等使用原始字节，线上十六进制候选号先还原成 32 字节。`pqKK` 用原始场次 `session`。
- 只有 `rotate` 在 `T` 中带当前轮号作为 `base`。其余用 `null`。`first`、`add` 的目标名单修订号为快照值加一，`rotate`、`rebuild` 取快照值。增员仍需另外核对实际基准轮。
- `fingerprints` 是按入房号排列的完整证书摘要。`offers` 同序，每项为 `[entry, challenge, leaf_public_key, package_reference]`，创建者引用为空字节串。`intent` 同时是组编号。KeyPackage 上限 32 KiB，Welcome 上限 256 KiB。
:::

[两两握手](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/security.rs) · [OpenMLS 建组](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) · [Go 建组请求](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/round.go) · [Apple 房间会话](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/GroupSession.swift)

## 为什么有时显示「安全等级受限」？ {#reports}

假设你和小满已经互相核验，海盐刚加入。三个人要核验三对关系，目前完成了 1 对。你和海盐核验后，还得等小满和海盐也核验，才能到 3/3。[试着改变核验进度](/guide/rooms-and-friends#pairs)，或[对照各平台提示](/guide/rooms-and-friends#status)。

每个人只报告自己保存的核验结果。每对都要有**双向、仍有效**的肯定报告。任何一方明确报告未核验，这对就没完成。报告没收齐或过期时不能当成已核验。连接中、单人房间、等待报告和报告冲突也各有状态。许可决定现在能不能传声音，核验状态告诉你还有谁需要确认。

| 何时发送 | 每位对端收到的内容 | 大小 |
| --- | --- | ---: |
| 建组 `ready` | 候选名单的核验报告 | 26 B |
| 同名单换轮 `accept` | 绑定接收者新挑战的核验与音频补充报告 | 35 B |
| 申请媒体许可 | 核验报告，从第一次请求就发送 | 42 B |
| 已有许可后续期 | 音频状态、发送进度、本次报告序号和本机已核验的对方音频报告中的最大序号 | 37 B |

这里量的是**加密后的报文**。密钥长度另算。Go 把各人交来的密文按收件人重新排列，跳过本人。首次普通申请还没有许可时，音频项用 `null`。一个人的房间，两种数组都是 `[]`。

[报告格式](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/reports.rs) · [补充报告](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/reports/rotation.rs) · [房间状态判断](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RoomSecurity.swift)

## 60 秒到了，通话会停吗？ {#rotation}

**通常还能继续说。** 原名单没变时，Go 会提前约 12 秒安排建组，尽量让新旧两轮接得上。第 60 秒是开始最后核对的目标时间。全员就绪后，还要交换新挑战、核对报告、收齐确认。网络慢或有人离开，仍可能听到短暂停顿。

<RoomSecurityAndRotationDiagram />

两个时间点尤其容易混淆。例行换轮从**上次切换**算。恢复调度和硬截止从**创建这一轮**算，客户端还从本机开始准备时独立计时。若建组耗时很长，创建后 90 秒的恢复时间可能先到。新人加入可提前换轮，成员离开要按剩余名单重建。

### 新轮的第一份许可 {#permit}

通常每秒续一次，每份最长 3 秒。例行同名单换轮可以把首份许可随切换决定送来，少等一次请求。Go 只有在还剩正的整毫秒时才附带许可。接收端还要检查原轮、名单、身份、连续授权和原许可。共享核心要求新许可在本机还剩 **超过 1,000 个整毫秒**，才能直接接上。

就算这份许可来不及用，切换决定仍可能有效。恢复轮也会交换补充报告，但不附首份许可。这时客户端另领普通许可，拿到前不能发送新语音。

| 切换时 | 旧轮还能做什么 |
| --- | --- |
| 名单不变或只增员 | 本机切换后不再用旧轮发声。原成员之间最多再收紧邻上一轮的 1 秒迟到语音，许可、授权或硬截止更早到就更早停 |
| 减员、撤权、身份替换 | 受影响的旧轮没有这段接收余量 |
| 聊天和文件 | 不接收迟到的旧聊天包。已显示的消息还在。仍有投递资格的原接收者可以继续传未过期的同一份文件密文 |

[调度规则](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/schedule.go) · [切换决定](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go) · [首份许可](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/rotation.go) · [客户端接受首份许可的条件](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/session.rs) · [怎样看轮次](/guide/chat#rotation)

## 每一轮里，语音还在逐帧换钥 {#dual-scale-ratchet}

换轮为整个名单准备新材料。一轮之内，每个发送者又有自己的语音密钥树和文字消息链。三个人的房间里，你的设备维护一棵发送树、两棵接收树。重新订阅同一位成员的音轨不会把计数归零。

::: details 给实现者 · 组材料和两两密钥怎样分工

`Export` 从本轮 OpenMLS 组导出 32 字节。`K` 是 HKDF-SHA384，依次传盐、输入密钥、上下文和所需字节数。

```text
voice(s) = Export("chirp-v6-voice-tree-v1", confirmation || s)
root(s)  = K(confirmation, voice(s), "chirp-voice-init-v1" || s, 32)
chain(s) = Export("chirp-v6-chat-chain", s)

auth   = Export("chirp-v6-chat-auth", confirmation)
audio  = Export("chirp-v6-audio-status-v2", confirmation)
mac(s,r) = K(auth, pair(s,r),
             "chirp-v6-chat-mac" || confirmation || s || r, 32)
status(s,r) = K(audio, pair(s,r),
                "chirp-v6-audio-direction-v2" || confirmation || s || r, 32)
```

全组成员都能派生每个发言方向的语音材料和消息链起点。计算给某个人的聊天认证码或音频状态密钥，还需要对应的两两方向密钥。核验和轮换另用 `chirp-room-security-v1/trust` 与 `chirp-voice-tree-v2/rotate`。语音配置名是 `chirp-voice-tree-v2`，导出标签仍然是 `chirp-v6-voice-tree-v1`。
:::

### 树上为什么只要留几把钥匙？ {#binary-key-tree}

一棵树覆盖帧号 0 到 65,535。每拆一层，左右各管一半。拆 16 层到达一片叶子，得到这一帧用的 32 字节密钥。试着选择不同的帧号，下图放大了最前面的 8 个位置。

<KeyHierarchyAndRotation />

发送端分配序号就消耗对应位置，失败也不重用。分配完帧号 65,535（本轮共 65,536 个帧号）后，这个方向要等换轮才能再发。实现会清理拆过的父节点、用完的叶子和临时路径。这个过程只管本机持有的材料。

::: details 给实现者 · 拆分一个节点

`h` 为当前节点高度，树根为 16。`base` 是该节点覆盖区间的左端点。整数均为无符号大端，64 字节输出一分为二。

```text
info = "chirp-voice-split-v1" || s || U8(16 - h) || U32(base)
left || right = K(confirmation, parent_key, info, 64)
```
:::

[拆树与迟到窗口](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tree.rs) · [密钥容器](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/secret.rs)

## 一帧语音从麦克风到耳机 {#per-frame-voice}

编码器给出 100 字节的 Opus 包。保留首字节 TOC，后面 99 字节用 AES-256-GCM 加密。加上 16 字节认证标签、2 字节帧号和 12 字节随机数，得到 **130 字节**的受保护载荷。TOC 仍受认证。

```text
wire = TOC || ciphertext
       || tag[16] || index[2]
       || nonce[12]
AAD  = "chirp-voice-frame-v1"
       || confirmation || s
       || TOC || index || nonce
```

接收端还要核对音轨对应的入房号、绑定和来源轮。通过认证后，在交给解码器前用 `chirp_voice_valid_source` 再查交付回执。许可已经到期，即使刚才解得开，也不能继续交付。[媒体传输的两层保护](/reference/architecture#media-dtls-pq)

### 第 12 帧比第 11 帧先到 {#late}

1. 上次收到 10。先来的是 12，认证成功后，接收端记下缺口 11，下一位置变成 13。
2. 80 毫秒后，11 也到了。轮次和许可仍有效，就用暂存的密钥验证，成功后清掉它。再来一个 12，直接丢弃。
3. 接收端只为最近 32 个位置里的缺口保留密钥。每个缺口从首次跳过时起计时，满 500 毫秒或滑出窗口就失效。这个窗口不能与换轮的 1 秒相加。

暂停收听时，设备还能从许可响应里的加密音频状态获知对方已经发到了哪一帧，验证后推进接收树。若后续语音和进度都没到，本机还没发现缺口，计时也就没有开始。

[帧格式](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/frame.rs) · [进度更新](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/progress.rs) · [交付回执](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/Sources/ChirpMLS/Voice.swift)

## 文字为什么不能跳过一条？ {#chat}

假设你在同一轮里依次发了「到家了」、一张照片、「明天见」。它们在你的消息链上编号为 0、1、2。朋友的设备验过 1 的文件描述后，才能打开 2。大图还没下载完没关系。其他人接话用的是各自的链。

**如果设备等的是 1，先到的 2 会被拒收。** 它不会先存着 2 等待补齐。接收消息的 Apple 设备在当前轮遇到这种[校验失败](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/GroupSession.swift)，会[结束通话并清空本次聊天](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/CallController.swift)。

如果你是发送者，还在房间里，只是不确定自己那条有没有发出去，先[和朋友确认](/guide/chat#send-status)，避免重复发送。

每条消息从当前链密钥派生下一步和本条密钥。消息头绑定版本、确认摘要、入房号、序号和类型。发送端只加密一次正文，再为每位接收者追加 1 字节的名单位置和 32 字节的认证码。两位朋友就多 66 字节。

收到消息的设备核对事件来源、自己的位置和认证码、下一条序号及正文，全部通过才推进。发送端封包成功就往前走，断网后不能倒回去再用同一把密钥。若恰好最后一条丢了，后面再也没有新消息，单看序号也发现不了。

[消息封装](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) · [文件描述和原件](/reference/attachments#format) · [为什么文字和语音的来源判断不同](/reference/deniability)

## 每小时要多用多少流量？ {#bandwidth}

<AudioPipelineDiagram />

10 毫秒一包且持续发包，才对应每秒 100 包。Apple 只在协商条件允许、对方没指定包时长时才补上这个偏好。要估算自己的用量，请按实际收发包数计算。

另有许可流量。以五人房为例，每个方向都有完整报告时，音频数组占 `1 + 4 × (2 + 37) = 157` 字节，核验数组占 `1 + 4 × (2 + 42) = 177` 字节。假定每秒一问一答，两边都带齐，每台设备每小时光这两个数组就约 2.4 MB。

[Apple 协商逻辑](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/LiveKitSupport/AdmittedSignal.swift) · [许可和报告](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/reports.go) · [保护范围与处置建议](/reference/security)
