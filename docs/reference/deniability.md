---
description: Chirp V6 密码学可否认性深度解析：消息来源可否认性与参与隐匿性的边界、三层密钥隔离、第三方可验证矩阵以及 3 人边界复核与 10 人离线可否认性模拟实验。
---

# 可否认性设计

**什么是可否认性（Cryptographic Deniability）？** 一条消息具备可否认性，意味着**在场接收者当场可以确信消息确实来自对方设备，但事后却很难仅凭协议留下的密码学记录，向当时不在场的第三方数学证明「这句话一定是对方发的」**。

讨论通话中的可否认性，必须清晰区分两个截然不同的问题：
1. **消息来源可否认性（Message-Source Deniability）**：即便各方都承认小林曾进入房间，能否单凭聊天或语音记录数学证明某一句特定话语或某张照片一定由小林的设备发出？——**Chirp V6 对此做了系统性的密码学设计。**
2. **参与可否认性（Participation Deniability）**：如果小林连曾经进入过站点或房间都不承认，其他成员与站点拿出证书、登录、入房与网络日志能说明多少？——**现有设计不承诺隐藏参与关系**（设备证书可长期验签、站点掌握登录与入房记录、在场者还可能留存截图/录音等协议外旁证）。

## 三层签名与认证隔离架构

Chirp V6 的核心密码学安排是**将「长期身份签发」与「通话中的每一次内容认证」彻底切割**：

<DeniabilityDiagram />

### 三人房场景演示：同一条消息，三个人各自能确信什么？

设小林在三人房中发送「明天十点见」，阿青与小周同时收到；次日阿青把聊天包和本地保存的密钥拿给不在场的小陈看：

- **阿青当场为何确信？** 每条消息由小林加密一次，并分别使用 `macKey(小林, 阿青)` 与 `macKey(小林, 小周)` 算出两枚 32 字节 HMAC-SHA384。阿青确信**自己没有生成过这条包**，且小周与服务器均不掌握 `pair(小林, 阿青)`；校验来源、序号、给自己的 MAC 和 GCM 标签全部通过后，阿青可以当场确认这是小林的设备发的。
- **不在场的小陈为何不能凭此断案？** 因为阿青自己同样持有 `msgKey` 与 `macKey(小林, 阿青)`，**完全能够离线重新构造出同一份密文与发给自己的有效 MAC**。小陈即使亲手验算通过，也无法从密码学上分辨究竟是小林还是阿青算出了这个标签。
- **如果小周也一同作证呢？** 仅靠阿青一人无法伪造发给小周的那枚 MAC；如果阿青和小周同时保留各自方向的密钥并协同出示，再结合实时目击见证、照片元数据或相邻序号，就构成了更强的协议外旁证——但即便如此，协议本身依然**没有**任何由小林长期 ML-DSA-87 私钥签署的消息作者签名。

### 为什么每轮 OpenMLS 建组也不会破坏消息可否认性？

- **长期 ML-DSA-87 私钥从不碰业务内容**：长期设备签发私钥仅用于签发子设备证书与本人永久撤销声明；日常登录挑战使用 **ML-KEM-1024 + 对称 HMAC-SHA384**（服务端自己也能算出同等回复，事后无法单凭回复向第三方证明设备登录）；管理二次确认亦不附用户长期签名。
- **OpenMLS 叶签名密钥严格临时化且无长期绑定证书**：每轮建组都现场生成全新的临时 ML-DSA-87 叶密钥对，**长期设备签发私钥不为这把临时叶密钥签发任何证书**；同时房间聊天并不采用带叶签名的 MLS Application Message，而是另行导出对称消息链 + 逐接收人 HMAC。
- **换钥与可否认性解决正交问题**：60 秒换轮 + 逐帧棘轮解决的是**前向保密（Forward Secrecy）与失陷后愈合（PCS）**，减少设备事后仍能解密历史的密钥残余；可否认性解决的是**即便接收方故意保存了明文与记录，也不构成可向第三方转交的不可否认数学证据**。

## 第三方可验证性边界矩阵

下表客观列出：假设第三方事后拿到了对应原始记录，哪些事实可以在密码学上验算，哪些事实**不能**仅靠该记录成立：

