---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:11:46+08:00'
description: "这批源码实际跑过哪些测试？查看 100 次三端换钥、十人通话、文件续传与 APK 比对的结果，找到相应源码和复现入口。"
---

# 安全检查与测试证据

这次核对了 [Chirp 提交 8dcbd9f](https://github.com/YouZiFeiLe/Chirp/commit/8dcbd9fcc4835536c38b27ce84103a1b42ba11c7)。2026 年 12 月 31 日，三端协议进程完成了 **100 次定时换钥**。在另一组 Apple 媒体联调里，十个测试账号进入同一房间，iOS 模拟器从中断处续传并校验了完整的 **100 MiB 文件**。

这些结果只对应当时的源码、样本和环境。它们能帮助定位回归问题，不能当成独立安全审计、产品认证或 Beta 发布确认。

[查看脱敏结果摘录](/evidence/8dcbd9f.txt) · [读懂测试范围](#runs) · [按功能查源码](#code) · [核对安卓安装包](#apk)

<E2eeAuditChainDiagram />

## 这次跑了哪些检查？ {#runs}

| 检查 | 实际结果 | 怎样重跑 |
| --- | --- | --- |
| Go 网关 | 默认测试集开启竞态检测后通过，另跑了 `go vet`。选跑的场景包括十人房间、核验邀请、撤权与候场换轮 | [编译与测试](/development/building#tests) |
| Rust 共享核心 | 按锁文件运行，104 项通过。包括逐帧收发、乱序、轮换和报告检查 | [运行 Rust 测试](/development/building#tests) · [样本](/development/building#fixtures) |
| Swift | 一次独立运行中 10 个套件、296 项通过 | [Swift 快速验证](/development/clients#swift) |
| 三端协议 | 在一台 Apple 芯片的 Mac 上，Swift、Windows Go 引擎和 Android Kotlin/JNI 核验了三对设备，沿六个方向交换数据，完成 100 次定时换钥 | [三端联调](/development/testing#peers) |
| Apple 授权 | Mac 62 项、iOS 界面 12 项和 iOS 逻辑 68 项通过。模拟器分别在断开隧道 2 秒和 62 秒后恢复后台登录 | [授权测试](/development/testing#apple) |
| Apple 媒体 | 隔离的 Nginx、Go 和 LiveKit 环境。候场跨过两次定时换钥，三人增至四人时原文件收件范围不变。五人房另测一次离开重进 | [入房与附件](/development/testing#apple) |

`admission` 和 `attachments` 先选用不同的 Swift 测试，再执行同一套房间流程。表里的数字不能相加。

要重现这次三端测试，请在联调脚本里指定 `--rotations 100`。这次使用 Go 1.27.5、Rust 1.101.0、Swift 6.4.4 和 JDK 27.0.1.1。它没有启动 Windows 桌面界面，也没有在 Android 手机上采集声音。

五人房里，一人离开后又回来。摘录中的 `worst` 是名单切换前后，留在房内的设备解出测试音的最长间隔。它反映的是原有通话受了多大影响，不能用来估计重新进房要等多久。

### 怎样读文件续传的结果？ {#transfer}

这两行来自同一次十人房间测试。

```text
macOS PASS 100 MiB SHA-384, catalog/state/events, 9 verified receipts
iOS PASS iOS Range resumed at 1114112 bytes, full 100 MiB plaintext verified
```

一个账号发送，其他九个账号收件。iOS 在偏移 1,114,112 字节处继续下载，最终核对了原文。这里既检查了服务端记录的回执，又在测试设备上核对了实际内容。平时看到的[文件回执](/reference/attachments#receipts)只有前一种信息。

## 想查一个结论，该打开哪个文件？ {#code}

从你关心的行为出发，先读实现，再看测试给它设了哪些条件。

| 问题 | 实现与可对照的用例 |
| --- | --- |
| 首条隧道请求做什么？ | [网关](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) · [首包测试](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/gateway_test.go) · [首包格式](/reference/api#profile) |
| 授权目录传到一半怎么办？ | [分片与终项](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [容量、期限与写入失败](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory_test.go) |
| 删除账号会留下能管理站点的人吗？ | [删除事务](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go) · [并发删除和最后一位管理员](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion_test.go) |
| 好友核验会不会跟到另一台设备？ | [邀请中继](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sas.go) · [指定设备、交叉邀请和过期](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sas_test.go) |
| 换轮时能继续用哪份许可？ | [Go 调度](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/schedule.go) · [本机检查](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/session.rs) · [轮次时钟测试](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/rotation_clock_test.go) |
| 新人能收到加入之前的文件吗？ | [收件名单](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go) · [跨增员的聊天与文件](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_content_test.go) |
| 哪些身份能在审核站自动获批？ | [审核清单](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/demo.go) · [独立环境用例](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go) · [审核站的限制](/hosting/app-review) |

### 依赖列表和实际选用的算法 {#dependencies}

[锁文件](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.lock)里能找到 `ed25519-dalek`。要知道房间建组实际用什么，继续看[共享核心的 SUITE 常量与验组条件](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs#L26)。这里选用 `0x0022`。内层隧道看 [Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go) 和 [Rust](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/tunnel.rs)。外层 HTTPS、媒体传输和安装包签名有各自的配置。

同样，默认部署清单只能说明初始设置。当前 [Compose](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) 中 `app` 的镜像可以通过 `CHIRP_IMAGE` 覆盖，缺省标签是 `latest`。`app` 和 LiveKit 的容器日志驱动为 `none`，配套 Nginx 使用 `json-file`。站点管理员还要[检查实际镜像和挂载](/hosting/verification#mounts)，再看[应用日志写到哪里](/reference/chirplog#server)。

## APK 签名通过，为什么脚本仍报错？ {#apk}

这次检查的文件是 `Chirp-Android-2027.1.1.1-release.apk`。完整 SHA-256 写在[结果摘录](/evidence/8dcbd9f.txt)中。这一项只对应那一份文件。

- `apksigner` 验证 APK v3 签名通过。[怎样核对签名者](/guide/clients#android)
- 在统一使用 LF 的源码目录里运行[打包内容检查](/development/clients#apk)，脚本报告 `modified packaged license assets/ThirdPartyNotices.txt`。
- 逐一比较六份许可文件，APK 里四份用 CRLF，两份用 LF。统一换行后六份正文相同。用与包内各文件相同的换行格式重新检出后，原脚本通过。

这两项检查回答不同的问题。一个检查包的签名，另一个逐字节对照仓库内容。遇到同类提示，先核对版本和每一份差异，保留初次失败的输出。

## 哪些还需要自己确认？ {#limits}

正式部署前，按[三人通话清单](/development/testing#call)试试换耳机和锁屏。再挑一次信号较弱的通话，停顿几秒后重新说话，听听句首有没有丢字。记录设备、系统、客户端版本、网络和复现步骤。测试音解码成功无法预测真人听感。

本页也没有证明所有密钥副本都能被删除，或第三人无法辨认任何一段对话。参阅[安全边界](/reference/security)和[消息来源](/reference/deniability#evidence)。发现疑似安全问题时，请按[安全策略](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md)私下报告。
