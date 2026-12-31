---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2027-01-01T02:06:39+08:00'
description: "从站点根和账号根讲到换机、短码、授权目录与好友表同步。为什么换了手机还得再核验，领取超时后该查什么？"
---

# 站点身份、设备证书与好友核验

朋友换了手机，头像和昵称都没变，甚至还记得给你起的绰号。为什么你们在房间里又成了「未核验」？

**新手机能读回他给你的备注。你上次核验的，却是他的旧手机。** 这两件事分别记在你们自己的加密好友表里。先[和他再核对一次数字](/guide/rooms-and-friends#verify)，再来看设备之间是怎么认出彼此的。

[连接码](#codes) · [给自己的设备配对](#pairing) · [好友核验](#sas) · [授权目录](#directory) · [好友表同步](#sync) · [撤销与删号](#revoke)

## 换证、配对、恢复，分别要哪把钥匙？ {#roots}

Chirp 有两套签发关系。站点根负责证明「连到的是哪一个站点」，账号根负责证明「这台设备属于哪个账号」。两边都用 ML-DSA-87 签名。

<DeviceTrustTreeDiagram />

### 站点每年换什么 {#site}

初始化时，`chirp init` 默认把 32 字节的站点根种子加密保存在 `server-root.chirproot`。日常运行只用在线私钥。每次执行 `chirp rotate-online-key`，站点根都会为新一代在线公钥签发证书和委托，有效期为**一个日历年**。在线密钥再签署清单，把这份委托的摘要写进去。

这样，管理员可以[按年换证](/hosting/renewal#dates)，成员继续用原来的连接码。客户端保留着本机站点记录时，会检查同一主机与端口的实例编号、根指纹和已经接受的最高代次。比如 Android 要在握手成功后才上调这个下限。换根、换实例或退回旧代次，都应该先找站点负责人确认。

[签发文件和连接码](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) · [验证委托和清单](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go) · [从 HTTPS 到内层握手](/reference/architecture#pq-tunnel)

### 8 张证书是指最多 8 台设备吗？ {#device-keys}

这个上限只算一条链的深度。证书链最多 **8 张设备证书**。这里数的是从账号根到当前设备一共签了几次。电脑给两部手机分别签发证书，分出来的两条链一样长。已经到第 8 层时，用链短一些的有效设备配对，或[用账号备份恢复](/guide/devices#recover)。[备份里有什么](/reference/chirpkey)

一次注册会生成账号编号、账号根和 32 字节的好友表同步密钥。每台设备另有三把私钥。设备证书用 [COSE_Sign1](https://www.rfc-editor.org/rfc/rfc9052.html#section-4.2) 把对应的公钥和站点、账号、设备、签发关系一起签下来。

| 设备密钥 | 什么时候用 |
| --- | --- |
| 签发密钥，ML-DSA-87 | 给自己的新设备签证书，签署对本人其他设备的撤销声明 |
| 登录密钥，ML-KEM-1024 | 回答激活、登录和删除账号时的挑战 |
| 互认密钥，ML-KEM-1024 | 配对、好友短码核验，以及房间里两台设备之间的 `pqKK` 握手 |

注册与恢复要先保存本次申请。首次激活前要保留申请设备上的记录和备份。管理员批准后，注册要回原设备[完成激活](/guide/first-call#activate)。普通账号须已激活且可用才能申请恢复。恢复获批后直接登录。激活和登录各用一次独立挑战。登录成功会取代同账号的上一次登录，包括它的入房资格。[登录与断线重连](/reference/api#reconnect) · [设备证书校验](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/identity.rs)

## 哪个码交给谁？ {#codes}

| 用途 | 码里的内容 |
| --- | --- |
| [邀请成员连接站点](/hosting/verification#invite) · `chirp://connect` | `v=6`、公开 HTTPS 地址 `origin`、32 字节站点编号 `sid`、站点根公钥的 SHA-384 指纹 `root` |
| [给自己的新设备授权](/guide/devices#pair) · `chirp://pair` | `sid`、`origin`、配对会话号 `session` 和新设备候选材料的 SHA-384 摘要 `hash`。只给自己的旧设备扫 |

二进制字段写成无填充的 Base64URL。连接码里的 `root` 是指纹，发现接口还要给出完整公钥。保留 `origin` 的原样拼写。比如 `https://chat.example.org` 和显式写出 `:443` 的地址在本机共用一条主机记录，但签名和备份绑定的原文有区别。

审批申请时，请对照申请号和**完整的 96 位十六进制设备指纹**。它来自链上最后一张完整证书的 SHA-384。通话页的 12 位前缀适合区分两台同名设备。要加好友，请直接在房间里发起核验。

## 配对有两个五分钟 {#pairing}

新手机先生成设备编号和三把密钥，出示配对码。已登录的旧电脑扫码，双方通过下面的[四包交换](#sas)显示三组数字。新机用候选材料摘要代替还不存在的证书指纹。交换额外绑定配对用途和本次会话号，派生一把临时密钥。

1. **从发起配对算，最多 5 分钟。** 两端核对数字并各自确认。旧机验证新机的确认标签，复核自己的授权，签发证书。它用临时密钥和 AES-256-GCM 加密好友表同步密钥，把新设备编号作为附加认证数据。旧机记下新证书指纹，再调用 `/pair` 登记。新机核验旧机标签。双方要在这 5 分钟内通过中继完成领取码的交接，旧机只能发一次。
2. **领取从登记时算，也有 5 分钟。** 新机向 `/pair/pickup` 提交 **32 字节领取码原文**。服务端用它的摘要查找记录。交付材料有效时，可以凭原码重复领取。两个时限会重叠。假如 15:00 开始，15:04 登记，新机得在 15:05 前拿到码。有了码，最晚可在 15:09 前领取。
3. **领取后，还要登录。** 新机核对证书链、设备编号和三把公钥，解开同步密钥，暂存身份。按[平台提示](/guide/devices#finish-pairing)继续，用新机自己的登录密钥登录。配对不需要管理员再审，也不会把账号根种子交给新机。

新机首次登录成功、该设备被撤销、账号被封禁或服务重启，都会清除对应的交付材料。**没领到，仍有可能登记成功。** 先在新机续办待领取的记录。登录后核对本机编号，**和本次配对的编号一致就完成了**。不必回旧机登录，那会取代新会话。新机确实没保存成功，再回旧机按编号和完整指纹查登记。[中断后怎么继续](/guide/devices#interrupted) · [交付和领取](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) · [Apple 配对流程](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/DevicePairingSession.swift)

## 为什么要交换四包，最后还得自己读数字？ {#sas}

好友核验从两个人正式入房后开始。中继用 `room_context` 核对房间、会话、双方入房号及设备指纹。邀请从发出起最多保留 10 分钟。任一方离开就结束。只要这两人的身份和入房记录仍有效，第三人加入或房间正常换轮都不必让他们从头再来。

想象两个人各写一张纸条，先把信封封好，再打开给对方看。下图里，第三包才揭晓手机的随机数。在那之前，双方已经定下了各自要发送的封装密文。

<VerificationFlowDiagram />

两台设备用三份共享秘密、两份随机数和本次交换的上下文，通过 HKDF-SHA384 派生 5 字节。取高 39 位，分成三组，每组 13 位，显示为 `0000` 到 `8191` 之间的四位数字。**开头的零也要念。**

约好当面或用另一条能认出对方的渠道，逐组核对。有一位不同就选[「数字不一致」](/guide/rooms-and-friends#verify)。这不会自动挂断通话，请关麦、暂停私密交流，再通过别的渠道找本人核实。

全部相同、两人各自确认后，设备还会交换分方向的 HMAC 标签，检查身份与授权，再分别保存。你这边保存成功，朋友那边仍可能需要重试。

[看实际核验界面](/guide/rooms-and-friends#verify) · [四包格式与短码派生](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/security.rs) · [邀请和中继](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sas.go)

## 刚刚核验过，为什么还要刷新授权？ {#directory}

朋友刚核验过你的手机，你转身把它弄丢了。另一台设备撤销它之后，朋友的核验记录还在。要知道它现在有没有资格参加通话，得再看站点的签名。

1. `/status/targets` 列出已激活账号和登记的设备，也包括被封禁或撤销的对象。客户端要[收齐整份序列](/reference/api#streams)，最多 2,048 个账号、8,192 台设备。目录里的人并不一定在线，更不能据此推断谁和谁是好友。
2. 客户端为设备生成新的 32 字节挑战，通过 `/status` 取回签名快照。核对站点、代次、签名、挑战、账号根、证书链、时间和账号修订号。快照有效期 60 秒，实际能用多久还受最早截止的快照等条件限制。比如 Android 每 20 秒刷新一次。
3. 本机记住已接受的账号修订号和永久拒绝记录。授权暂时不可用时，旧记录不能给设备续权，也不能说明它一定被封禁了。

**有人删号会怎样？** 在 Apple 和 Android 上，如果整个账号同时从完整授权目录和最新成员列表中消失，客户端可以保留原有指纹，继续登录。缺席的设备不会列为当前好友，也没有通信权限。单凭缺席无法判断对方是否删号。若账号还在，却少了一台原来登记的设备，校验仍会失败。

[服务端目录](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [Apple 授权检查](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AuthorizationAuthority.swift) · [Android 授权检查](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/Authorization.kt)

## 新手机能同步什么？ {#sync}

加密好友表也叫信任库。它按站点编号、原始地址、站点根指纹和本人账号分开保存。每个账号记 48 字节的根公钥摘要。真正验签时仍要取得完整的 2,592 字节公钥。

- **初次见面。** 浏览房间和候场不会写入记录。本机通过建组证明检查后，在发布 Welcome 或提交 `ready` 前记下设备指纹，标为 `seen`。就算之后这次入房没有成功，也可能留下记录。
- **核验后。** 每台设备分别记下 `verified` 状态和核验时的平台。同一个账号下已核验的设备共用一条私人备注，长度为 1 到 80 个 Unicode 码点。换了设备仍要单独核验。
- **换机后。** 配对或恢复得到同步密钥，可以解开站点保存的密文。原设备本地记住的最低版本和手动移除的信任不会跟着过来。

举个例子，`/sync/get` 读到版本 7。客户端用 AES-256-GCM 加密下一版，附加认证数据绑定站点、本人账号和目标版本 **8** 等信息。向 `/sync/put` 提交时写的却是 **7**，意思是「只有你那里仍然是第 7 版，才接受我的修改」。初次读取是版本 0 和 `null`。本机还会记录最高版本和密文的 SHA-384，拒绝旧版本或同版本的另一份密文。

信任库明文上限为 **262,080 字节**。空间不够时可以[管理未核验设备](/guide/rooms-and-friends#friends)。能遗忘的设备必须仍有当前授权，身份与记录相符，且只见过、没有核验过。通话或配对中仍在使用的记录会受到保护。遗忘会同步到其他设备。忘掉某账号的最后一台设备，也可能丢掉用来比对账号根的记录。

[信任库格式和版本核对](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/TrustBook.swift) · [加密同步](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/TrustSync.kt)

## 移除信任、撤销、封禁、删号 {#revoke}

| 你想做什么 | 会发生什么 |
| --- | --- |
| [在本机移除信任](/guide/rooms-and-friends#friends) | 本机隐藏该设备的好友备注，下次报告这对设备未经核验。没有上传这次改动，也不会把人踢出通话。仍可重新核验 |
| [撤销自己丢失的设备](/guide/devices#revoke) | 用同账号的另一台有效设备签署 `/revoke` 声明。永久生效。那台设备以前签发的子设备仍有效，要逐台检查 |
| 管理员封禁 | `/admin/ban-device` 停用一台设备，`/admin/ban-account` 封禁整个账号，备份也无法恢复该账号。两种操作都不可逆。好友里的设备黑名单只供查看 |
| [删除自己的账号](/guide/devices#delete-account) | 用本机登录密钥完成绑定本次隧道的 60 秒挑战。站点删除账号资料、设备、同步密文和本人上传的附件等，释放昵称，保留防止旧编号和公钥重新使用的摘要。已有备份和别人保存的副本不会随之消失 |

遇到 `409 LAST_ADMIN`，说明这次删除会让站点失去最后一个可用的管理员**账号**。给自己多配一台设备仍然是同一账号。当前也没有把普通成员提升为管理员的入口，所以唯一的管理员账号无法[自行注销](/guide/devices#delete-account)。

删号成功需要 `POST /account/delete` 返回 HTTP 200 和单字节 CBOR `null`（`0xf6`）。结果不确定时，保留本机身份，先核对站点状态。[删除事务](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go) · [接口与回执](/reference/api#routes)
