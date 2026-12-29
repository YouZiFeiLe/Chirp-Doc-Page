---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Supported Chirp V6 native client platforms, latest source versions, WebRTC DTLS 1.3 hybrid post-quantum negotiation, Android Chirp OSF signing certificate change, cross-platform account deletion, and installation notes.
---

# Client Installation & Platforms

Chirp V6 (`protocol: 6`, `chirp-room-security-v1`, `chirp-voice-tree-v2`) uses end-to-end post-quantum cryptography. **Legacy V5 clients and earlier `schema 101` V6 clients cannot connect to a `schema 102` server** (the mandatory `POST /session/profile` first request returns `PROFILE_MISMATCH`). Always keep client and server on matching generations.

::: warning Upgrade Order: Update Server Before Distributing Newer Clients
Starting `2026.12.26`, clients send `Chirp-Media-SDK` on `/room/signal` (enabling WebRTC DTLS 1.3 hybrid post-quantum `X25519MLKEM768` with LiveKit `1.14.1`) and expect an exact CBOR `null` receipt on `/account/delete`. **Server operators must upgrade the Go gateway and LiveKit `v1.14.1` before shipping newer clients.**
:::

::: info No Browser Calling Client
Visiting a deployed V6 domain (`https://your-domain`) serves only the static [Coast architecture showcase and Developer’s Note](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/home/index.html). Registration, sign-in, room calls, verification, and administration happen strictly inside native clients.
:::

## Supported Platforms & System Requirements

