---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T22:16:00+08:00'
description: Supported Chirp V6 native client platforms, exact source versions, official Apple App Store distribution plan, platform highlights, and installation notes.
---

# Client Installation & Platforms

Chirp V6 (`protocol: 6`, `chirp-room-security-v1`, `chirp-voice-tree-v2`) uses end-to-end post-quantum cryptography. **Legacy V5 clients and earlier `schema 101` V6 clients cannot connect to a `schema 102` server** (the mandatory `POST /session/profile` first request returns `PROFILE_MISMATCH`). Always keep client and server on matching generations.

::: warning No Browser Calling Client
Visiting a deployed V6 domain (`https://your-domain`) serves only the static [Coast architecture showcase and Developer’s Note](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/home/index.html). Registration, sign-in, room calls, verification, and administration happen strictly inside native clients.
:::

## Supported Platforms & System Requirements

All four platforms share one Rust post-quantum core ([`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native)), ensuring full interoperability across voice, chat, attachments, `.chirpkey` v2, and `.chirplog`:

| Platform | Minimum OS & Arch | UI & Audio Stack | Current Source Version | Highlights |
| --- | --- | --- | --- | --- |
| **macOS** | **macOS 27.0+** · Apple Silicon (`arm64`) | Swift 6 / SwiftUI · Apple VoiceProcessingIO + RNNoise `0.2` · LiveKit Swift `2.21.0` | `2026.12.23` (build `29`) | **V6 reference implementation**; Menu Bar seagull panel, self-service account deletion, Mac App Store packaging, offline third-party notices |
| **iOS / iPadOS** | **iOS 27.0+** · `arm64` (iPhone / iPad) | Swift 6 / SwiftUI · Apple VoiceProcessingIO + RNNoise `0.2` · LiveKit Swift `2.21.0` | `2026.12.24` (build `2`) | **V6 reference implementation**; unified login/progress/account views with macOS, silent background resume, thumbnail extension |
| **Android** | **Android 15+ (API 35+)** · Release **`arm64-v8a` only** (`x86_64` Debug only) | Kotlin / Jetpack Compose Coast · Core-Telecom · LiveKit `2.31.0` + RNNoise | `2026.12.22` (`versionCode 51`) | Floating bottom nav & amber return-to-call bar, scan-first login (inverted QR), single-unlock cold auto-login, mic preserved across earpiece↔speaker |
| **Windows** | **Windows 10 1809 (17763)+** (incl. LTSC 2019) & Windows 11 · `x64` | `.NET 11` WinUI 3 + Go IPC child · WASAPI / default software Sonora AEC3 + AGC2 + RNNoise | `2026.12.21.2` | Isolated `RoomSecurityV1` storage namespace, taskbar hover privacy preview, slimmed self-contained installer with retired-SDK cleanup |

## Where to Get Clients

1. **GitHub Releases**: Download official pre-built client packages from [YouZiFeiLe/Chirp Releases](https://github.com/YouZiFeiLe/Chirp/releases) and verify checksums. Note: [`2026.12.24.B1-alpha`](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.24.B1-alpha) is a **Source Preview** without pre-built client binaries yet—full client builds will ship in the next complete release.
2. **Official Apple Store Distribution Plan**: The developer plans to distribute official free Apple builds directly on the **Mac App Store** and **App Store** under the Apple Standard EULA while keeping the public repository `AGPL-3.0-only` (see [Privacy & Official Distribution](/en/privacy)).
3. **Build From Source**: Follow [Building Clients](/en/development/clients) to self-sign for iPhone/iPad, Android, or Windows.

## Platform Installation & Runtime Notes

### macOS & iOS / iPadOS

- **Default Mic ON on Room Join**: Clicking “Join Room” requests microphone ON by default (with “Cancel Mic” while connecting). Denying microphone permission still lets you listen.
- **macOS Menu Bar & Single Instance**: macOS runs a single instance with a persistent seagull Menu Bar panel (live room, mic, unread count, quick mute/leave). **Closing the main window mutes the mic while keeping the call connected**—reopen from the Menu Bar or leave explicitly.
- **Account Deletion & About Links**: macOS includes self-service account deletion under *Account & Settings*, plus *About Chirp*, GitHub, Privacy Policy, and filterable offline Third-Party Notices.
- **iOS Self-Signing**: Both the main app and thumbnail extension (`cn.youzifeile.chirp.thumbnails`) must share the same Apple development team.

### Android

- **ARM64-Only Release & Isolated Storage**: Package ID is `cn.youzifeile.chirp.android`. **Release APKs bundle `arm64-v8a` only** to keep downloads lean (`x86_64` is included in Debug builds for emulators). Identities live in an isolated `LocalStorage` namespace without migrating legacy V5 data.
- **Recent-Tasks Privacy Mask**: Recents previews apply a privacy overlay; camera, microphone, call notifications, and API 37 LAN permissions are requested on demand.

### Windows

- **Slimmed Self-Contained Installer**: Inno Setup 7 (`Chirp-Windows-<ver>-x64-Setup.exe`) installs per-user under `%LOCALAPPDATA%\Programs\Chirp` without admin rights and removes retired SDK files via `retired-sdk.sha256`.
- **Isolated Storage & Uninstall Warning**: Data lives in `%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\RoomSecurityV1` and `HKCU\Software\cn.youzifeile.Chirp\Windows\RoomSecurityV1` (`identities.room-security-v1`, protected by DPAPI + optional Windows Hello). **Uninstalling wipes the local vault and Windows Hello key**—back up `.chirpkey` + your 20-char password or pair another device first.

Once installed, continue to [Your First Call](/en/guide/first-call).
