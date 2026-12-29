---
createdAt: '2026-12-29T03:00:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: "Chirp V6 (2026.12.29.B1-alpha source snapshot · 4dfd4ab) changelog: three-platform WebRTC DTLS 1.3 X25519MLKEM768 with LiveKit 1.14.1, all-platform self-service account deletion with CBOR null receipt, unified direct attachment sending, Android Chirp OSF signing certificate, and toolchain upgrades."
---

# 2026.12.29.B1-alpha · WebRTC DTLS 1.3 Hybrid PQ & Four-Platform Polish

::: info Source Snapshot Notice
This entry summarizes all major upstream changes synced to `main` in [`YouZiFeiLe/Chirp`](https://github.com/YouZiFeiLe/Chirp/commit/4dfd4ab76a6be2fd06e649a63d1c93adda2232f4) at commit **`4dfd4ab`** (`2026.12.29.B1-alpha` source snapshot, 2026-12-29) since [`2026.12.24.B1-alpha`](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.24.B1-alpha). The latest published GitHub Release tag remains `2026.12.24.B1-alpha`.
:::

This update extends post-quantum protection beyond the inner control tunnel and end-to-end room content down into the **WebRTC `7882/UDP` real-time media transport hop**, while unifying self-service account deletion, direct attachment sending, approved sign-in confirmation, and audio UX polish across all four official client platforms.

## 1. WebRTC DTLS 1.3 Hybrid PQ (`X25519MLKEM768`) & LiveKit `1.14.1`

<MediaDtlsHybridDiagram />

- **Optional `/room/signal` Header `Chirp-Media-SDK`**: Clients send a single lowercase value (`swift`, `android`, or `windows`) when opening `/room/signal`. The Go gateway ([`internal/httpapi/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go)) maps it onto LiveKit’s `ClientInfo.SDK` enum (`SWIFT`, `ANDROID`, and `GO`), defaulting to `UNKNOWN` when omitted and returning `400` on empty, duplicate, or unrecognized values. The raw header is never forwarded and never affects authorization.
- **LiveKit Server `v1.14.1`**: Recognizing those SDKs, LiveKit answers as DTLS Server on `7882/UDP` and selects **[DTLS 1.3 (RFC 9147)](https://www.rfc-editor.org/rfc/rfc9147.html)** with hybrid post-quantum **[`X25519MLKEM768` (RFC 10024)](https://www.rfc-editor.org/rfc/rfc10024.html)** (`0x11ec`, `1120`-byte server key share), while all three client stacks retain classical `X25519` fallback.
- **Windows Pion DTLS `v4.0.4`**: [`Client/windows/scripts/Prepare-LiveKit.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) builds the private LiveKit Go overlay with Pion DTLS `v4.0.4` preferring `X25519MLKEM768 → X25519 → P-256 → P-384`; Apple and Android negotiate via WebRTC `150.7871.10` + LiveKit FFI `0.20.0`.
- **Orthogonal to Voice E2EE**: Every voice frame remains independently encrypted end-to-end under OpenMLS `0x0022` and the 16-level binary key tree—DTLS group choice never weakens E2EE. See [WebRTC Media Transport & Hybrid PQ DTLS 1.3](/en/reference/architecture#media-dtls-pq).

::: warning Upgrade Server Before Distributing Newer Clients
Always upgrade the Go gateway (`app`) and **`livekit/livekit-server:v1.14.1`** **before** distributing `2026.12.26+` clients:
1. Older gateways do not recognize the `Chirp-Media-SDK` header on `/room/signal` and will reject voice signaling with `400`.
2. Older gateways returned an empty `{}` map instead of an exact CBOR `null` receipt on `200 /account/delete`, triggering the client’s uncertain-receipt safeguard.
:::

## 2. All-Platform Self-Service Account Deletion, CBOR `null` Receipt & 5-Platform Privacy Policy

- **Available on All Four Platforms**: Following macOS, self-service account deletion is now live on iOS/iPadOS, Windows ([`Client/windows/engine/account_deletion.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/account_deletion.go)), and Android ([`AccountDeletion.kt`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/AccountDeletion.kt)), protected by a 60s TLS-bound ML-KEM-1024 challenge and the `409 LAST_ADMIN` guard.
- **Exact 1-Byte CBOR `null` Receipt**: [`internal/httpapi/server.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) now returns an exact 1-byte CBOR `null` (`0xf6`) on `200 /account/delete` rather than `{}`. Clients wipe local credentials only after receiving that exact `null` receipt; on drop or uncertainty (`CLIENT_ACCOUNT_DELETION_UNCERTAIN`), they keep local identity intact and turn off auto sign-in.
- **82 Verified Inner Tunnel Routes**: Static route auditing now validates **82** inner tunnel paths, including `/account/delete/challenge` and `/account/delete`.
- **5-Platform Privacy Policy**: [`PRIVACY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md) was updated on `2026-12-27` to cover all five official platforms (macOS, iOS, iPadOS, Windows, and Android).
- **Explicit Approved Sign-In Step**: After an administrator approves a registration or recovery request, tapping **Check Status** shows a clear **Approved** confirmation screen before **Activate & Sign In** / **Unlock & Sign In**.

## 3. Unified Direct Attachment Sending, Client Polish & Android Chirp OSF Signing

- **Immediate Direct Attachment Sending Everywhere**: Selecting a photo or file in the system picker now begins encrypted upload immediately across all four platforms (retiring the extra recipient-review sheet; if the formal roster changes while picking, sending stops safely for re-selection).
- **iOS / iPadOS Audio & UI Refinements (`2026.12.28`, build `6`)**:
  - Locking or dimming the screen or switching apps **does not** auto-mute an active microphone; incoming/outgoing cellular or system calls or microphone preemption automatically leave the room (with updated `CLIENT_AUDIO_TAKEN_OVER` copy).
  - Supports mixing room audio with other media apps; defaults to speaker output and system language.
- **macOS Refinements (`2026.12.29`, build `33`)**: Polished pre-call sound settings, Menu Bar call controls, `⌘F` search focus in Space Management, and the approved sign-in confirmation screen.
- **Android Chirp OSF Release Certificate & `versionCode 1` Reset (`2026.12.27`, build `6`)**:
  - Introduces the dedicated **Chirp Open Source Foundation** release signing certificate (`CN=Chirp OSF, OU=Free Communication Project, O=Chirp Open Source Foundation`, valid `2026-12-27` to `2054-05-14` UTC, SHA-256 `4A95315BCC32340741FA1E229002F484AAC14C3DAE1E799831D99F9DE3CD0700`) with `versionCode` reset to `1` and no v3 lineage proof from older test keys—users on older builds must back up and uninstall first.
  - Toolchain updated to Gradle Wrapper `9.9.4` (GHSA-882j-w269-vr32), AGP `9.5.3`, Kotlin `2.5.0`, Compose BOM `2026.12.00`, CMake `4.4.5`, LiveKit Android `2.32.0` ([`livekit-2.32.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.32.0.patch)), and FFI `0.20.0`.
- **Windows Update (`2026.12.27.4`)**: Upgraded to `.NET 11 SDK 11.0.101+` (`global.json` + `Use-DevTools.ps1`), self-contained `.NET 11.0.1+` runtime verified by `Check-Payload.py`, Windows App SDK `2.7.2`, WebView2 `1.0.4443.33`, NAudio.Wasapi `3.4.0`, and QRCoder `1.10.0`, while removing legacy retired-SDK cleanup manifests.

## 4. Shared Core, Dependencies & 102 Error Codes

- **Shared Rust Core & Backend Dependencies**: Rust upgraded to **`1.101.0`**, unmodified upstream OpenMLS bumped to `a5570bdc`; Go stays on `1.27.5` with `pion/ice/v4 v4.4.11` and `modernc.org/libc v1.80.1` matched to `modernc.org/sqlite v1.64.0` (SQLite `3.54.1`); Apple updates SwiftNIO `2.106.1`, `swift-nio-http2 1.47.0`, `swift-collections 1.7.8`, `swift-system 1.9.1`, `nanopb 0.4.9.3`, and FFI `0.20.0`.
- **102 Error Codes**: Removed obsolete `CLIENT_ACCOUNT_DELETION_UNAVAILABLE` now that all four platforms support self-service account deletion, bringing the synced catalog to **102 codes** (see [Client Error Codes](/en/reference/error-codes)).

---

**Key References**: [`4dfd4ab`](https://github.com/YouZiFeiLe/Chirp/commit/4dfd4ab76a6be2fd06e649a63d1c93adda2232f4) · [`internal/httpapi/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) · [`internal/httpapi/server.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) · [`Client/windows/scripts/Prepare-LiveKit.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) · [`Client/android/patches/livekit-2.32.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.32.0.patch) · [`PRIVACY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md)
