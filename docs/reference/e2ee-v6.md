---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2027-01-02T05:05:00+08:00'
description: "深入 Chirp V6 房间端到端加密核心：OpenMLS 0x0022 全后量子建组、双时钟 60 秒无缝换钥、16 层二叉语音密钥树、逐帧加密与严格顺序消息链。"
---

# 房间里的端到端加密

在实时通话房间里，语音包在 UDP 链路中迟到或乱序一两帧，人类耳朵几乎毫无察觉；但文字聊天如果丢了中间那一条，客户端却绝不会默默跳过去直接渲染第三条。

背后的工程逻辑很直接：**语音追的是毫秒级播放死线，聊天守的是严格有序的上下文完整性。** 因此，Chirp V6 在同一轮全后量子房间组内，刻意为语音与文字配备了两种截然不同的前向保密演进机制。

| 房间内的操作 | 设备怎样处理 |
| --- | --- |
| [说一句话](#per-frame-voice) | 每个 Opus 编码帧从 16 层二叉树派生独立密钥；发言人只上传一份密文，LiveKit 扇出给订阅者 |
| [发一条文字](#chat) | 每位发送者维护独立的严格顺序消息链；正文单次加密，另为每位接收者附加专属认证码 |
| [发照片或文件](/reference/attachments#path) | 随机文件密钥随加密描述发往当前名单；原件分块另走 HTTPS，缩略图由独立子密钥加密 |
| [核验一位朋友](#reports) | 各设备将本机核验结果分别加密报告给同房对端；短码本身始终不离开核验双方设备 |

[怎样建组](#group) · [什么时候换钥](#rotation) · [动手拆一棵树](#binary-key-tree) · [算流量](#bandwidth)

## 谁能拿到这一轮的密钥？ {#group}

房间名字可以常年叫「海边小屋」，里面的人却在不断流动。在协议眼里，**每一轮（round）都严格绑定一份不可篡改的设备名单与一个全新的 OpenMLS 组。** 候场设备听不到房内任何声音；即便下一轮已在后台为你搭建，也要等到服务端下发 `switch` 切换决定并经本机核验无误，新轮材料才真正启用。

1. **核对名单与通信资格。** 各终端检查[设备证书与当前签名授权](/reference/identity-and-pki#directory)、本机已记住的身份及永久拒绝记录。首次相遇但授权合法的设备同样具备参组资格；Go 服务端依据双方通信资格与入房号汇编候选名单。
2. **建立两两后量子定向通道。** 三台设备构成三对连接。凡缺少可复用通道的设备对，经 Go 中继交换三包 `pqKK` 消息，结合 ML-KEM-1024、设备互认密钥与临时密钥协商出分方向的共享秘密。同一场通话中，只要双方入房号与完整身份保持不变，即可跨轮复用该通道。
3. **共识本轮建组意图。** 各设备生成新鲜挑战与临时签名密钥。按入房号排序，首位设备负责创组，其余设备各自提交一次性 KeyPackage；随后两两校验同意标签（consent tag），确保所有人看到的建组提议完全一致，杜绝服务端分叉视图。
4. **在本机落成 OpenMLS 组。** 创建者通过 OpenMLS 一次性提交增员，Go 仅负责转发加密的 Welcome。各端核对组编号、密码套件、棘轮树位置、入房号与临时公钥后，导出本轮会话材料。Go 只编排时序，始终处于加密组之外。
5. **收齐核验并等待切换。** 本机校验通过并[记录新身份](/reference/identity-and-pki#sync)后，各端提交 `ready`。待 Go 开放 `verify_ready`，设备验证所有收到的就绪标签与逐人报告，再提交 `accept`。Go 收齐确认并复核名单无误后，经 `/room/events` 广播 `switch`；终端核对无误后激活新轮，首次入房还需额外领取媒体许可。

需要明确一点：候选设备在第 4 步就已持有本轮导出的材料。若此时取消候选，正常客户端会丢弃尚未激活的准备状态，但协议无法从外部收回已经落到对端内存里的副本。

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

设想房内已有两位彼此完成核验的成员，此时第三位成员刚加入。三台设备构成 3 对验证关系，当前进度仅为 1/3；即便你随后与新成员完成了短码核对，在另一位老成员也与新成员互相确认之前，房间依然停留在 2/3，无法点亮全部核验状态。[动手推演核验进度](/guide/rooms-and-friends#pairs)，或[对照各平台状态标签](/guide/rooms-and-friends#status)。

每台设备只如实上报本机保存的核验记录，且每一对关系都必须凑齐**双向、仍在有效期内**的肯定报告。只要任意一端明确回报未核验、报告缺席或已过期，该对关系就不得判定为已核验；连接中、单人房、等待报告与报告冲突也各有独立状态机。媒体许可决定此刻能否放行音频，核验状态则提示房里还有哪些成员关系尚未核实。

| 何时发送 | 每位对端收到的内容 | 大小 |
| --- | --- | ---: |
| 建组 `ready` | 候选名单的核验报告 | 26 B |
| 同名单换轮 `accept` | 绑定接收者新挑战的核验与音频补充报告 | 35 B |
| 申请媒体许可 | 核验报告，从第一次请求就发送 | 42 B |
| 已有许可后续期 | 音频状态、发送进度、本次报告序号和本机已核验的对方音频报告中的最大序号 | 37 B |

上表计量的是**加密后的单条报文长度**（不含密钥本身）。Go 服务端按目标接收者重排各人提交的密文数组并自动跳过发送者本人；首次普通申请尚无旧许可时，音频槽位填 `null`；单人房内两类数组均为 `[]`。

[报告格式](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/reports.rs) · [补充报告](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/reports/rotation.rs) · [房间状态判断](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RoomSecurity.swift)

## 60 秒到了，通话会停吗？ {#rotation}

**正常情况下，连半个字都不会断。** 等旧密钥彻底断气再临时凑新密钥，网络打个喷嚏就能吞掉半句话；Chirp 提前 12 秒在后台悄悄搭好下一轮 OpenMLS 组，像接力赛里在交接区提前起跑无缝递棒（把首份媒体许可随 `switch` 一起送达）——可一旦有人离房，旧接力棒当场作废、零宽限（0 ms）直接切换。第 60 秒是发起最终核对的目标刻度；全员就绪后仍需完成新鲜挑战、报告校验与全员确认，因此弱网抖动或成员退出时，听觉上仍可能出现短暂静默。

<RoomSecurityAndRotationDiagram />

这套**双时钟调度机制**有两根容易混淆的基准线：例行 60 秒换轮从**上次切换落定**起算；异常恢复调度与硬截止则从**该轮创建时刻**起算，且每台客户端还会从本机启动准备时各自独立计时。若某次建组耗时异常漫长，创建后 90 秒的恢复窗口可能抢在例行换轮前触发。新成员加入会提前触发换轮，成员退出则立即围绕剩余名单重建新组。

### 新轮的第一份许可 {#permit}

常规媒体许可每次最长有效 3 秒，通常每秒续期一次。同名单例行换轮时，服务端可将新轮首份许可直接附在 `switch` 决定里送达，省去一次额外往返。Go 仅在该许可仍余正整数毫秒时才予以附带；接收端除了校验原轮、名单、身份、连续授权与原许可外，共享核心还要求按本机时钟计算，这份新许可剩余寿命必须 **严格超过 1,000 个整毫秒**，才允许无缝接棒。

即便附带许可因网络延迟来不及启用，只要切换决定本身合法，新轮依然生效。恢复轮同样会交换补充报告，但不附带首份许可，客户端需另行申领普通许可后才能继续发送语音。

| 切换时 | 旧轮还能做什么 |
| --- | --- |
| 名单不变或只增员 | 本机切换后立即停止用旧轮发声；原成员间最多再接收紧邻上一轮 1 秒内的迟到语音，若旧许可、授权、硬截止或签发回执时的当前轮上限先到则提前截断；回执签发后若许可曾被缩短，收发两端均永久保留历次缩短给出的最早截止（每个绑定保留最近 32 次缩短，淘汰的旧回执提前拒绝），后续续租绝不能恢复被截去的时间（宽限内新到的下一帧可另取新回执） |
| 减员、撤权、身份替换 | 受影响的旧轮零宽限（0 ms），立刻停收 |
| 聊天和文件 | 不再接收旧轮迟到聊天包，已渲染消息保留；仍具投递资格的原收件人可在期限内续传同一份文件密文 |

[调度规则](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/schedule.go) · [切换决定](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go) · [首份许可](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/rotation.go) · [客户端接受首份许可的条件](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/session.rs) · [回执边界证明](/reference/formal-verification#findings) · [怎样看轮次](/guide/chat#rotation)

## 每一轮里，语音还在逐帧换钥 {#dual-scale-ratchet}

60 秒换轮解决的是全房间层面的粗粒度后向保密（PCS）；而在单轮内部，Chirp 还嵌套了第二重细粒度棘轮——每位发言者各自拥有一棵独立的语音密钥树与一条文字消息链。三人房间里，你的终端同时运转着 1 棵发送树与 2 棵接收树；即便中途重新订阅同一位成员的音轨，帧序号也绝不会回滚归零。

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

传统链式棘轮像一排单向多米诺骨牌，想跳包就得一口气推倒一整串；Chirp 的 **16 层二叉密钥树**更像一本「**撕一页烧一页**」的活页密码本——覆盖帧号 0 到 65,535 共 65,536 个帧位，每向下拆分一层，左右子树各管一半区间，拆满 16 层抵达唯一叶子即得该帧的 32 字节密钥。父节点一拆即原地置零（zeroize），内存前沿（frontier）始终维持 `O(log N)` 规模、最多只驻留 17 个前沿种子，既从容接住 UDP 乱序，又绝不给事后取证留回溯线索。点选下方不同帧号，放大观察前 8 个位置的拆分与焚毁过程。

<KeyHierarchyAndRotation />

发送端一旦分配某个帧号即永久消耗该叶位，哪怕发送失败也绝不复用；当帧号 65,535 用尽（本轮全部 65,536 个槽位耗尽），该发言方向必须等待换轮方能继续发声。实现层会立即擦除已拆分的父节点、已消耗的叶子与临时派生路径，每台接收端则各自独立维护本机前沿状态。

::: details 给实现者 · 拆分一个节点

`h` 为当前节点高度，树根为 16。`base` 是该节点覆盖区间的左端点。整数均为无符号大端，64 字节输出一分为二。

```text
info = "chirp-voice-split-v1" || s || U8(16 - h) || U32(base)
left || right = K(confirmation, parent_key, info, 64)
```
:::

[拆树与迟到窗口](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tree.rs) · [密钥容器](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/secret.rs)

## 一帧语音从麦克风到耳机 {#per-frame-voice}

以一个 100 字节的 Opus 编码包为例：保留首字节 TOC 以维持帧边界与基础解码元数据可见，其余 99 字节载荷使用该帧专属叶子密钥经 AES-256-GCM 加密，并封装 16 字节认证标签、2 字节帧号与 12 字节随机 nonce，最终形成 **130 字节**的受保护线格式载荷。首字节 TOC 虽不加密，但完整绑定在 AAD 中受密码学防篡改保护。

```text
wire = TOC || ciphertext
       || tag[16] || index[2]
       || nonce[12]
AAD  = "chirp-voice-frame-v1"
       || confirmation || s
       || TOC || index || nonce
```

接收端收到媒体包后，先核验音轨归属的入房号、上下文绑定与来源轮次；在提交接收树之前还会复查绑定代次、来源与当前轮截止，避免采样期间发生解绑或到期却提前消耗有效帧位。即便解密认证通过，在送入解码器播放的最后一刻，仍会调用 `chirp_voice_valid_source` 复查交付回执——若媒体许可、签发时锁定的活动轮上限或期间记录的更早缩短截止已经到期，这帧语音依然会被硬拦截。[媒体传输的两层保护](/reference/architecture#media-dtls-pq) · [语音树与提交前复查证明](/reference/formal-verification#phase-3)

### 第 12 帧比第 11 帧先到 {#late}

1. 此前已收至第 10 帧，如今第 12 帧抢先抵达并通过认证。接收端将前沿推进至 13，同时仅把第 11 帧对应的那片叶子暂存为缺口。
2. 80 毫秒后第 11 帧姗姗来迟。只要所属轮次与许可仍有效，接收端立即取出暂存叶密钥验证解密，验完当场销毁；若随后再收到重放的第 12 帧，直接丢弃。
3. 接收端只为最近 32 个帧位内的缺口保留叶密钥；每个缺口自首次被跳过起开始倒计时，满 500 毫秒或滑出 32 帧窗口即刻销毁。该 500 毫秒迟到窗口不得与换轮时的 1 秒宽限期叠加。

即使你暂时关闭了收听，终端仍会从媒体许可响应携带的加密音频状态中获知对方最新发送进度，验证后同步推进本机接收树并销毁过期前沿。若后续既无新语音也无进度报告抵达，本机尚未察觉缺口，对应的 500 毫秒计时也就尚未启动。

[帧格式](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/frame.rs) · [进度更新](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/progress.rs) · [交付回执](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/Sources/ChirpMLS/Voice.swift)

## 文字为什么不能跳过一条？ {#chat}

设想你在同一轮里依次发了「到家了」、一张照片与「明天见」，它们在你的发送消息链上严格编号为 0、1、2。接收端验完第 1 条文件描述后，即可无缝解开第 2 条文字（大图本身尚未下完丝毫不影响推进）；房内其他成员的发言则各自走在独立的消息链上。

**若接收端正期待序号 1，却先等来了序号 2，它会直接拒收而非缓存等待。** 这种零容忍策略杜绝了静默丢包与服务端选择性删改消息的可能；在 Apple 接收端上，当前轮遭遇此类[校验失败](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/GroupSession.swift)会立即[终止通话并清空本房聊天](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/CallController.swift)。

如果你作为发送者仍留在房内，仅是不确定刚才那条消息是否落袋，请先[与对方口头确认](/guide/chat#send-status)，切勿盲目重发。

在密码学构造上，每条消息都从当前链密钥单向派生出下一步链密钥与本条消息密钥；消息头绑定协议版本、确认摘要、发送方入房号、序号与消息类型。发送端只需对正文加密一次，再为每位接收者分别追加 1 字节名单位置与 32 字节逐人对称认证码——向两位对端发送时，认证开销合计 66 字节。

接收端必须逐项校验事件来源、本机名单位置、专属认证码、预期序号与正文密文，全部通过才推进链状态。发送端则在封包完成瞬间即向前推进，即便随后断网也无法倒带复用同一把消息密钥。需要留意边界：如果本轮最后一条消息凭空消失且之后再无新消息，单凭单调序号本身确实无法察觉末尾截断。

[消息封装](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) · [文件描述和原件](/reference/attachments#format) · [为什么文字和语音的来源判断不同](/reference/deniability)

## 每小时要多用多少流量？ {#bandwidth}

<AudioPipelineDiagram />

唯有在每 10 毫秒一包且持续全速发言的满载工况下，发包率才会达到每秒 100 包。Apple 客户端仅在媒体协商上限允许且对端未指定帧长时才附带该偏好；要测算真实流量，请以实际收发包数为准。

另一项固定开销来自媒体许可轮询。以五人满编房间为例，各方向均携带完整报告时，音频状态数组占 `1 + 4 × (2 + 37) = 157` 字节，核验报告数组占 `1 + 4 × (2 + 42) = 177` 字节。按每秒一问一答且双向齐备估算，单台设备每小时仅这两组控制数组就约消耗 2.4 MB。

[Apple 协商逻辑](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/LiveKitSupport/AdmittedSignal.swift) · [许可和报告](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/reports.go) · [保护范围与处置建议](/reference/security)
