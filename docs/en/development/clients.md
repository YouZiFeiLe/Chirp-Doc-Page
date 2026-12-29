---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Build Chirp V6 Apple (macOS / iOS), Android, and Windows native clients from source including shared Rust MLS, RNNoise, LiveKit patches, and self-contained installers.
---

# Native Client Builds

All three Chirp V6 native clients share the same Rust `1.101.0` post-quantum core in [`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native) and use SHA-256-verified preparation scripts for patched LiveKit SDKs and audio DSP dependencies.

## 1. Apple (macOS / iOS 27+)

**Prerequisites**: Apple Silicon Mac, Xcode 27 (Swift tools 6.4), iOS/macOS 27 SDKs, Python `3.12+`, Rust `1.101.0` with Apple target triples. Locked dependencies include SwiftNIO `2.106.1`, `swift-nio-http2 1.47.0`, `swift-collections 1.7.8`, `swift-system 1.9.1`, LiveKit Swift `2.21.0`, **LiveKit FFI `0.20.0`**, WebRTC `150.7871.10`, and `nanopb 0.4.9.3`.

### Stage Native Dependencies

Run from the repository root:

```sh
# 1. Build shared Rust XCFramework (add --host-only for macOS-only dev)
sh scripts/prepare-mls.sh

# 2. Verify LiveKit Swift 2.21.0 + FFI 0.20.0 + WebRTC 150.7871.10 & apply patches
python3 scripts/prepare-livekit-swift.py

# 3. Prepare pinned RNNoise 0.2
python3 scripts/prepare-rnnoise.py
```

::: warning Re-Run Preparation After Editing Patches or Bridges
`Client/apple/Patches/*`, `AdmittedSignal.swift`, `EncodedAudio.swift`, and `ChirpVoiceReceiver.mm` are **copied into** `Client/apple/Vendor/client-sdk-swift-2.21.0`. Cleaning Xcode caches alone will not pick up edits — re-run `python3 scripts/prepare-livekit-swift.py` (or `sh scripts/prepare-mls.sh` after Rust edits).
:::

### Project, Localization & SwiftPM Tests

```sh
python3 Client/apple/Scripts/check-project.py
python3 -X utf8 Client/apple/Scripts/check-localizations.py
swift test --package-path Client/apple --no-parallel

for p in Client/apple/MLS Client/apple/Audio Client/apple/Voice Client/apple/MediaChecks; do
  swift test --package-path "$p"
done

# Cold-launch standalone audio capture check (requires mic permission)
CHIRP_AUDIO_CAPTURE_CHECK=1 swift test --package-path Client/apple/MediaChecks --filter StandaloneAudioCaptureTests

# Optional Thread / Address Sanitizers
swift test --package-path Client/apple --scratch-path .build/swift-core-tsan --sanitize thread
swift test --package-path Client/apple/Audio --scratch-path .build/audio-asan --sanitize address
```

Open `Client/apple/Chirp.xcodeproj` to build apps and run host tests. For release packaging, use [`scripts/package-apple.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/package-apple.sh):

```sh
# Package both macOS and iOS release artifacts
sh scripts/package-apple.sh both

# Package a Mac App Store build (invokes scripts/package-macos-store.py and codeless resource-bundle signing)
sh scripts/package-apple.sh macos-store
```

To re-import Salt/Coast icons, run `python3 scripts/export-apple-icons.py <icon-pack.zip>` followed by `check-project.py`.

## 2. Android (Android 15+ / API 35–37)

**Prerequisites**: Full repository layout (Gradle `prepareTide` bundles shared panoramic and art assets from Apple & Windows folders), `JDK 27` (Java 17 bytecode target), Gradle Wrapper **`9.9.4`** (GHSA-882j-w269-vr32), AGP `9.5.3`, **Kotlin `2.5.0`**, Compose BOM `2026.12.00`, Android SDK `compileSdk 37.2` / `targetSdk 37`, `NDK 30.0.16248370`, **`CMake 4.4.5`**, Python 3, Git, `patch`, and Rust `1.101.0` (`aarch64-linux-android` & `x86_64-linux-android`). Media pins **LiveKit Android `2.32.0`**, WebRTC `150.7871.10`, and LiveKit FFI **`0.20.0`**.

```sh
cd Client/android
./gradlew :app:assembleDebug       # bundles arm64-v8a + x86_64 for emulators
./gradlew :app:assembleRelease     # bundles arm64-v8a only
./gradlew :app:testDebugUnitTest
./gradlew :app:connectedDebugAndroidTest
python3 ../../scripts/check-android.py
```

- Both Debug and Release use application ID `cn.youzifeile.chirp.android`. Release builds are unsigned and `arm64-v8a`-only by default; when local release signing is configured, Gradle verifies the **Chirp OSF** release certificate fingerprint (never commit private signing keys or passwords).
- Any WebRTC / LiveKit upgrade requires checking [`livekit-2.32.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.32.0.patch) and `voice_receiver.cpp` vtable layouts across both `arm64-v8a` and `x86_64`.

## 3. Windows (Windows 10 1809+ / Win11 x64)

**Prerequisites**: **`.NET 11 SDK 11.0.101+`** (pinned via [`global.json`](https://github.com/YouZiFeiLe/Chirp/blob/main/global.json) and `Use-DevTools.ps1` with Python `3.15.3` & PowerShell `7.7.1`), Windows SDK `10.0.26100.0`, Windows App SDK **`2.7.2`** (WinUIAnalyzer `0.9.0`, WebView2 `1.0.4443.33`, NAudio.Wasapi `3.4.0`, QRCoder `1.10.0`), Visual Studio `x64` C++ build tools, Git, Go `1.27.5`, Rust MSVC (`1.101.0`), and **Inno Setup 7** for installer builds.

Run from the repository root:

```powershell
python -X utf8 Client/windows/scripts/Check-Static.py
dotnet run --project Client/windows/tests/CoreChecks/CoreChecks.csproj -c Release
pwsh -NoProfile -File Client/windows/scripts/Build-Native.ps1 -Test
dotnet run --project Client/windows/tests/DesktopBehavior.csproj -c Release
dotnet build Client/windows/Chirp/Chirp.csproj -c Debug -p:Platform=x64
```

- `Build-Native.ps1 -Test` runs [`Prepare-LiveKit.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) (verified against `dtls.sum`) to build the private LiveKit Go overlay with **Pion DTLS `v4.0.4`** (preferring `X25519MLKEM768`) under `.build/winui-native`, compiles `Chirp.RNNoise.dll`, `chirp_mls_native.dll`, `chirp_windows_audio.dll` (Sonora AEC3 + AGC2), and `Chirp.Protocol.exe`, and executes C# ↔ Go IPC tests.
- Build the slimmed self-contained installer (`.build/releases/Chirp-Windows-<ver>-x64-Setup.exe`, bundling MSVC x64 CRT and checking the embedded **`.NET 11.0.1+`** runtime & PE exports via [`Check-Payload.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Check-Payload.py); legacy retired-SDK cleanup manifests have been removed):

```powershell
pwsh -NoProfile -File Client/windows/scripts/Build-Installer.ps1
```

After installation, run `Client/windows/tests/Test-Installation.ps1` for read-only installation verification.

---

**Source references**: [`Client/apple/Package.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Package.swift) · [`scripts/prepare-mls.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-mls.sh) · [`scripts/prepare-livekit-swift.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) · [`Client/android/app/build.gradle.kts`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts) · [`Client/windows/scripts/Build-Native.ps1`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Native.ps1) · [`Client/windows/scripts/Build-Installer.ps1`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Installer.ps1)
