---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-02T05:05:00+08:00'
description: "Chirp 提交 8dcbd9f 的端到端实测证据：三端 100 次定时换钥、十人房间 100 MiB 断点续传校验、APK 签名与内容核对记录，以及完整源码与复现入口。"
---

# 安全检查与测试证据

本页记录针对 [Chirp 提交 8dcbd9f](https://github.com/YouZiFeiLe/Chirp/commit/8dcbd9fcc4835536c38b27ce84103a1b42ba11c7) 的实机与自动化检验结果。2026 年 12 月 31 日，三端协议进程完成了连续 **100 次定时换钥**；在另一组 Apple 媒体联调中，十个测试账号同房并发运行，iOS 模拟器在传输中断后完成字节区间续传，并逐字节校验了完整的 **100 MiB 文件**。

必须把话说明在前面：这些实测证据仅对所列提交、测试样本与运行环境成立。它们足以捕获协议与实现回归，但**不能替代独立第三方安全审计、合规认证或正式 Beta 发布担保**。若想进一步查阅针对共享 Rust 核心的数学证明、有限模型检测、自动变异检查与第一批次复核签收成果（后续公开提交 [`4c52973`](https://github.com/YouZiFeiLe/Chirp/commit/4c529730b1f5a548eb06b9aafcb9d4cf818163be)，已完成边界时序与提交缺陷修复加固并由开发者签收，Rust 库单测已从本页基线的 104 项扩充至 **131 项**），请前往[核心形式化验证](/reference/formal-verification)。

[查看脱敏结果摘录](/evidence/8dcbd9f.txt) · [读懂测试范围](#runs) · [按功能查源码](#code) · [核心形式化验证](/reference/formal-verification) · [核对安卓安装包](#apk)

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

注意统计口径：`admission` 与 `attachments` 两条指令各自挑选不同的 Swift 用例，随后复跑同一套房间联调流程，因此表中计数不可简单相加。

若要复现本次三端协议联调，在测试脚本中传入 `--rotations 100` 即可。实测工具链版本为 Go 1.27.5、Rust 1.101.0、Swift 6.4.4 与 JDK 27.0.1.1；该轮运行聚焦协议核心交互，未拉起 Windows 桌面 GUI，也未在实体 Android 手机上执行麦克风采音。

在五人房成员离房重进场景中，摘录日志里的 `worst` 指标记录的是：每次名单切换前后，留在房内的设备连续解出测试音之间出现的最长间隔。它衡量的是既有通话承受的抖动冲击，而非重进成员自己的排队耗时。

### 怎样读文件续传的结果？ {#transfer}

以下两行输出取自同一场十人满编房间实测：

```text
macOS PASS 100 MiB SHA-384, catalog/state/events, 9 verified receipts
iOS PASS iOS Range resumed at 1114112 bytes, full 100 MiB plaintext verified
```

发送端由单个账号推送文件，其余九个账号并发接收；iOS 模拟器在偏移 `1,114,112` 字节处触发 Range 续传，下载完毕后对全部 100 MiB 明文做了端侧校验。测试同时验证了服务端汇总回执与终端真实解密内容——日常使用中界面展示的[文件回执](/reference/attachments#receipts)仅反映前者。

## 想查一个结论，该打开哪个文件？ {#code}

不要轻信文档里的抽象承诺——从你最关心的安全不变量出发，直接对照实现源码与它对应的边界测试用例：

| 问题 | 实现与可对照的用例 |
| --- | --- |
| 首条隧道请求做什么？ | [网关](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) · [首包测试](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/gateway_test.go) · [首包格式](/reference/api#profile) |
| 授权目录传到一半怎么办？ | [分片与终项](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [容量、期限与写入失败](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory_test.go) |
| 删除账号会留下能管理站点的人吗？ | [删除事务](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go) · [并发删除和最后一位管理员](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion_test.go) |
| 好友核验会不会跟到另一台设备？ | [邀请中继](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sas.go) · [指定设备、交叉邀请和过期](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sas_test.go) |
| 换轮时能继续用哪份许可？ | [Go 调度](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/schedule.go) · [本机检查](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/session.rs) · [轮次时钟测试](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/rotation_clock_test.go) |
| 新人能收到加入之前的文件吗？ | [收件名单](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go) · [跨增员的聊天与文件](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_content_test.go) |
| 哪些身份能在审核站自动获批？ | [审核清单](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/demo.go) · [独立环境用例](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go) · [审核站的限制](/hosting/app-review) |
| 共享 Rust 核心的协议不变量怎样验证？ | [一键复验脚本](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/verify.py) · [TLA+ 模型与共享轨迹](https://github.com/YouZiFeiLe/Chirp/tree/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls) · [核心形式化验证](/reference/formal-verification) |

### 依赖列表和实际选用的算法 {#dependencies}

审查依赖树时，你会在 [Cargo.lock](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.lock) 里看到传递依赖 `ed25519-dalek`——但依赖树里出现某个库并不代表协议启用了它。核实房间加密实际生效的密码套件，应直接查阅[共享核心的 SUITE 常量与验组逻辑](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs#L26)（锁定纯后量子套件 `0x0022`）；核实内层隧道参数，则查阅 [Go 服务端](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go)与 [Rust 客户端](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/tunnel.rs)。外层 HTTPS、媒体传输与安装包签名各自维持独立配置。

同样的审慎也适用于部署清单。默认 [Compose](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) 允许通过环境变量 `CHIRP_IMAGE` 覆盖 `app` 镜像，缺省标签为 `latest`；`app` 与 LiveKit 容器日志驱动设为 `none`，配套 Nginx 使用 `json-file`。落地运维时，请对照[检查实际运行的镜像与挂载](/hosting/verification#mounts)以及[服务端日志路径](/reference/chirplog#server)。

## APK 签名通过，为什么脚本仍报错？ {#apk}

本次核验对象为 `Chirp-Android-2027.1.1.1-release.apk`，其完整 SHA-256 摘要收录于[脱敏结果摘录](/evidence/8dcbd9f.txt)（该结论仅针对这一份制品）。

- `apksigner` 校验 APK v3 签名顺利通过。[怎样核对签名者](/guide/clients#android)
- 在全仓库统一 LF 换行的工作目录里执行[打包内容核对脚本](/development/clients#apk)时，脚本报出 `modified packaged license assets/ThirdPartyNotices.txt`。
- 逐份比对包内六份开源许可文件发现：APK 中四份带 CRLF 换行、两份为 LF；统一换行符后六份正文一字不差。按包内各文件实际换行格式重新检出源码后，原脚本干净通过。

这两项校验回答的是两个正交的问题：前者验证签名者身份与包体未被篡改，后者逐字节核对打包资产与源码仓库的一致性。若你在自查时遇到类似告警，务必保留初次失败日志并逐项核实版本与文本差异。

## 哪些还需要自己确认？ {#limits}

正式投入日常使用前，强烈建议参照[三人通话清单](/development/testing#call)实测切换蓝牙耳机、锁屏后台保活等真实交互；再专门挑一段弱网环境静默数秒后突然开口，监听句首是否丢字，并记录设备型号、系统版本、客户端版本、网络条件与复现路径——自动化测试音成功解码，永远代替不了真人的听感验收。

同样，本页测试既不证明所有密钥副本在物理内存与外设层面均已彻底抹除，也不证明外部观测者永远无法关联某场通话的存在。请参阅[安全边界](/reference/security)与[消息来源边界](/reference/deniability#evidence)；如发现疑似安全漏洞，请严格遵循[项目安全策略](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md)私下通报。
