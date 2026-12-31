---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "从同一份源码检出构建 Apple、Android 和 Windows 客户端，厘清开发签名、未签名 APK 与商店归档的区别，快速定位各端产物与测试命令。"
---

# 构建客户端

如果只是想安装使用 Chirp，请直接前往[安装与更新](/guide/clients)。准备自己编译的话，先拉取完整仓库，再跳到目标平台对应的章节——三个平台都直接依赖 [`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native)，只拷出单个客户端目录会缺文件。

[Mac、iPhone 和 iPad](#apple) · [Android](#android) · [Windows](#windows) · [跨端测试](/development/testing)

先检出本页验证过的固定提交，随后从仓库根目录执行各平台的命令（脚本需要切换目录时会明确标出）：

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-dev &&
cd chirp-dev &&
git switch --detach 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7
```

**务必在专用测试设备、模拟器或虚拟机里运行开发版，并使用独立测试身份。** 另建源码目录并不会隔离已安装的应用或本机账号数据。首次构建需要联网下载锁定的依赖；共享核心使用 [Rust 1.101.0](https://github.com/YouZiFeiLe/Chirp/blob/main/rust-toolchain.toml)，请提前装好 rustup、Git 以及 Python 3.12 或更新版本，并确认终端里可以直接调用 `cargo` 和 `patch`。

## Mac、iPhone 和 iPad {#apple}

构建 Apple 客户端需要一台 Apple 芯片 Mac 并安装完整版 Xcode。本页步骤在 Xcode 27.3 上核对通过，Swift 包声明工具版本 6.4，应用最低目标系统版本为 27。动手前先跑一次 `xcodebuild -version`，确认终端当前选中的正是目标 Xcode。

### 只改了共享逻辑，怎样最快验证？ {#swift}

请在未改动签名的干净工程副本里运行静态检查——一旦 Xcode 把你的团队 ID 写进了 `DEVELOPMENT_TEAM`，`check-project.py` 就会报错拦截。需要调试[个人签名设置](#signing)时，另开一份开发副本更省心。

```sh
python3 Client/apple/Scripts/check-project.py
python3 -X utf8 Client/apple/Scripts/check-localizations.py
sh scripts/prepare-mls.sh --host-only
swift test --package-path Client/apple
```

前两条负责校验工程文件结构、界面多语言翻译和错误提示文案，后两条则为当前 Mac 编译 Rust 原生库并跑通 [Swift 共享逻辑测试](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Package.swift)。注意 `--host-only` 会把本地 XCFramework 替换成只含 Mac 架构的版本；如果随后要切去运行 iOS 模拟器或真机，记得重新跑一遍不带参数的 `sh scripts/prepare-mls.sh`。

### 打一个可以在本机检查的 Mac 包 {#mac-app}

```sh
bash scripts/package-apple.sh macos &&
codesign --verify --deep --strict Client/apple/dist/macos/Chirp.app
```

先确认终端打印出了 `Packaged` 以及本次输出路径，再去读验签结果——一旦打包半路失败，原路径里留着的可能是上一次生成的旧应用。
在未设置 `CHIRP_MACOS_TEAM_ID` 时，[打包脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/package-apple.sh)会使用本地临时签名，同时剥离需要团队授权的钥匙串访问组。它只负责打包，不负责安装、上传或公证，本机验签通过也不意味着别人的 Mac 会放行这个包。要实测钥匙串共享行为，请填上自己的开发团队 ID。

想在 Xcode 里断点调试，先准备好三份依赖再打开工程（如果刚跑过打包脚本且没有切换过依赖版本，可以直接跳过前三步打开工程）：

```sh
python3 scripts/prepare-livekit-swift.py
python3 scripts/prepare-rnnoise.py
sh scripts/prepare-mls.sh
open Client/apple/Chirp.xcodeproj
```

- [LiveKit 准备脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py)会为锁定的 Swift SDK 2.21.0 打入 Chirp 专用的信令与语音帧补丁，直接换用未打补丁的上游包会缺少对应接口。
- [RNNoise 脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-rnnoise.py)负责校验降噪源码与模型，[MLS 脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-mls.sh)则一次产出 Mac、iOS 真机和 iOS 模拟器三个 arm64 目标。
- 在 Xcode 里选中 `Chirp-macOS` 或 `Chirp-iOS` 以及运行目标。模拟器足够验证排版与交互，但来电打断、锁屏保活与蓝牙切换仍须上真机实测。

### iOS 开发签名和 Mac 商店包 {#signing}

在 Xcode 中为 iOS 主应用和 `ChirpThumbnails` 扩展指定同一个开发团队。如果原 Bundle ID 无法在你的团队下注册，请在开发副本里为主应用换成可用的 Bundle ID，并给扩展设为该 ID 加上 `.thumbnails`——单改团队变量并不会自动替换标识。另外务必保留一份未改动的原始工程，商店归档脚本会严格校验原应用标识。

要在终端里直接打 iOS 真机包，将环境变量 `CHIRP_IOS_TEAM_ID` 设为你的开发团队 ID（指定团队后脚本会允许 Xcode 自动更新描述文件并注册开发设备）；需要定向指定某台设备时，再补上 `CHIRP_IOS_DEVICE_ID`：

```sh
bash scripts/package-apple.sh ios
```

| 传给 `bash scripts/package-apple.sh` 的参数 | 产出什么 |
| --- | --- |
| `ios` | `Client/apple/dist/ios/Chirp.app`，带开发签名的真机应用 |
| `macos` | `Client/apple/dist/macos/Chirp.app` |
| `both` | 先打 iOS 再打 Mac，同时产出上述两份应用，仍需提供 iOS 团队 ID |
| `macos-lldb` | `.build/macos-lldb/Chirp.app`，供调试器挂载使用 |
| `macos-store` | 由[商店归档脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/package-macos-store.py)导出 `Client/apple/dist/macos-store/Chirp.pkg`，需备齐 Apple Distribution 私钥及匹配的安装包分发签名身份；账号下有多个团队时通过 `CHIRP_MACOS_TEAM_ID` 指定 |

官网直出 Mac 包内建了[检查更新](/clients/apple#updates)，而[商店渠道配置](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/macOS/Distribution.xcconfig)会主动排除这套入口。如果准备对外分发应用，请另行阅读[仓库的 Apple 分发说明](https://github.com/YouZiFeiLe/Chirp/blob/main/APP_STORE_DISTRIBUTION.md)。

依赖就位后，如果改动落在某个具体子模块里，可以直接跑下面这组循环测试——哪一组失败循环就立刻停下，方便第一时间定位报错：

```sh
for package in MLS Audio Voice MediaChecks; do
  swift test --package-path "Client/apple/$package" || break
done
```

## Android {#android}

先在仓库根目录跑一次不依赖 Android SDK 的静态校验，它会一次性检查资源文件、权限声明、跨端接口与打包素材（脚本用到了 Python 3.11 起纳入标准库的 `tomllib`）：

```sh
python3 scripts/check-android.py
```

在 Windows PowerShell 下命令名为 `python`，Windows 平台的构建脚本同样会调用这个名称：

```powershell
python -X utf8 scripts/check-android.py
```

要编译 APK，还需要确认 `JAVA_HOME` 和 `ANDROID_HOME` 指向了正确的 JDK 与 SDK，并始终使用仓库自带的 Gradle Wrapper，避免本机全局安装的 Gradle 抢先接管。

| 工具 | 这份源码锁定的版本 |
| --- | --- |
| [Gradle Wrapper](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/wrapper/gradle-wrapper.properties)、[守护进程](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/gradle-daemon-jvm.properties) | Gradle 9.9.4、JDK 27，字节码编译目标为 Java 17 |
| [构建插件](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/libs.versions.toml) | AGP 9.5.3、Kotlin 2.5.0 |
| [应用与原生构建](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts) | 编译 SDK 37.2、Build Tools 37.0.0、NDK 30.0.16248370、CMake 4.4.5；目标 API 37，最低 API 35 |
| [Rust 目标](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/cpp/CMakeLists.txt) | `aarch64-linux-android`，完整 Debug 另需 `x86_64-linux-android` |

按你的操作系统任选下面一组执行。在 macOS 或 Linux 终端：

```sh
cd Client/android
./gradlew --no-daemon "-PchirpSigningProperties=" \
  :app:assembleDebug :app:testDebugUnitTest
./gradlew --no-daemon "-PchirpSigningProperties=" \
  :app:assembleRelease
```

在 Windows PowerShell：

```powershell
cd Client/android
.\gradlew.bat --no-daemon "-PchirpSigningProperties=" `
  :app:assembleDebug :app:testDebugUnitTest
.\gradlew.bat --no-daemon "-PchirpSigningProperties=" `
  :app:assembleRelease
```

命令里显式传入空的签名属性，是为了防止构建不小心读到本机配置好的发布签名。由于 Debug 和 Release 使用相同的应用 ID，**千万不要把自编测试包直接装在日常主力机上**，更不要为了解决签名冲突去卸载唯一能登录的设备上的应用。[遇到签名与版本冲突怎么处理](/clients/android#update)

| 构建类型 | `Client/android/app/build/outputs/apk/` 下的产物 |
| --- | --- |
| Debug | `debug/app-debug.apk`，包含 arm64-v8a 与 x86_64，适用于隔离测试机或对应架构的模拟器 |
| Release | `release/app-release-unsigned.apk`，仅包含 arm64-v8a，尚未签名，无法直接安装 |

### 核对打包内容 {#apk}

如果刚才停留在 `Client/android` 目录，先执行一次 `cd ../..` 回到仓库根目录，再根据产物类型和终端选择对应的校验命令。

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

[检查脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/check-android.py)会逐项核对图像素材、提示音、第三方许可文件与原生库布局。要是遇到 `modified packaged license` 报错，先确认对比的源码与产物出自同一提交，再去检查它点名的文件——因为脚本按字节比对，Windows 的 CRLF 与 Unix 的 LF 换行差异同样会被抓出来。请老实核对许可正文与依赖版本，切勿跳过校验。

**签名指纹该和谁比对？** 自己编译的 Debug 包用的是本机调试证书；上面的 Release 包还未签名，签名后应与你自己的发布证书核对。只有从官网下载的正式包才需要对照[官方签名指纹](/guide/clients#android)。

## Windows {#windows}

Windows 客户端可运行在 Windows 10 1809（17763）及以上的 x64 电脑上，但编译环境的要求更高。先在仓库根目录跑一遍静态检查——跨文件校验本身只依赖 Python 标准库：

```powershell
python -X utf8 Client/windows/scripts/Check-Static.py
```

在 Windows 上备齐 PowerShell 7.4 或更新版本、Python 3.11 以上、Git、[Go 1.27.5](https://github.com/YouZiFeiLe/Chirp/blob/main/go.mod)、[.NET 11 SDK](https://github.com/YouZiFeiLe/Chirp/blob/main/global.json)（从 11.0.101 起的 11.0 正式版）、Windows SDK 以及 Visual Studio x64 C++ 生成工具。项目目标框架为 `net11.0-windows10.0.26100.0`，Windows 的 [Rust 工具链配置](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/rust-toolchain.toml)使用 `x86_64-pc-windows-msvc`。

```powershell
dotnet run --project Client/windows/tests/CoreChecks/CoreChecks.csproj -c Release
pwsh -NoProfile -File Client/windows/scripts/Build-Native.ps1 -Test
dotnet run --project Client/windows/tests/DesktopBehavior.csproj -c Release
dotnet build Client/windows/Chirp/Chirp.csproj -c Debug -p:Platform=x64
```

这四步按从底层到界面的顺序依次验证核心逻辑、原生音频与 Go 引擎、桌面交互行为，最后编译 WinUI 主工程；哪一步报错就先修哪一步。[原生构建脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Native.ps1)会把运行必需的组件整理到 `.build/winui-native` 下——单独把 `Chirp.exe` 拷走会缺少后台协议进程和动态库，无法正常工作。

### 制作独立安装包 {#installer}

安装 Inno Setup 7 并确保终端能找到 `ISCC.exe`；如果没有加入 PATH，可以通过环境变量 `CHIRP_ISCC` 指定编译器的完整路径。

```powershell
pwsh -NoProfile -File Client/windows/scripts/Build-Installer.ps1
```

[安装包脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Installer.ps1)会把产物输出到 `.build/releases`，本页对应提交生成的文件名是 `Chirp-Windows-2027.1.1.1-x64-Setup.exe`。在干净的测试机上走完安装、[托盘与关麦](/clients/windows#tray)、覆盖更新与卸载全流程，再进入[跨端通话测试](/development/testing)。
