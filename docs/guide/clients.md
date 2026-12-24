---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T22:16:00+08:00'
description: Chirp V6 四端原生客户端系统要求、最新源码版本、官方 Apple 商店分发计划、平台特性差异与安装说明。
---

# 客户端安装与支持平台

Chirp V6（协议 `protocol: 6`、`chirp-room-security-v1`、`chirp-voice-tree-v2`）全面采用后量子密码体系。**V5 客户端与更早期的 V6（`schema 101`）客户端均无法接入最新的 `schema 102` 服务端**（会在隧道首包 `POST /session/profile` 收到 `PROFILE_MISMATCH` 拒绝），请确保客户端与服务端处于同一代版本。

::: warning 没有网页版通话客户端
用浏览器访问部署好的 V6 站点域名（`https://your-domain`），看到的是静态的 [Coast 架构介绍与开发者留言页](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/home/index.html)。注册、登录、空间管理、房内核验与通话全部在原生客户端内完成，网页绝不会索要你的连接码、密码或恢复文件。
:::

## 支持平台与系统要求

四端共享同一套 Rust 后量子核心（[`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native)），底层协议、加密向量、`.chirpkey` v2 与 `.chirplog` 完全互通：

| 平台 | 最低系统与架构 | 界面与音频框架 | 当前源码版本 | 主要特性与说明 |
| --- | --- | --- | --- | --- |
| **macOS** | **macOS 27.0+** · Apple Silicon（`arm64`） | Swift 6 / SwiftUI · Apple 系统处理 + RNNoise `0.2` · LiveKit Swift `2.21.0` | `2026.12.23`（构建 `29`） | **V6 基准实现**；含菜单栏海鸥面板、自助删除账号、Mac App Store 签名打包与离线第三方许可浏览 |
| **iOS / iPadOS** | **iOS 27.0+** · `arm64`（iPhone / iPad） | Swift 6 / SwiftUI · Apple 系统处理 + RNNoise `0.2` · LiveKit Swift `2.21.0` | `2026.12.24`（构建 `2`） | **V6 基准实现**；与 Mac 统一登录/进度/账号页设计、后台静默恢复、生物识别重登与缩略图扩展 |
| **Android** | **Android 15+（API 35+）** · Release 仅 **`arm64-v8a`**（Debug 另含 `x86_64`） | Kotlin / Jetpack Compose Coast · Core-Telecom · LiveKit `2.31.0` + RNNoise | `2026.12.22`（`versionCode 51`） | 浮动底栏与琥珀色返回通话条、扫码优先登录（含反色二维码）、冷启动单次解锁自动登录、切换听筒/扬声器不断麦 |
| **Windows** | **Windows 10 1809（17763）+**（含 LTSC 2019）与 Windows 11 · `x64` | `.NET 11` WinUI 3 + Go 协议子进程 · WASAPI / 默认软件 Sonora AEC3 + AGC2 + RNNoise | `2026.12.21.2` | 独立 `RoomSecurityV1` 存储命名空间、任务栏悬停隐私遮罩、精简自包含安装器（含旧 SDK 清理） |

## 获取与安装方式

1. **GitHub Releases 预编译包**：访问 [YouZiFeiLe/Chirp Releases](https://github.com/YouZiFeiLe/Chirp/releases) 获取正式版本的客户端安装包并核对校验值。请注意：当前已发布的 [`2026.12.24.B1-alpha`](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.24.B1-alpha) 为 **Source Preview 源码预览版**，暂未附带客户端预编译包，四端完整安装包将在下一个正式 Release 一并发布。
2. **Apple 官方商店分发计划**：作者正在筹备由本人直接向 **Mac App Store** 与 **App Store** 免费上架 Apple 官方构建（不改变公开仓库 `AGPL-3.0-only` 协议，商店构建遵循 Apple Standard EULA，详情请参阅[隐私说明与官方商店分发](/privacy)）。
3. **从源码自行构建**：如需个人签名安装至 iPhone / iPad，或自行签名 Android APK / Windows 安装包，请按[各平台客户端构建](/development/clients)在本地编译。

## 各平台安装与运行细节

### macOS 与 iOS / iPadOS

- **入房默认请求开麦**：点击「加入房间」时默认请求开麦（建组途中可点「取消开麦」）；若未授予麦克风权限，系统会先弹出授权提示，拒绝后仍可只收听。
- **macOS 菜单栏与单实例**：Mac 端强制单实例运行，并在系统菜单栏常驻海鸥状态面板（快速查看当前房间、开麦状态、未读消息或一键静音/离房）。**关闭主窗口会自动静音，但通话仍会继续**，随时可从菜单栏唤回主窗或离开房间。
- **Mac 自助删除账号与隐私**：macOS 端「账号与设置」已提供自助删除账号入口，以及「关于 Chirp」、GitHub 仓库、隐私政策与离线可筛选的第三方开源许可页面。
- **iOS 真机自签名**：从源码安装到真机时，主应用与内嵌缩略图扩展 `cn.youzifeile.chirp.thumbnails` 必须使用同一个开发团队签名。

### Android

- **发布架构与独立存储**：Debug 与 Release 包名均为 `cn.youzifeile.chirp.android`。**Release APK 仅包含 `arm64-v8a` 真机原生库**以显著缩减体积（仅 Debug 包额外附带 `x86_64` 供模拟器使用）。本机身份存于独立的 `LocalStorage` 命名空间，不迁移旧版 V5 身份。
- **隐私遮罩与权限**：最近任务切换缩略图已修复为隐私遮罩；扫码、开麦、系统通话通知以及 API 37 局域网测试连接会按需申请权限。

### Windows

- **精简自包含安装程序**：Inno Setup 7 安装包（`Chirp-Windows-<版本>-x64-Setup.exe`）默认安装到当前用户目录 `%LOCALAPPDATA%\Programs\Chirp`，无需管理员权限，升级时还会依据 `retired-sdk.sha256` 自动清理已退役的旧版 Windows App SDK 文件。
- **独立数据目录与卸载提醒**：本版身份与本地状态隔离存放于 `%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\RoomSecurityV1` 与注册表 `HKCU\Software\cn.youzifeile.Chirp\Windows\RoomSecurityV1`（密钥容器 `identities.room-security-v1`，受 DPAPI 及可选 Windows Hello 保护）。**卸载程序会清理对应的 Windows Hello 密钥与本机身份库**，卸载前请务必确认 `.chirpkey` 与 20 位恢复密码已妥善备份，或手中还有另一台已登录设备。

## 安装完成后

拿到管理员给的 `chirp://connect` 连接码后，直接阅读[第一次通话](/guide/first-call)完成入站、注册与第一场端到端加密通话。
