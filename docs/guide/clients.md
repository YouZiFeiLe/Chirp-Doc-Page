---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6 四端原生客户端系统要求、最新源码版本、DTLS 1.3 混合后量子媒体协商、Android Chirp OSF 发布签名变更、全端自助删号与安装说明。
---

# 客户端安装与支持平台

Chirp V6（协议 `protocol: 6`、`chirp-room-security-v1`、`chirp-voice-tree-v2`）全面采用后量子密码体系。**V5 客户端与更早期的 V6（`schema 101`）客户端均无法接入最新的 `schema 102` 服务端**（会在隧道首包 `POST /session/profile` 收到 `PROFILE_MISMATCH` 拒绝），请确保客户端与服务端处于同一代版本。

::: warning 升级顺序提醒：先升服务端，再发新版客户端
从 `2026.12.26` 起，三端客户端会在 `/room/signal` 中发送 `Chirp-Media-SDK` 标记（用于与 LiveKit `1.14.1` 协商 WebRTC DTLS 1.3 混合后量子密钥交换 `X25519MLKEM768`），并要求 `/account/delete` 成功时返回精确的 CBOR `null` 回执。**站点运维者请先升级 Go 网关与 LiveKit `v1.14.1`，再向成员分发新版客户端。**
:::

::: info 没有网页版通话客户端
用浏览器访问部署好的 V6 站点域名（`https://your-domain`），看到的是静态的 [Coast 架构介绍与开发者留言页](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/home/index.html)。注册、登录、空间管理、房内核验与通话全部在原生客户端内完成，网页绝不会索要你的连接码、密码或恢复文件。
:::

## 支持平台与系统要求

