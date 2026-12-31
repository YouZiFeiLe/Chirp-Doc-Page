---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:19:59+08:00'
description: "Build the Apple, Android and Windows clients from the same checkout. Find artifacts and distinguish development signing, unsigned APKs and store packages."
---

# Build the apps

To install Chirp, see [Install and update](/en/guide/clients). To build it yourself, start with the full repository and follow the section for your platform. All three clients need [`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native). Copying one platform’s directory leaves out shared files.

[Mac, iPhone and iPad](#apple) · [Android](#android) · [Windows](#windows) · [Interop tests](/en/development/testing)

Check out the revision used for this guide. Start the remaining commands at the repository root unless a command changes directories.

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-dev &&
cd chirp-dev &&
git switch --detach 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7
```

**Run development builds on a dedicated test device, emulator or VM with a test identity.** A separate source checkout doesn’t isolate installed apps or accounts. The first build downloads pinned dependencies. The shared core uses [Rust 1.101.0](https://github.com/YouZiFeiLe/Chirp/blob/main/rust-toolchain.toml). Install rustup, Git and preferably Python 3.12 or later. Make sure `cargo` and `patch` are available.

## Mac, iPhone and iPad {#apple}

Use the full Xcode installation on an Apple silicon Mac. This guide was checked with Xcode 27.3. The Swift packages specify tools version 6.4 and the apps target OS version 27 or later. Check `xcodebuild -version` to see which Xcode your shell uses.

### Checking a change to shared logic {#swift}

Run the project check in an unmodified copy. If Xcode saved your team in `DEVELOPMENT_TEAM`, `check-project.py` will reject that project. Keep [personal signing changes](#signing) in a separate development copy.
```sh
python3 Client/apple/Scripts/check-project.py
python3 -X utf8 Client/apple/Scripts/check-localizations.py
sh scripts/prepare-mls.sh --host-only
swift test --package-path Client/apple
```

The first two commands check the project, interface translations and error messages. The next two build the native library for your Mac and run the [shared Swift tests](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Package.swift). The `--host-only` option replaces the local XCFramework with a Mac-only build. Run `sh scripts/prepare-mls.sh` without that option before switching to iOS or the simulator.

### Package the Mac app locally {#mac-app}

```sh
bash scripts/package-apple.sh macos &&
codesign --verify --deep --strict Client/apple/dist/macos/Chirp.app
```

Look for `Packaged` and the output path before reading the signature check. If packaging failed, the previous app may still be there.
With `CHIRP_MACOS_TEAM_ID` unset, the [packaging script](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/package-apple.sh) uses an ad hoc signature and removes the team-scoped keychain access group. It doesn’t install, upload or notarize the app. A passing signature check won’t tell you whether another Mac will accept it. Use your own development team to test keychain sharing.

To debug in Xcode, prepare the dependencies before opening the project. The packaging script already runs the first three steps, so you can go straight to the last one if the dependencies haven’t changed.

```sh
python3 scripts/prepare-livekit-swift.py
python3 scripts/prepare-rnnoise.py
sh scripts/prepare-mls.sh
open Client/apple/Chirp.xcodeproj
```

- The [LiveKit preparation script](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) adds Chirp’s signaling and audio changes to Swift SDK 2.21.0. The upstream package alone lacks those interfaces.
- The [RNNoise script](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-rnnoise.py) checks the source and noise suppression model. The [MLS script](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-mls.sh) builds three arm64 targets for Mac, iOS devices and the iOS simulator.
- In Xcode, select `Chirp-macOS` or `Chirp-iOS` and a destination. Use the simulator to check layout and interaction. Test phone calls, locking the device and Bluetooth on hardware.

### iOS development signing and the Mac store package {#signing}

Choose the same development team for the iOS app and its `ChirpThumbnails` extension in Xcode. If your team can’t use the original identifiers, set an available bundle ID for the app in your development copy and append `.thumbnails` to it for the extension. The team variable alone won’t change identifiers. Keep an unmodified project for the Mac store script, which checks the project’s original app ID.

For an iOS build in the terminal, set `CHIRP_IOS_TEAM_ID` to your own team ID. With a team specified, the script allows Xcode to update provisioning and register development devices. Set `CHIRP_IOS_DEVICE_ID` to select a particular device.

```sh
bash scripts/package-apple.sh ios
```

| Argument to `bash scripts/package-apple.sh` | Output |
| --- | --- |
| `ios` | `Client/apple/dist/ios/Chirp.app`, development-signed for a device |
| `macos` | `Client/apple/dist/macos/Chirp.app` |
| `both` | iOS first, then Mac. Creates both apps above and requires an iOS team ID |
| `macos-lldb` | `.build/macos-lldb/Chirp.app` for debugging |
| `macos-store` | The [store archive script](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/package-macos-store.py) exports `Client/apple/dist/macos-store/Chirp.pkg`. Provide an Apple Distribution identity with its private key and a matching installer distribution identity. For multiple teams, set `CHIRP_MACOS_TEAM_ID` |

The direct Mac build includes [update checks](/en/clients/apple#updates). The [store configuration](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/macOS/Distribution.xcconfig) excludes the direct updater. Before distributing an app, read the project’s [Apple distribution notes](https://github.com/YouZiFeiLe/Chirp/blob/main/APP_STORE_DISTRIBUTION.md).

Once the dependencies are ready, you can also test individual modules. The loop stops at the first failure so you can inspect that package’s output.

```sh
for package in MLS Audio Voice MediaChecks; do
  swift test --package-path "Client/apple/$package" || break
done
```

## Android {#android}

Run this check from the repository root. It doesn’t require the Android SDK. It checks resources, manifest permissions, cross-platform interfaces and packaging inputs. The script uses `tomllib`, which joined the Python standard library in 3.11.

```sh
python3 scripts/check-android.py
```

Use `python` in Windows PowerShell. The build script on Windows uses that command too.

```powershell
python -X utf8 scripts/check-android.py
```

For an APK, check that `JAVA_HOME` and `ANDROID_HOME` point to the intended JDK and SDK. Use the included Gradle Wrapper to select the project version.

| Tool | Selection in this revision |
| --- | --- |
| [Gradle Wrapper](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/wrapper/gradle-wrapper.properties) and [daemon](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/gradle-daemon-jvm.properties) | Gradle 9.9.4, JDK 27, Java 17 bytecode |
| [Plugins](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/libs.versions.toml) | AGP 9.5.3 and Kotlin 2.5.0 |
| [App and native build](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts) | Compile SDK 37.2, Build Tools 37.0.0, NDK 30.0.16248370 and CMake 4.4.5. Target API 37, minimum API 35 |
| [Rust targets](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/cpp/CMakeLists.txt) | `aarch64-linux-android` plus `x86_64-linux-android` for a full Debug build |

Choose one of the following pairs of commands. On macOS or Linux, run

```sh
cd Client/android
./gradlew --no-daemon "-PchirpSigningProperties=" \
  :app:assembleDebug :app:testDebugUnitTest
./gradlew --no-daemon "-PchirpSigningProperties=" \
  :app:assembleRelease
```

In Windows PowerShell, run

```powershell
cd Client/android
.\gradlew.bat --no-daemon "-PchirpSigningProperties=" `
  :app:assembleDebug :app:testDebugUnitTest
.\gradlew.bat --no-daemon "-PchirpSigningProperties=" `
  :app:assembleRelease
```

An empty signing setting prevents the build from using a local release signing configuration by accident. Both builds use the same application ID. **Keep them off the phone you depend on for access.** Avoid uninstalling your only working copy to resolve a signature mismatch. [Check signing and version conflicts](/en/clients/android#update).

| Build | Under `Client/android/app/build/outputs/apk/` |
| --- | --- |
| Debug | `debug/app-debug.apk` for arm64-v8a and x86_64. Use a dedicated test device or matching emulator |
| Release | `release/app-release-unsigned.apk` for arm64-v8a only. You need to sign it before installation |

### Check the contents of the APK {#apk}

If you just built the APK in `Client/android`, run `cd ../..` once to return to the repository root. Pick the build you have and use the command for your shell.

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

The [checker](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/check-android.py) compares artwork, sounds, license files and native library layout. For `modified packaged license`, first match the package to its source revision, then check the named file. The comparison is byte-for-byte, so CRLF and LF line endings can also differ. Check the text and dependency versions before proceeding.

**Which signing certificate should I expect?** A local Debug build uses your debug certificate. The Release APK above is unsigned. After signing it, check it against your own release certificate. The [published fingerprint](/en/guide/clients#android) applies only to the official download.

## Windows {#windows}

The app runs on Windows 10 version 1809 (17763) or later on x64 PCs. Building requires a newer toolchain. Start in the repository root. The static cross-file check uses just the Python standard library.

```powershell
python -X utf8 Client/windows/scripts/Check-Static.py
```

On Windows, install PowerShell 7.4 or newer, Python 3.11 or newer, Git, [Go 1.27.5](https://github.com/YouZiFeiLe/Chirp/blob/main/go.mod), the [.NET 11 SDK](https://github.com/YouZiFeiLe/Chirp/blob/main/global.json) (a stable 11.0 release starting at 11.0.101), Windows SDK and Visual Studio x64 C++ build tools. The project targets `net11.0-windows10.0.26100.0`. The Windows [Rust configuration](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/rust-toolchain.toml) selects `x86_64-pc-windows-msvc`.

```powershell
dotnet run --project Client/windows/tests/CoreChecks/CoreChecks.csproj -c Release
pwsh -NoProfile -File Client/windows/scripts/Build-Native.ps1 -Test
dotnet run --project Client/windows/tests/DesktopBehavior.csproj -c Release
dotnet build Client/windows/Chirp/Chirp.csproj -c Debug -p:Platform=x64
```

These commands check the core, native audio and Go engine, then desktop behavior, before building the WinUI app. Resolve failures before moving to the next step. The [native build](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Native.ps1) stages components in `.build/winui-native`. Copying `Chirp.exe` alone leaves out the protocol process and libraries.

### Package the installer {#installer}

Install Inno Setup 7 and make `ISCC.exe` available on your PATH, or set `CHIRP_ISCC` to the compiler’s full path.

```powershell
pwsh -NoProfile -File Client/windows/scripts/Build-Installer.ps1
```

The [installer script](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Installer.ps1) writes to `.build/releases`. The filename for this revision is `Chirp-Windows-2027.1.1.1-x64-Setup.exe`. On a clean test PC, check installation, [tray and mic behavior](/en/clients/windows#tray), updates and removal. Then run the [interop tests](/en/development/testing).
