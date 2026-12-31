---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:19:59+08:00'
description: "从同一份源码构建 Apple、Android 和 Windows 客户端。区分本机开发、模拟器、签名安装包和商店包，定位构建产物与测试入口。"
---

# 构建客户端

只想安装 Chirp，请到[安装与更新](/guide/clients)。自己编译时，先取完整仓库，再做目标平台那一节。三端都依赖 [`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native)，单独复制一个客户端目录会缺文件。

[Mac、iPhone 和 iPad](#apple) · [Android](#android) · [Windows](#windows) · [跨端测试](/development/testing)

下面的命令固定到本页使用的提交。取到源码后，从仓库根目录执行各平台的命令。

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-dev &&
cd chirp-dev &&
git switch --detach 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7
```

**请在专用测试设备、模拟器或虚拟机里运行开发版，使用测试身份。** 另建源码目录不会隔离应用和本机账号。首次构建需要联网下载锁定的依赖。共享核心使用 [Rust 1.101.0](https://github.com/YouZiFeiLe/Chirp/blob/main/rust-toolchain.toml)。建议装好 rustup、Git、Python 3.12 或更新版本，并确认终端能运行 `cargo` 和 `patch`。

## Mac、iPhone 和 iPad {#apple}

在 Apple 芯片的 Mac 上使用完整的 Xcode。本页用 Xcode 27.3 核对，Swift 包声明工具版本 6.4，应用的最低系统版本是 27。先执行 `xcodebuild -version`，确认终端选中的是要用的 Xcode。

### 只改了共享逻辑，怎样最快验证？ {#swift}

请用未改签名的原始工程运行检查。Xcode 如果把你的团队写进了 `DEVELOPMENT_TEAM`，`check-project.py` 就会报错。把[个人签名设置](#signing)留在另一份开发副本里即可。
```sh
python3 Client/apple/Scripts/check-project.py
python3 -X utf8 Client/apple/Scripts/check-localizations.py
sh scripts/prepare-mls.sh --host-only
swift test --package-path Client/apple
```

前两条检查工程文件、界面翻译和错误提示。后两条为本机编译 Rust 库，再跑 [Swift 共享逻辑测试](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Package.swift)。`--host-only` 会把本地 XCFramework 换成只含 Mac 的版本。随后要运行 iOS 模拟器或真机，请先重新执行不带参数的 `sh scripts/prepare-mls.sh`。

### 打一个可以在本机检查的 Mac 包 {#mac-app}

```sh
bash scripts/package-apple.sh macos &&
codesign --verify --deep --strict Client/apple/dist/macos/Chirp.app
```

看到 `Packaged` 和本次输出路径再看验签结果。打包失败时，原位置可能还有上一次的应用。
不设置 `CHIRP_MACOS_TEAM_ID` 时，[打包脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/package-apple.sh)使用本地临时签名，并移除需要团队授权的钥匙串访问组。它不负责安装、上传或公证。检查签名成功也不能说明别人的 Mac 会接受这个包。测试钥匙串共享时请使用自己的开发团队。

想在 Xcode 中调试，先准备依赖再打开工程。打包脚本已经做过前三步，如果没有切换依赖版本，可以直接打开。

```sh
python3 scripts/prepare-livekit-swift.py
python3 scripts/prepare-rnnoise.py
sh scripts/prepare-mls.sh
open Client/apple/Chirp.xcodeproj
```

- [LiveKit 准备脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py)为锁定的 Swift SDK 2.21.0 加入 Chirp 的信令和语音改动。换成未处理的上游包会缺少这些接口。
- [RNNoise 脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-rnnoise.py)校验源码和降噪模型。[MLS 脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-mls.sh)生成 Mac、iOS 真机和 iOS 模拟器三个 arm64 目标。
- Xcode 中选 `Chirp-macOS` 或 `Chirp-iOS`，再选运行设备。用模拟器检查排版和操作。来电、锁屏和蓝牙需要在真机上检查。

### iOS 开发签名和 Mac 商店包 {#signing}

在 Xcode 给 iOS 主应用和 `ChirpThumbnails` 扩展选择同一个开发团队。若原有标识无法用于你的团队，在开发副本中为主应用选择可用的 Bundle ID，并使用它加上 `.thumbnails` 作为扩展的标识。只改团队变量不会更换标识。请保留一份原始工程供项目的商店脚本使用，该脚本会核对原应用标识。

用终端打 iOS 包时，把环境变量 `CHIRP_IOS_TEAM_ID` 设为自己的团队 ID。脚本在指定开发团队后会允许 Xcode 更新描述文件并注册开发设备。需要指定设备时，再设置 `CHIRP_IOS_DEVICE_ID`。

```sh
bash scripts/package-apple.sh ios
```

| 传给 `bash scripts/package-apple.sh` 的参数 | 得到什么 |
| --- | --- |
| `ios` | `Client/apple/dist/ios/Chirp.app`，开发签名的真机应用 |
| `macos` | `Client/apple/dist/macos/Chirp.app` |
| `both` | 先 iOS 后 Mac，生成上述两个应用，仍需 iOS 团队 ID |
| `macos-lldb` | `.build/macos-lldb/Chirp.app`，供调试器使用 |
| `macos-store` | [商店归档脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/package-macos-store.py)导出 `Client/apple/dist/macos-store/Chirp.pkg`，需要 Apple Distribution 私钥和匹配的安装包分发签名身份。多个团队时设置 `CHIRP_MACOS_TEAM_ID` |

官网 Mac 包包含[检查更新](/clients/apple#updates)。[商店渠道配置](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/macOS/Distribution.xcconfig)排除了这套入口。要分发应用，另读[仓库的 Apple 分发说明](https://github.com/YouZiFeiLe/Chirp/blob/main/APP_STORE_DISTRIBUTION.md)。

依赖齐备后，若改动涉及具体模块，可分别跑下面几组测试。某一组失败，循环就会停止，先看该组输出。

```sh
for package in MLS Audio Voice MediaChecks; do
  swift test --package-path "Client/apple/$package" || break
done
```

## Android {#android}

先在仓库根目录做一次不需要 Android SDK 的检查。它会核对资源、权限声明、跨端接口和打包素材。这个脚本会用到 Python 3.11 加入标准库的 `tomllib`。

```sh
python3 scripts/check-android.py
```

Windows PowerShell 使用 `python`，构建脚本在 Windows 上也会调用这个名称。

```powershell
python -X utf8 scripts/check-android.py
```

构建 APK 还要准备下面的工具。请确认 `JAVA_HOME` 和 `ANDROID_HOME` 指向正确的 JDK 与 SDK。用仓库自带的 Gradle Wrapper，避免本机全局版本抢先运行。

| 工具 | 这份源码的选择 |
| --- | --- |
| [Gradle Wrapper](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/wrapper/gradle-wrapper.properties)、[守护进程](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/gradle-daemon-jvm.properties) | Gradle 9.9.4，JDK 27。编译目标为 Java 17 |
| [构建插件](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/libs.versions.toml) | AGP 9.5.3、Kotlin 2.5.0 |
| [应用与原生构建](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts) | 编译 SDK 37.2、Build Tools 37.0.0、NDK 30.0.16248370、CMake 4.4.5。目标 API 37，最低 API 35 |
| [Rust 目标](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/cpp/CMakeLists.txt) | `aarch64-linux-android`，完整 Debug 另需 `x86_64-linux-android` |

下面两组选一组。在 macOS 或 Linux 终端执行

```sh
cd Client/android
./gradlew --no-daemon "-PchirpSigningProperties=" \
  :app:assembleDebug :app:testDebugUnitTest
./gradlew --no-daemon "-PchirpSigningProperties=" \
  :app:assembleRelease
```

在 Windows PowerShell 执行

```powershell
cd Client/android
.\gradlew.bat --no-daemon "-PchirpSigningProperties=" `
  :app:assembleDebug :app:testDebugUnitTest
.\gradlew.bat --no-daemon "-PchirpSigningProperties=" `
  :app:assembleRelease
```

显式传入空的签名配置，避免意外使用本机发布配置。两种包的应用 ID 相同。**请勿直接覆盖日常使用的客户端**，尤其别为了换签名卸载唯一能登录的设备上的应用。[签名和版本冲突怎么处理](/clients/android#update)

| 构建 | `Client/android/app/build/outputs/apk/` 下的产物 |
| --- | --- |
| Debug | `debug/app-debug.apk`，含 arm64-v8a 和 x86_64，可用于隔离测试机与对应的模拟器 |
| Release | `release/app-release-unsigned.apk`，仅 arm64-v8a。这个文件还没有签名，不能直接安装 |

### 核对打包内容 {#apk}

如果还在构建时的 `Client/android` 目录，先执行一次 `cd ../..` 回到仓库根目录。按你手里的包和使用的终端，选下面的一段运行。

**Debug · macOS / Linux**

```sh
python3 scripts/check-android.py --apk \
  Client/android/app/build/outputs/apk/debug/app-debug.apk
```

**Debug · Windows PowerShell**

```powershell
python -X utf8 scripts/check-android.py --apk `
  Client/android/app/build/outputs/apk/debug/app-debug.apk
```

**Release · macOS / Linux**

```sh
python3 scripts/check-android.py --release-apk \
  Client/android/app/build/outputs/apk/release/app-release-unsigned.apk
```

**Release · Windows PowerShell**

```powershell
python -X utf8 scripts/check-android.py --release-apk `
  Client/android/app/build/outputs/apk/release/app-release-unsigned.apk
```

[检查脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/check-android.py)会比对图像、提示音、许可文件和原生库布局。若看到 `modified packaged license`，先确认比较的是同一份源码和产物，再查看它点名的文件。它按字节比较，Windows 的 CRLF 和 Unix 的 LF 也会造成差异。核对正文和依赖版本，别跳过检查。

**签名该和谁比？** 自己编译的 Debug 包用本机的调试证书。上面的 Release 包还没签名，签名后要和你自己的发布证书比对。只有从官网下载的包才需要核对[官方签名指纹](/guide/clients#android)。

## Windows {#windows}

应用运行在 Windows 10 1809（17763）及以上的 x64 电脑上。编译环境要求更高。先在仓库根目录做静态检查，跨文件检查本身只用 Python 标准库。

```powershell
python -X utf8 Client/windows/scripts/Check-Static.py
```

在 Windows 上准备 PowerShell 7.4 或更新版本、Python 3.11 以上、Git、[Go 1.27.5](https://github.com/YouZiFeiLe/Chirp/blob/main/go.mod)、[.NET 11 SDK](https://github.com/YouZiFeiLe/Chirp/blob/main/global.json)（从 11.0.101 起的 11.0 正式版）、Windows SDK 和 Visual Studio x64 C++ 生成工具。项目目标是 `net11.0-windows10.0.26100.0`。Windows 的 [Rust 配置](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/rust-toolchain.toml)使用 `x86_64-pc-windows-msvc`。

```powershell
dotnet run --project Client/windows/tests/CoreChecks/CoreChecks.csproj -c Release
pwsh -NoProfile -File Client/windows/scripts/Build-Native.ps1 -Test
dotnet run --project Client/windows/tests/DesktopBehavior.csproj -c Release
dotnet build Client/windows/Chirp/Chirp.csproj -c Debug -p:Platform=x64
```

按顺序检查核心逻辑、原生音频和 Go 引擎、桌面交互，再构建 WinUI。某一步失败时先解决该步的错误。[原生构建脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Native.ps1)在 `.build/winui-native` 里准备运行所需的组件。只复制 `Chirp.exe` 会缺少协议进程和动态库。

### 制作独立安装包 {#installer}

安装 Inno Setup 7，让终端能找到 `ISCC.exe`。不在 PATH 里时，可用环境变量 `CHIRP_ISCC` 指定编译器的完整路径。

```powershell
pwsh -NoProfile -File Client/windows/scripts/Build-Installer.ps1
```

[安装包脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Installer.ps1)把安装程序放在 `.build/releases`。这份源码的文件名是 `Chirp-Windows-2027.1.1.1-x64-Setup.exe`。在干净的测试环境里检查安装、[托盘与关麦](/clients/windows#tray)、更新和卸载，再做[跨端通话测试](/development/testing)。