四端共享同一套 Rust `1.101.0` 后量子核心（[`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native)），底层协议、加密向量、`.chirpkey` v2 与 `.chirplog` 完全互通，且已全部接入 **WebRTC DTLS 1.3 `X25519MLKEM768`** 混合后量子媒体协商与**自助删除站点账号**：

| 平台 | 最低系统与架构 | 界面与音频 / 媒体栈 | 当前源码版本 | 主要特性与说明 |
| --- | --- | --- | --- | --- |
| **macOS** | **macOS 27.0+** · Apple Silicon（`arm64`） | Swift 6 / SwiftUI · Apple 系统处理 + RNNoise `0.2` · LiveKit Swift `2.21.0` / FFI `0.20.0` | `2026.12.29`（构建 `33`） | 首次启动默认 `1130 × 750`、菜单栏海鸥面板、连续气泡合并、快捷键（`⇧⌘F`/`⌘F`/`⇧⌘M`/`⌘,`）、DTLS 1.3 后量子、自助删号与 MAS 打包 |
| **iOS / iPadOS** | **iOS 27.0+** · `arm64`（iPhone / iPad） | Swift 6 / SwiftUI · Apple 系统处理 + RNNoise `0.2` · LiveKit Swift `2.21.0` / FFI `0.20.0` | `2026.12.28`（构建 `6`） | 统一单栏登录与无冗余顶栏主界面、默认扬声器与跟随系统语言、底栏聊天（左滑返回）、半屏换钥详情、锁屏保麦、来电离房、混播媒体、DTLS 1.3 后量子与自助删号 |
| **Android** | **Android 15+（API 35+）** · Release 仅 **`arm64-v8a`**（Debug 另含 `x86_64`） | Kotlin `2.5.0` / Jetpack Compose · Core-Telecom · LiveKit `2.32.0` / WebRTC `150.7871.10` / FFI `0.20.0` + RNNoise | `2026.12.27`（构建 `6`，`versionCode 1`） | 统一 **Chirp OSF** 发布证书、统一自适应图标与海岸海鸥插画、DTLS 1.3 后量子、选定即发附件、获批直接登录确认、隐私入口与自助删号 |
| **Windows** | **Windows 10 1809（17763）+**（含 LTSC 2019）与 Windows 11 · `x64` | `.NET 11.0.1+` WinUI 3（Windows App SDK `2.7.2`）+ Go 协议进程 · Pion DTLS `v4.0.4` · 默认软件 Sonora AEC3 + AGC2 + RNNoise | `2026.12.27.4` | 整合侧栏房间列表、底部浮层通知、换钥环旁核验信封、托盘「返回房间」、DTLS 1.3 后量子、选定即发附件、隐私入口与自助删号 |

## 获取与安装方式

1. **GitHub Releases 预编译包与主分支源码**：访问 [YouZiFeiLe/Chirp Releases](https://github.com/YouZiFeiLe/Chirp/releases) 获取正式发布的安装包并核对校验值。最近一次已打标签的 Release 为 [`2026.12.24.B1-alpha`](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.24.B1-alpha)（Source Preview，暂未附带客户端预编译包），而最新代码快照 **`2026.12.29.B1-alpha`**（`4dfd4ab`）已同步至仓库 `main` 分支，完整预编译安装包将在下一个正式 Release 一并发布。
2. **Apple 官方商店分发计划**：作者正在筹备由本人直接向 **Mac App Store** 与 **App Store** 免费上架 Apple 官方构建（不改变公开仓库 `AGPL-3.0-only` 协议，商店构建遵循 Apple Standard EULA，详情请参阅[隐私说明与官方商店分发](/privacy)）。
3. **从源码自行构建**：如需个人签名安装至 iPhone / iPad，或自行编译 Android APK / Windows 安装包，请按[各平台客户端构建](/development/clients)在本地构建。

## 各平台安装与运行细节

### macOS 与 iOS / iPadOS

- **默认语言与统一体验**：iPhone、iPad 和 Mac 均默认跟随系统语言与浅/深外观（保留手动选择），且四端均在注册/恢复获批后支持从「查看进度」直达登录确认页、附件选定即发以及「关于 Chirp」中的[隐私政策](/privacy)与离线可筛选第三方开源许可。
- **macOS 菜单栏与窗口**：Mac 端强制单实例运行，首次启动窗口默认 `1130 × 750`（保留系统记忆的用户自定义尺寸），菜单栏常驻海鸥面板方便查看房间、静音状态或一键返回通话。**关闭主窗口会自动静音但通话继续**，最小化或隐藏窗口保留麦克风状态。
- **iOS / iPadOS 通话与音频细节**：iOS 登录页现已统一为简洁单栏布局（移除了旧版 iPad 专用双栏登录布局）。首次安装默认使用扬声器播放；**息屏、锁屏或切到其他应用不会自动闭麦**（不想被听到请先点「静音」）；遇到蜂窝来电、系统通话或被其他应用抢占麦克风时会自动离房；看视频或听音乐时支持房间语音混播。详见[音频调校与个人资料](/guide/audio-and-profile)。
- **iOS 真机自签名**：从源码安装到真机时，主应用与内嵌缩略图扩展 `cn.youzifeile.chirp.thumbnails` 必须使用同一个开发团队签名。

### Android 与 Chirp OSF 发布签名变更

- **发布架构与独立存储**：Debug 与 Release 包名均为 `cn.youzifeile.chirp.android`。**Release APK 仅包含 `arm64-v8a` 真机原生库**以显著缩减体积（仅 Debug 包额外附带 `x86_64` 供模拟器使用）。本机身份存于独立的 `LocalStorage` 命名空间与 Android Keystore 下，不迁移旧版 V5 身份。
- **统一采用 Chirp OSF 发布签名证书**：从 `2026.12.27`（构建 `6`）起，官方 Android Release 构建统一采用新的 **Chirp OSF** 发布证书，且安装版本号 `versionCode` 重置为 **`1`**：

| 证书核验项 | 官方发布证书公开信息 |
| --- | --- |
| **证书主体（Subject）** | `CN=Chirp OSF, OU=Free Communication Project, O=Chirp Open Source Foundation` |
| **有效期（UTC）** | `2026-12-27 13:36:34` 至 `2054-05-14 13:36:34` |
| **SHA-256 指纹** | `4A95315BCC32340741FA1E229002F484AAC14C3DAE1E799831D99F9DE3CD0700` |

::: danger 从旧签名开发包升级 Android 必须先备份再卸载
新版 APK 未附带旧开发证书的 APK v3 签名轮换证明，**无法直接覆盖安装早期签名版本的 APK**。卸载旧版本前，请务必确认你已妥善保存 `.chirpkey` 与 20 位恢复密码，或手头仍有另一台已登录设备可以为你配对授权！应用签名与 V6 站点根指纹、账号身份及设备证书相互独立，安装后仍须分别核对。
:::

- **隐私遮罩与权限**：最近任务切换缩略图保持品牌隐私遮罩；桌面与圆形入口已合并为同一份自适应图标；扫码、开麦、系统通话通知以及 API 37 局域网连接会按需申请权限。

### Windows

- **精简自包含安装程序**：Inno Setup 7 安装包（`Chirp-Windows-<版本>-x64-Setup.exe`）随包内置经校验的 `.NET 11.0.1+` 正式版自包含运行时与 Windows App SDK `2.7.2` 核心组件，默认安装到当前用户目录 `%LOCALAPPDATA%\Programs\Chirp`（无需管理员权限）。**安装程序已移除旧开发包的遗留 SDK 自动清理逻辑**，开发测试覆盖安装时建议使用干净目录。
- **托盘与窗口行为**：首次打开在工作区居中（目标 `1184 × 780 DIP`），关闭窗口默认静音并收起到托盘，通话或候场期间可从托盘菜单直接选择「返回房间」（保持麦克风原状态）。
- **独立数据目录与卸载提醒**：本版身份与本地状态隔离存放于 `%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\RoomSecurityV1` 与注册表 `HKCU\Software\cn.youzifeile.Chirp\Windows\RoomSecurityV1`（密钥容器 `identities.room-security-v1`，受 DPAPI 及可选 Windows Hello 保护）。**卸载程序会清理对应的 Windows Hello 密钥与本机身份库**，卸载前请务必确认 `.chirpkey` 与 20 位恢复密码已妥善备份，或手中还有另一台已登录设备。

## 安装完成后

拿到管理员给的 `chirp://connect` 连接码后，直接阅读[第一次通话](/guide/first-call)完成入站、注册与第一场端到端加密通话。
