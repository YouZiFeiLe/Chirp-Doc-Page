---
description: Supported operating systems, V6 integration status, installation notes, and permission behavior across Apple, Android, and Windows clients.
---

# Clients & Supported Platforms

Chirp V6 is a breaking post-quantum release. **No V5 client—and no browser Passkey login—can connect to a V6 server.** Always install or build a V6 client matching your server.

::: warning No Browser Call Client
Opening your V6 site URL (`https://your-domain`) in a web browser displays only a static [bilingual onboarding & FAQ guide](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/home/index.html). Registration, sign-in, Space Management, verification, and voice calls all run inside native clients; the web page never asks for your connection link, password, or `.chirpkey` file.
:::

## Platform Requirements & Status

All platforms share the same Rust post-quantum cryptographic core ([`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native)), ensuring identical protocol wire bytes, `.chirpkey` v2 backups, and `.chirplog` diagnostics:

| Platform | Minimum OS & Architecture | UI & Audio Stack | Current V6 Source Version | Current Verification Status |
| --- | --- | --- | --- | --- |
| **macOS** | **macOS 27.0+** · Apple Silicon (`arm64`) | Swift 6 / SwiftUI · Apple System Audio + RNNoise `0.2` · LiveKit Swift `2.21.0` | `2026.12.12` (Build `7`) | **V6 Reference Client** (complete flows, host tests & isolated integration verified) |
| **iOS / iPadOS** | **iOS 27.0+** · `arm64` (iPhone / iPad) | Swift 6 / SwiftUI · Apple System Audio + RNNoise `0.2` · LiveKit Swift `2.21.0` | `2026.12.12` (Build `7`) | **V6 Reference Client** (includes foreground recovery, biometric re-auth & thumbnail extension) |
| **Android** | **Android 15+ (API 35+)** · `arm64-v8a` / `x86_64` | Kotlin / Jetpack Compose Material 3 · Core-Telecom · LiveKit `2.31.0` + RNNoise | `2026.12.12` (Build `1` / `versionCode 26`) | **V6 Integrated (Dev)** (verified on API 35/37 emulators with local Go gateway & SFU; real-device acoustic & cross-OS QA tracked in [QA Checklist](/en/development/testing)) |
| **Windows** | **Windows 10 1809 (17763)+** (incl. LTSC 2019) & Windows 11 · `x64` | `.NET 11` WinUI 3 + Go protocol child process · WASAPI / Sonora AEC3 + AGC2 + RNNoise | `2026.12.13.1` | **V6 Integrated (Dev)** (standalone EXE built & tested on Windows 11; LTSC hardware & Apple cross-device QA in progress) |

## Obtaining Clients

1. **GitHub Releases**: Download V6 prebuilt artifacts from [YouZiFeiLe/Chirp Releases](https://github.com/YouZiFeiLe/Chirp/releases) and verify the release version and checksums.
2. **Build from Source**: Follow [Native Client Builds](/en/development/clients) if you prefer to compile locally and sign builds with your own Apple Development team, Android release keystore, or Windows Authenticode certificate.

## Platform Installation & Permission Notes

### macOS and iOS / iPadOS

- **On-Demand Permissions**: Joining a room muted never requests microphone access; Chirp requests microphone permission only when you manually unmute or run a local mic test (declining still lets you listen). Camera permission is needed only for live QR scanning—you can always use **Import from Image** instead.
- **macOS Single Instance**: Closing the main macOS window **mutes your microphone while keeping the call active**. Reopen via the **Call** menu or click **Leave** to disconnect.
- **iOS Physical Devices**: When signing from source, both the main app and its embedded `cn.youzifeile.chirp.thumbnails` extension must share the same Apple signing team.

### Android

- **Fresh V6 Storage**: Both Debug and Release builds use application ID `cn.youzifeile.chirp.android` with dedicated V6 local storage—no V5 import or downgrade fallback exists.
- **Permissions & Signing**: Microphone, camera, call notifications, and local network access (on API 37 for LAN test servers) are requested only when needed. Default source release builds are unsigned unless explicit signing credentials are supplied.

### Windows

- **Standalone Installer**: The Inno Setup 7 installer (`Chirp-Windows-<ver>-x64-Setup.exe`) ships a self-contained Windows App SDK deployment and installs per-user under `%LOCALAPPDATA%\Programs\Chirp` without requiring Administrator elevation.
- **Uninstall Warning**: Local vault data resides under `%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\V6` (protected by DPAPI and optional Windows Hello). **Running the uninstaller removes the local identity vault and associated Windows Hello keys.** Always ensure you have another signed-in device or a verified `.chirpkey` backup and password before uninstalling.

## Ready to Connect?

Once you have a `chirp://connect` link from your admin, continue to [Your First Call](/en/guide/first-call).
