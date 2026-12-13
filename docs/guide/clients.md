---
description: Chirp V6 四端原生客户端系统要求、当前适配与复测进度、版本兼容性及获取与安装说明。
---

# 客户端安装与支持平台

Chirp V6 是全面转向后量子密码体系的破坏性大版本。**所有 V5 客户端（含旧版浏览器注册入口）均无法接入 V6 服务端**，请确认下载或自行构建与目标 V6 站点配套的客户端版本。

::: warning 没有网页版通话客户端
访问部署好的 V6 站点域名（`https://your-domain`）只会看到一张静态的[中英文加入指南页面](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/home/index.html)。注册、登录、空间管理、好友核验与通话均在原生客户端内完成，网页不会向你索要连接码、密码或恢复文件。
:::

## 支持平台与系统要求

四端均由同一套 Rust 后量子核心（[`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native)）驱动，底层协议、加密向量、`.chirpkey` v2 与 `.chirplog` 完全互通：

| 平台 | 最低系统与架构 | 界面与音频框架 | 当前 V6 源码版本 | 当前适配与验证状态 |
| --- | --- | --- | --- | --- |
| **macOS** | **macOS 27.0+** · Apple Silicon（`arm64`） | Swift 6 / SwiftUI · Apple 系统处理 + RNNoise `0.2` · LiveKit Swift `2.21.0` | `2026.12.12`（构建 `7`） | **V6 基准参考实现**（全流程、宿主测试与隔离联调完备） |
| **iOS / iPadOS** | **iOS 27.0+** · `arm64`（iPhone / iPad） | Swift 6 / SwiftUI · Apple 系统处理 + RNNoise `0.2` · LiveKit Swift `2.21.0` | `2026.12.12`（构建 `7`） | **V6 基准参考实现**（含后台静默恢复、生物识别重登与缩略图扩展） |
| **Android** | **Android 15+（API 35+）** · `arm64-v8a` / `x86_64` | Kotlin / Jetpack Compose Material 3 · Core-Telecom · LiveKit `2.31.0` + RNNoise | `2026.12.12`（构建 `1` / `versionCode 26`） | **开发版已接入 V6**（已在 API 35 / 37 模拟器完成网关、SFU 与界面联调；真机声学与实机跨端互通见[复测清单](/development/testing)） |
| **Windows** | **Windows 10 1809（17763）+**（含 LTSC 2019）与 Windows 11 · `x64` | `.NET 11` WinUI 3 + Go 协议子进程 · WASAPI / Sonora AEC3 + AGC2 + RNNoise | `2026.12.13.1` | **开发版已接入 V6**（已在 Windows 11 构建并测试独立 EXE 安装包；LTSC 真机与 Apple 双端硬件复测进行中） |

## 获取与安装方式

1. **从 GitHub Releases 获取预编译包**：访问 [YouZiFeiLe/Chirp Releases](https://github.com/YouZiFeiLe/Chirp/releases)，核对版本号是否为对应的 V6 批次，并尽量核对发布页提供的校验信息。
2. **从源码自行构建**：对于希望自行签名安装到真机（尤其是 iPhone / iPad 需要个人 Apple Development 签名，或 Windows 需要自有 Authenticode 签名、Android 需要自有发布签名）的小组，可直接按照[各平台客户端构建](/development/clients)在本地编译打包。

## 各平台安装与权限提示

### macOS 与 iOS / iPadOS

- **权限按需申请**：静音加入房间不会请求麦克风权限；仅在你点击「开麦」或运行「本机麦克风测试」时请求麦克风权限（拒绝后仍可只收听）。扫码时会请求摄像头权限，也可以始终改用「从图片导入」读取二维码。
- **macOS 窗口与单实例**：Mac 端强制单实例运行；**关闭主窗口会自动静音，但通话仍会继续**，可通过菜单栏「通话」重新唤回或点「离开」彻底结束通话。
- **iOS 真机安装**：如使用个人开发团队从源码安装，主应用与内嵌缩略图扩展 `cn.youzifeile.chirp.thumbnails` 必须使用同一个开发团队签名。

### Android

- **包名与独立数据**：Debug 与 Release 包名均为 `cn.youzifeile.chirp.android`，V6 使用独立的本机身份存储，不会读取、迁移或降级兼容 V5 身份。
- **权限说明**：开麦、扫码、系统通话通知以及 API 37 环境下连接局域网测试站点会按需申请对应权限；默认 Release 构建不附带签名密钥，如从社区或管理员处获取 APK，请确认其来源与签名指纹一致。

### Windows

- **独立安装程序**：官方 Inno Setup 7 安装包（`Chirp-Windows-<版本>-x64-Setup.exe`）采用 Windows App SDK 自包含部署，默认安装至当前用户目录 `%LOCALAPPDATA%\Programs\Chirp`，无需管理员权限即可安装。
- **本地数据与卸载警告**：身份库与缓存位于 `%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\V6`（受当前 Windows 用户 DPAPI 及可选 Windows Hello 保护）。**卸载程序会清理对应的 Windows Hello 密钥与本机身份库**，卸载前请务必确认已妥善保存 `.chirpkey` 与密码，或已有另一台可登录的设备。

## 安装完成后

准备好管理员给的 `chirp://connect` 连接码后，继续阅读[第一次通话](/guide/first-call)完成入站、注册与首次互认。