All four platforms share one Rust `1.101.0` post-quantum core ([`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native)), ensuring full interoperability across voice, chat, attachments, `.chirpkey` v2, and `.chirplog`, and now all support **WebRTC DTLS 1.3 `X25519MLKEM768`** and **in-app self-service account deletion**:

| Platform | Minimum OS & Arch | UI & Media / Audio Stack | Current Source Version | Highlights |
| --- | --- | --- | --- | --- |
| **macOS** | **macOS 27.0+** · Apple Silicon (`arm64`) | Swift 6 / SwiftUI · Apple VoiceProcessingIO + RNNoise `0.2` · LiveKit Swift `2.21.0` / FFI `0.20.0` | `2026.12.29` (build `33`) | First-launch `1130 × 750`, Menu Bar seagull panel, grouped chat bubbles, shortcuts (`⇧⌘F`/`⌘F`/`⇧⌘M`/`⌘,`), DTLS 1.3 PQ, self-service account deletion, MAS packaging |
| **iOS / iPadOS** | **iOS 27.0+** · `arm64` (iPhone / iPad) | Swift 6 / SwiftUI · Apple VoiceProcessingIO + RNNoise `0.2` · LiveKit Swift `2.21.0` / FFI `0.20.0` | `2026.12.28` (build `6`) | Unified single-column login & headerless main tabs, default speaker & system language, bottom-bar chat (swipe-back), half-sheet rotation, lock-screen mic keep, auto-leave on calls, audio mixing, DTLS 1.3 PQ, account deletion |
| **Android** | **Android 15+ (API 35+)** · Release **`arm64-v8a` only** (`x86_64` Debug only) | Kotlin `2.5.0` / Jetpack Compose · Core-Telecom · LiveKit `2.32.0` / WebRTC `150.7871.10` / FFI `0.20.0` + RNNoise | `2026.12.27` (build `6`, `versionCode 1`) | Unified **Chirp OSF** release cert, unified adaptive icon & coastal seagull art, DTLS 1.3 PQ, direct attachment send, approved login confirm, privacy entry & account deletion |
| **Windows** | **Windows 10 1809 (17763)+** (incl. LTSC 2019) & Windows 11 · `x64` | `.NET 11.0.1+` WinUI 3 (Windows App SDK `2.7.2`) + Go IPC child · Pion DTLS `v4.0.4` · Default SW Sonora AEC3 + AGC2 + RNNoise | `2026.12.27.4` | Integrated sidebar room list, bottom floating notices, verification envelope next to rotation ring, tray “Return to Room”, DTLS 1.3 PQ, direct attachment send, privacy entry & account deletion |

## Where to Get Clients

1. **GitHub Releases & `main` Source Snapshot**: Download official pre-built client packages from [YouZiFeiLe/Chirp Releases](https://github.com/YouZiFeiLe/Chirp/releases) and verify checksums. The latest tagged release is [`2026.12.24.B1-alpha`](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.24.B1-alpha) (Source Preview, without pre-built client binaries yet), while the latest source snapshot **`2026.12.29.B1-alpha`** (`4dfd4ab`) is live on `main` ahead of the next full packaged release.
2. **Official Apple Store Distribution Plan**: The developer plans to distribute official free Apple builds directly on the **Mac App Store** and **App Store** under the Apple Standard EULA while keeping the public repository `AGPL-3.0-only` (see [Privacy & Official Distribution](/en/privacy)).
3. **Build From Source**: Follow [Building Clients](/en/development/clients) to self-sign for iPhone/iPad, Android, or Windows.

## Platform Installation & Runtime Notes

### macOS & iOS / iPadOS

- **Unified Defaults & Policies**: iPhone, iPad, and Mac all default to following system language and appearance (preserving manual choices), open the login confirmation page directly via *Check Status* once approved, send attachments immediately after selection, and provide *About Chirp*, [Privacy Policy](/en/privacy), and filterable offline Third-Party Notices.
- **macOS Window & Menu Bar**: Single instance; first launch opens at `1130 × 750` (preserving OS-restored window sizes). The persistent seagull Menu Bar panel displays active room and mute state. **Closing the main window mutes the mic while keeping the call connected**; minimizing or hiding preserves mic state.
- **iOS / iPadOS Call & Audio Behavior**: iOS login now uses a unified single-column layout (removing the legacy iPad-only split login). First install defaults to speaker output; **screen lock, display off, or switching apps does not auto-mute an active mic** (tap Mute explicitly); cellular/CallKit calls or mic preemption automatically leave the room; switching to video/music apps mixes room voice with media playback. See [Audio & Profile](/en/guide/audio-and-profile).
- **iOS Self-Signing**: Both the main app and thumbnail extension (`cn.youzifeile.chirp.thumbnails`) must share the same Apple development team.

### Android & Chirp OSF Release Certificate Change

- **ARM64-Only Release & Isolated Storage**: Package ID is `cn.youzifeile.chirp.android`. **Release APKs bundle `arm64-v8a` only** (`x86_64` is included in Debug builds for emulators). Identities live in an isolated `LocalStorage` namespace protected by Android Keystore without migrating legacy V5 data.
- **Unified Chirp OSF Release Signing Certificate**: Starting `2026.12.27` (build `6`), official Android Release builds standardize on the new **Chirp OSF** release certificate and reset `versionCode` to **`1`**:

| Certificate Field | Public Release Certificate Value |
| --- | --- |
| **Subject** | `CN=Chirp OSF, OU=Free Communication Project, O=Chirp Open Source Foundation` |
| **Validity (UTC)** | `2026-12-27 13:36:34` to `2054-05-14 13:36:34` |
| **SHA-256 Fingerprint** | `4A95315BCC32340741FA1E229002F484AAC14C3DAE1E799831D99F9DE3CD0700` |

::: danger Upgrading From Older-Certificate APKs Requires Backup + Uninstall
Newer APKs do not carry an APK v3 key-rotation lineage from earlier development signing keys and **cannot overwrite older-signed APKs in place**. Before uninstalling an old build, confirm your `.chirpkey` and 20-char recovery password are safely backed up—or keep another signed-in device ready to pair! App signing is independent of V6 site root fingerprints, account identities, and device certificates; verify each separately.
:::

- **Privacy Mask & Permissions**: Recents previews apply a privacy overlay; standard and round launcher entries share one unified adaptive icon (`mipmap-anydpi`); camera, microphone, call notifications, and API 37 LAN permissions are requested on demand.

### Windows

- **Self-Contained Installer**: Inno Setup 7 (`Chirp-Windows-<ver>-x64-Setup.exe`) bundles a verified self-contained `.NET 11.0.1+` release runtime and Windows App SDK `2.7.2`, installing per-user under `%LOCALAPPDATA%\Programs\Chirp` without admin rights. **The legacy `retired-sdk.sha256` dev-build cleanup logic has been removed**—use a clean directory when testing dev builds.
- **Tray & Window Behavior**: Opens centered at `1184 × 780 DIP`; closing to tray mutes the mic while keeping the call active, and the tray menu now offers **Return to Room** (preserving mic state).
- **Isolated Storage & Uninstall Warning**: Data lives in `%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\RoomSecurityV1` and `HKCU\Software\cn.youzifeile.Chirp\Windows\RoomSecurityV1` (`identities.room-security-v1`, protected by DPAPI + optional Windows Hello). **Uninstalling wipes the local vault and Windows Hello key**—back up `.chirpkey` + your 20-char password or pair another device first.

Once installed, continue to [Your First Call](/en/guide/first-call).