| 拿到的记录 | 密码学上可核对的事实 | 无法单凭该记录证明的事实 |
| --- | --- | --- |
| **站点清单、委托与内层 TLS 握手** | 哪把站点根/在线 ML-DSA-87 密钥签发了委托、清单或 TLS 握手 | 内层 TLS **无客户端证书签名**，无法由此推导出某用户登录或发言 |
| **设备 COSE 证书链** | 站点、账号、设备 ID、父子签发关系与三类用途公钥 | 设备在获批前即可本地自签证书；证书不含审批结果、激活或登录时间 |
| **设备授权快照与撤销声明** | 在线密钥签署的带挑战状态；本人撤销另带签发设备声明与证书链 | 时间戳来自站点，目标可能离线；管理员封禁无本人撤销签名 |
| **激活与登录挑战回复** | 持有相应秘密与 TLS 绑定值时可重算 48B HMAC | **站点自己也能算出完全一致的回复**；备份确认无用户长期签名 |
| **管理员 428 二次确认** | 站点在当时校验了管理员登录、路径、SHA-384 摘要与 60s 挑战 | **无管理员长期数字签名**，第三方无法离线验签某次管理操作 |
| **房间建组（`pqKK` / KeyPackage / Welcome）** | 可验临时叶签名（受 KeyPackage 有效期约束），`intent` 引用了公开证书指纹 | 任何拿到公开证书的人都可引用其指纹；单凭引用无法证明长期私钥持有者批准了该临时叶密钥；每端只验发给自己的同意/就绪 MAC |
| **房间文字与文件描述** | 同一发送链上的 AES-256-GCM 密文与逐接收人 HMAC | 无长期作者签名、无 MLS 叶签名；持有对应方向密钥的接收方自己也能重算发给自己的 MAC |
| **实时语音帧** | 对称 AES-256-GCM 认证标签、轮次、许可与帧号 | 同轮**所有成员**共享发送方向的语音解密/加密材料，且无逐接收人 MAC——单凭有效语音帧标签认定发言者的密码学依据比聊天更弱 |
| **成员音频状态包 (`audio_boxes`)** | `status(s, r)` 对称加密与序列号递增 | 双方都能算认证标签；开关状态由设备自报，无法证明真人确实听到 |
| **附件密文与 `/files/received` 回执** | 持有文件密钥可验每段 GCM 与缩略图 | 任何收到描述的成员都有文件密钥可伪造标签；`/files/received` 事务不要求出示文件密钥或下载证明 |

## 代码中的两项可否认性验证实验

Chirp 仓库内附带了两项可直接运行的自动化验证，用于检验协议实现是否如实遵守上述可否认性边界：

### 1. 三人边界复核（Rust 核心单测）

验证同组三名成员共享发送方向内容材料、但必须拥有各自独立的激活与逐接收人聊天 MAC（[`Client/apple/MLS/native/src/room.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs)）：

```sh
export CARGO_HOME="$PWD/.build/cargo-home"
export CARGO_TARGET_DIR="$PWD/.build/mls-native"
cargo test --locked --manifest-path Client/apple/MLS/native/Cargo.toml three_members_share_content
```

核心校验点：
- 候选阶段组员即可推导出发送方向语音材料，但在完成 `switch` 与媒体绑定前无法通过活动接口收发。
- 篡改发给小周的那枚 MAC 时，阿青仍可正常验收第一包而小周拒收，且小周不能跳过被拒包直接解开下一包文件描述。

### 2. 十人单轮离线可否认性模拟（`TestRoomDeniabilitySimulation`）

入口位于 [`internal/testv6/deniability_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/deniability_test.go)（自动编译运行 [`internal/testv6/deniability.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/deniability.rs)，切勿加 `-short`）：

```sh
sh scripts/go.sh test -race -count=1 -timeout=30m -v -run '^TestRoomDeniabilitySimulation$' ./internal/testv6
```

**实验构造**：在完全相同的 10 份公开设备证书下，固定第 5 号成员为目标（在两两握手中同时扮演过发起者与响应者，非建组者），构造两份十人单轮样本并交由同一套严格验证器核对：
- **对照样本**：真实使用第 5 号成员的长期互认私钥，经由共享核心完整完成 45 对 `pqKK`、提议、KeyPackage、Welcome、同意/就绪 MAC、3 条聊天与 1 份双记录附件。
- **目标缺席离线样本**：**完全不使用第 5 号成员的私钥，也不重签其长期证书**，仅凭公开证书另选临时随机材料离线构造整套 45 对握手、建组、标签、聊天与双记录附件。

两份样本在相同的验证条件与对象计数下全部通过（且附带过期包、错钥、错位标签与篡改记录反例校验）。

::: info 诚实界定实验的证明边界
`TestRoomDeniabilitySimulation` 验证的是**选定单轮密码学记录的离线可构造性**，并不等同于证明真实世界的整场通话在全链路日志面前完全不可区分：
- 站点数据库（入房、审批、媒体别名与文件投递范围）、服务端/反代网络时间线、成员导出的 `.chirplog`、截屏、录音、原文件内嵌 EXIF/作者签名以及多方口头目击证词，都可能在密码学之外留下强关联线索。
- 仅当本机及时清除了旧密钥与可重新推导它们的父节点材料后，事后复算才会受到实质限制；他人私下保留的副本、截图或录音无法远程消除。
:::

---

**参考源码**：[`internal/testv6/deniability_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/deniability_test.go) · [`internal/testv6/deniability.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/deniability.rs) · [`Client/apple/MLS/native/src/room.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) · [`internal/identity/protocol.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go)
