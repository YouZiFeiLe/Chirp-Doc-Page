---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Build the Apple, Android, and Windows clients from one checkout, distinguish development signing from store packages and unsigned APKs, and locate every build artifact."
---

# Build the apps

If you just want to install Chirp, head to [Install and update](/en/guide/clients). To compile from source, clone the complete repository first and jump to your target platform—every client depends on [`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native), so copying out a single platform directory will miss shared files.

[Mac, iPhone and iPad](#apple) · [Android](#android) · [Windows](#windows) · [Interop tests](/en/development/testing)

Start by checking out the exact revision documented here, and run the platform commands below from the repository root unless a snippet explicitly changes directories:

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-dev &&
cd chirp-dev &&
git switch --detach 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7
```

**Always run development builds on a dedicated test device, emulator, or VM with a test identity.** A fresh source checkout does not isolate installed apps or local account storage. The first build fetches pinned dependencies over the network; the shared core uses [Rust 1.101.0](https://github.com/YouZiFeiLe/Chirp/blob/main/rust-toolchain.toml). Install rustup, Git, and preferably Python 3.12 or later, and verify that both `cargo` and `patch` are on your PATH.

## Mac, iPhone and iPad {#apple}

Building Apple targets requires an Apple silicon Mac with a full Xcode installation. These steps were verified on Xcode 27.3; the Swift packages declare tools version 6.4 and the apps target OS version 27 or later. Run `xcodebuild -version` first to confirm your shell points to the intended Xcode.

### Checking a change to shared logic {#swift}

Run the project checks against an unmodified checkout—if Xcode writes your team into `DEVELOPMENT_TEAM`, `check-project.py` will fail on purpose. Keep [personal signing changes](#signing) in a separate working copy.

```sh
python3 Client/apple/Scripts/check-project.py
python3 -X utf8 Client/apple/Scripts/check-localizations.py
sh scripts/prepare-mls.sh --host-only
swift test --package-path Client/apple
```

The first two scripts audit the Xcode project structure, UI localizations, and error strings; the next two compile the Rust library for your host Mac and run the [shared Swift test suite](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Package.swift). Note that `--host-only` replaces the local XCFramework with a macOS-only slice—before switching to iOS hardware or the simulator, re-run `sh scripts/prepare-mls.sh` without flags.

### Package the Mac app locally {#mac-app}

```sh
bash scripts/package-apple.sh macos &&
codesign --verify --deep --strict Client/apple/dist/macos/Chirp.app
```

Confirm that the output prints `Packaged` and the bundle path before trusting the signature check; if packaging aborted midway, an older bundle might still be sitting at that path.
When `CHIRP_MACOS_TEAM_ID` is unset, the [packaging script](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/package-apple.sh) signs ad hoc and strips the team-scoped keychain access group. It does not install, upload, or notarize the bundle, so a local codesign pass doesn’t guarantee another Mac will run it. Set your own development team ID when testing keychain sharing.

To debug in Xcode, prepare the three native dependencies before opening the project (if you just ran the packaging script and haven’t changed dependency revisions, you can jump straight to `open`):

```sh
python3 scripts/prepare-livekit-swift.py
python3 scripts/prepare-rnnoise.py
sh scripts/prepare-mls.sh
open Client/apple/Chirp.xcodeproj
```

- The [LiveKit preparation script](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) patches pinned Swift SDK 2.21.0 with Chirp’s room signaling and voice hooks; an unpatched upstream copy lacks those interfaces.
- The [RNNoise script](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-rnnoise.py) verifies the denoiser source and model, while the [MLS script](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-mls.sh) builds arm64 slices for macOS, iOS devices, and the iOS simulator.
- In Xcode, pick `Chirp-macOS` or `Chirp-iOS` and choose a destination. Simulators work well for layout and flow checks, while incoming phone calls, lock-screen capture, and Bluetooth routing require real hardware.

### iOS development signing and the Mac store package {#signing}

In Xcode, assign the same development team to both the iOS app and its `ChirpThumbnails` extension. If your team cannot claim the original bundle IDs, set a unique bundle ID on the app in your working copy and append `.thumbnails` for the extension—setting the team variable alone does not rename identifiers. Keep an unmodified copy of the project for the Mac store script, which verifies the original app ID.

To package an iOS device build from the terminal, export `CHIRP_IOS_TEAM_ID` with your team ID (this allows Xcode to refresh provisioning profiles and register development devices), and optionally set `CHIRP_IOS_DEVICE_ID` to target a specific device:

```sh
bash scripts/package-apple.sh ios
```

| Argument to `bash scripts/package-apple.sh` | Output |
| --- | --- |
| `ios` | `Client/apple/dist/ios/Chirp.app`, development-signed for an iOS device |
| `macos` | `Client/apple/dist/macos/Chirp.app` |
| `both` | Builds iOS then Mac, producing both apps above (still requires an iOS team ID) |
| `macos-lldb` | `.build/macos-lldb/Chirp.app`, prepared for debugger attachment |
| `macos-store` | The [store archive script](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/package-macos-store.py) exports `Client/apple/dist/macos-store/Chirp.pkg`, requiring an Apple Distribution private key and matching installer distribution identity (set `CHIRP_MACOS_TEAM_ID` if you belong to multiple teams) |

Direct-download Mac builds include [update checks](/en/clients/apple#updates), whereas the [store configuration](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/macOS/Distribution.xcconfig) strips the direct updater. Before shipping a build externally, read the repository’s [Apple distribution notes](https://github.com/YouZiFeiLe/Chirp/blob/main/APP_STORE_DISTRIBUTION.md).

Once dependencies are prepared, you can test individual Swift packages in sequence—the loop halts on the first failure so you can inspect that package’s output right away:

```sh
for package in MLS Audio Voice MediaChecks; do
  swift test --package-path "Client/apple/$package" || break
done
```

## Android {#android}

Start with the SDK-free static check from the repository root. It audits assets, manifest permissions, cross-platform interfaces, and packaging inputs using `tomllib` (built into Python 3.11 and later):

```sh
python3 scripts/check-android.py
```

In Windows PowerShell, invoke `python`—the Windows build scripts rely on that command name too:

```powershell
python -X utf8 scripts/check-android.py
```

To compile an APK, confirm that `JAVA_HOME` and `ANDROID_HOME` point to the expected JDK and Android SDK, and always run the repository’s Gradle Wrapper rather than a globally installed Gradle.

| Tool | Pinned in this revision |
| --- | --- |
| [Gradle Wrapper](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/wrapper/gradle-wrapper.properties) and [daemon](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/gradle-daemon-jvm.properties) | Gradle 9.9.4, JDK 27, Java 17 bytecode |
| [Plugins](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/libs.versions.toml) | AGP 9.5.3 and Kotlin 2.5.0 |
| [App and native build](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts) | Compile SDK 37.2, Build Tools 37.0.0, NDK 30.0.16248370, and CMake 4.4.5; target API 37, minimum API 35 |
| [Rust targets](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/cpp/CMakeLists.txt) | `aarch64-linux-android`, plus `x86_64-linux-android` for a full Debug build |

Run whichever pair matches your shell. On macOS or Linux:

```sh
cd Client/android
./gradlew --no-daemon "-PchirpSigningProperties=" \
  :app:assembleDebug :app:testDebugUnitTest
./gradlew --no-daemon "-PchirpSigningProperties=" \
  :app:assembleRelease
```

In Windows PowerShell:

```powershell
cd Client/android
.\gradlew.bat --no-daemon "-PchirpSigningProperties=" `
  :app:assembleDebug :app:testDebugUnitTest
.\gradlew.bat --no-daemon "-PchirpSigningProperties=" `
  :app:assembleRelease
```

Passing an empty signing property ensures the build won’t accidentally pick up a local release keystore. Because both variants share the same application ID, **keep development APKs off the phone you rely on daily**, and never uninstall your only active device copy to work around a signature conflict. [Handle signing and version conflicts safely](/en/clients/android#update)

| Build | Artifact under `Client/android/app/build/outputs/apk/` |
| --- | --- |
| Debug | `debug/app-debug.apk` (arm64-v8a and x86_64), for isolated test phones or matching emulators |
| Release | `release/app-release-unsigned.apk` (arm64-v8a only); must be signed before installation |

### Check the contents of the APK {#apk}

If your shell is still inside `Client/android`, run `cd ../..` to return to the repository root, then run the command matching your build and shell.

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

The [checker](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/check-android.py) verifies artwork, alert sounds, license files, and native library layout. If it reports `modified packaged license`, make sure you’re checking the APK against the exact revision that built it and inspect the flagged file—comparisons are byte-for-byte, so CRLF vs. LF line endings can trigger a mismatch too. Verify the text and dependency versions rather than bypassing the check.

**Which signing certificate should you compare against?** Local Debug builds use your machine’s debug certificate, and the Release APK above is unsigned until you sign it with your own release certificate. The [published official fingerprint](/en/guide/clients#android) applies strictly to builds from the official download page.

## Windows {#windows}

The app runs on x64 PCs with Windows 10 version 1809 (17763) or later, while the build toolchain has newer prerequisites. Start with the static cross-file check from the repository root—it needs only the Python standard library:

```powershell
python -X utf8 Client/windows/scripts/Check-Static.py
```

On Windows, install PowerShell 7.4 or newer, Python 3.11 or newer, Git, [Go 1.27.5](https://github.com/YouZiFeiLe/Chirp/blob/main/go.mod), the [.NET 11 SDK](https://github.com/YouZiFeiLe/Chirp/blob/main/global.json) (a stable 11.0 release starting at 11.0.101), the Windows SDK, and Visual Studio x64 C++ build tools. The project targets `net11.0-windows10.0.26100.0`, and the Windows [Rust toolchain config](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/rust-toolchain.toml) selects `x86_64-pc-windows-msvc`.

```powershell
dotnet run --project Client/windows/tests/CoreChecks/CoreChecks.csproj -c Release
pwsh -NoProfile -File Client/windows/scripts/Build-Native.ps1 -Test
dotnet run --project Client/windows/tests/DesktopBehavior.csproj -c Release
dotnet build Client/windows/Chirp/Chirp.csproj -c Debug -p:Platform=x64
```

Run these in order: core checks, native audio and Go engine tests, desktop behavior checks, and finally the WinUI app build, fixing any failure before moving on. The [native build script](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Native.ps1) stages runtime dependencies under `.build/winui-native`—copying `Chirp.exe` by itself omits the companion protocol process and DLLs.

### Package the installer {#installer}

Install Inno Setup 7 and put `ISCC.exe` on your PATH, or point `CHIRP_ISCC` to the compiler’s full path:

```powershell
pwsh -NoProfile -File Client/windows/scripts/Build-Installer.ps1
```

The [installer script](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Installer.ps1) places the output under `.build/releases`, named `Chirp-Windows-2027.1.1.1-x64-Setup.exe` for this revision. On a clean test machine, verify installation, [tray and microphone behavior](/en/clients/windows#tray), in-place updates, and clean uninstallation before moving on to [cross-platform integration tests](/en/development/testing).
