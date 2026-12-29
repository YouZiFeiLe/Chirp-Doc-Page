---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: 从源码准备和构建 Chirp V6 Apple（macOS / iOS）、Android 与 Windows 三大原生客户端，含共享 Rust MLS、RNNoise、LiveKit 补丁维护与安装包打包。
---

# 各平台客户端构建

Chirp V6 的三个原生客户端共享位于 [`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native) 的同一份 Rust 后量子核心（Rust `1.101.0`），并各自通过校验 SHA-256 的准备脚本构建定制 LiveKit SDK 与降噪依赖。

## 一、Apple（macOS / iOS 27+）

**环境要求**：Apple Silicon Mac、Xcode 27（Swift tools 6.4）、iOS / macOS 27 SDK、Python `3.12+`、Rust `1.101.0`（含 Apple 目标切片）。关键依赖锁定在 SwiftNIO `2.106.1`、`swift-nio-http2 1.47.0`、`swift-collections 1.7.8`、`swift-system 1.9.1`、LiveKit Swift `2.21.0`、**LiveKit FFI `0.20.0`**、WebRTC `150.7871.10` 与 `nanopb 0.4.9.3`。

### 1. 准备三项原生依赖

在源码仓库根目录依次运行：

```sh
# 1. 构建共享 Rust 后量子核心 XCFramework（仅测 macOS 可加 --host-only）
sh scripts/prepare-mls.sh

# 2. 拉取并校验 LiveKit Swift 2.21.0 + FFI 0.20.0 + WebRTC 150.7871.10，打入补丁
python3 scripts/prepare-livekit-swift.py

# 3. 准备固定模型版本的 RNNoise 0.2
python3 scripts/prepare-rnnoise.py
```

::: warning 修改补丁或桥接代码后务必重新准备 SDK
`Client/apple/Patches/*`、`AdmittedSignal.swift`、`EncodedAudio.swift` 与 `ChirpVoiceReceiver.mm` 会在准备阶段被**复制进** `Client/apple/Vendor/client-sdk-swift-2.21.0`。仅清理 Xcode DerivedData 不会生效，修改上述文件后必须重新运行 `python3 scripts/prepare-livekit-swift.py`；修改 `Client/apple/MLS/native` 后必须重新运行 `sh scripts/prepare-mls.sh`。
:::

### 2. 工程检查、本地化与 SwiftPM 测试

```sh
python3 Client/apple/Scripts/check-project.py
python3 -X utf8 Client/apple/Scripts/check-localizations.py
swift test --package-path Client/apple --no-parallel

# 依次验证 4 个底层子包（MLS / Audio / Voice / MediaChecks）
for p in Client/apple/MLS Client/apple/Audio Client/apple/Voice Client/apple/MediaChecks; do
  swift test --package-path "$p"
done

# 单独冷启动验证独立音频采集（需允许测试机麦克风权限）
CHIRP_AUDIO_CAPTURE_CHECK=1 swift test --package-path Client/apple/MediaChecks --filter StandaloneAudioCaptureTests

# 可选：线程竞争与地址消毒器检查
swift test --package-path Client/apple --scratch-path .build/swift-core-tsan --sanitize thread
swift test --package-path Client/apple/Audio --scratch-path .build/audio-asan --sanitize address
```

打开 `Client/apple/Chirp.xcodeproj` 即可构建运行 macOS / iOS 应用及两端宿主测试。打包分发可使用 [`scripts/package-apple.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/package-apple.sh)：

```sh
# 同时打包 macOS 与 iOS 发布产物
sh scripts/package-apple.sh both

# 打包 Mac App Store 审核提交包（调用 scripts/package-macos-store.py 与无代码资源包签名脚本）
sh scripts/package-apple.sh macos-store
```

若重新导入 Salt / Coast 图标原稿，可运行 `python3 scripts/export-apple-icons.py <图标包.zip>` 后再执行 `check-project.py`。

## 二、Android（Android 15+ / API 35–37）

**环境要求**：完整仓库目录结构（Gradle `prepareTide` 会从 Apple / Windows 资源目录打包共享全景与艺术图）、`JDK 27`（字节码目标 17）、Gradle Wrapper **`9.9.4`**（修复 GHSA-882j-w269-vr32）、AGP `9.5.3`、**Kotlin `2.5.0`**、Compose BOM `2026.12.00`、Android SDK `compileSdk 37.2` / `targetSdk 37`、`NDK 30.0.16248370`、**`CMake 4.4.5`**、Python 3、Git、`patch`、Rust `1.101.0`（安装 `aarch64-linux-android` 与 `x86_64-linux-android` 目标）。媒体层锁定 **LiveKit Android `2.32.0`**、WebRTC `150.7871.10` 与 LiveKit FFI **`0.20.0`**。

```sh
cd Client/android

# Debug 构建（同时打入 arm64-v8a 与 x86_64 以支持模拟器）
./gradlew :app:assembleDebug

# Release 构建（仅打包 arm64-v8a 真机原生库以大幅减小体积）
./gradlew :app:assembleRelease

# 单元测试、仪器测试与仓库根目录一键检查脚本
./gradlew :app:testDebugUnitTest
./gradlew :app:connectedDebugAndroidTest
python3 ../../scripts/check-android.py
```

- Debug 与 Release 应用 ID 均为 `cn.youzifeile.chirp.android`。默认 Release **未签名**且仅含 `arm64-v8a`；显式配置本机签名材料构建正式发布包时，Gradle 会核验 **Chirp OSF** 发布签名证书指纹（切勿将私钥或口令提交进仓库）。
- 升级 Android 侧 WebRTC / LiveKit 时，务必同时核对 [`livekit-2.32.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.32.0.patch) 与 `voice_receiver.cpp` 在 `arm64-v8a`、`x86_64` 两种 ABI 下的 C++ 虚表布局。

## 三、Windows（Windows 10 1809+ / Win11 x64）

**环境要求**：**`.NET 11 SDK 11.0.101+`**（仓库根 [`global.json`](https://github.com/YouZiFeiLe/Chirp/blob/main/global.json) 与 `Use-DevTools.ps1` 配合 Python `3.15.3`、PowerShell `7.7.1`）、Windows SDK `10.0.26100.0`、Windows App SDK **`2.7.2`**（WinUIAnalyzer `0.9.0`、WebView2 `1.0.4443.33`、NAudio.Wasapi `3.4.0`、QRCoder `1.10.0`）、Visual Studio `x64` C++ 生成工具、Git、Go `1.27.5`、Rust MSVC 工具链（`1.101.0`）以及打包所需的 **Inno Setup 7**。

在源码仓库根目录按顺序执行静态检查、原生 DLL 构建与测试、桌面行为测试和 WinUI 构建：

```powershell
python -X utf8 Client/windows/scripts/Check-Static.py
dotnet run --project Client/windows/tests/CoreChecks/CoreChecks.csproj -c Release
pwsh -NoProfile -File Client/windows/scripts/Build-Native.ps1 -Test
dotnet run --project Client/windows/tests/DesktopBehavior.csproj -c Release
dotnet build Client/windows/Chirp/Chirp.csproj -c Debug -p:Platform=x64
```

- `Build-Native.ps1 -Test` 会调用 [`Prepare-LiveKit.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py)（附校验清单 `dtls.sum`）在 `.build/winui-native` 下构建私有 LiveKit Go 覆盖层并集成 **Pion DTLS `v4.0.4`**（优先 `X25519MLKEM768`），同时编译 `Chirp.RNNoise.dll`、`chirp_mls_native.dll`、`chirp_windows_audio.dll`（Sonora AEC3 + AGC2）与 `Chirp.Protocol.exe` 并运行 C# ↔ Go 管道用例。
- 打包精简自包含安装程序（输出至 `.build/releases/Chirp-Windows-<版本>-x64-Setup.exe`，自动收集 MSVC x64 CRT，并通过 [`Check-Payload.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Check-Payload.py) 核验内嵌 **`.NET 11.0.1+`** 运行时与 PE 导出；历史 `retired-sdk` 清理清单现已退场）：

```powershell
pwsh -NoProfile -File Client/windows/scripts/Build-Installer.ps1
```

安装完成后可运行 `Client/windows/tests/Test-Installation.ps1` 执行只读安装验收（核对版本、图标、快捷方式与 `chirp:` 协议注册）。

---

**参考源码**：[`Client/apple/Package.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Package.swift) · [`scripts/prepare-mls.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-mls.sh) · [`scripts/prepare-livekit-swift.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) · [`Client/android/app/build.gradle.kts`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts) · [`Client/windows/scripts/Build-Native.ps1`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Native.ps1) · [`Client/windows/scripts/Build-Installer.ps1`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Installer.ps1)
