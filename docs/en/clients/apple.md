---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: "Chirp V6 Apple (macOS 2026.12.29 / iOS 2026.12.28) native architecture: DTLS 1.3 X25519MLKEM768, 5 LiveKit Swift patches & FFI 0.20.0, ChirpVoiceReceiver bridge, cross-device account deletion, and UI refinements."
---

# Apple Client (macOS / iOS)

The Apple client is Chirp V6's reference implementation (**macOS `2026.12.29` build `33`**, **iOS / iPadOS `2026.12.28` build `6`**). One Xcode workspace builds both **iOS / iPadOS 27.0+** and **macOS 27.0+ (Apple Silicon)** in Swift 6 strict concurrency, linking the shared Rust `1.101.0` core `ChirpMLSNative.xcframework`, updated SwiftNIO networking (`swift-nio 2.106.1`, `swift-nio-http2 1.47.0`, `swift-collections 1.7.8`, `swift-system 1.9.1`), and a five-patch build of LiveKit Swift `2.21.0` with FFI `0.20.0`.

<figure class="compact-figure">
  <img src="/images/mac-connect-dark.png" alt="macOS dark mode Chirp V6 Connect to Server view with Salt dark ocean-blue theme, seagull artwork, and top-right Settings" />
  <figcaption>macOS dark mode connect view featuring the Mac Salt dark palette (#131A22 canvas / #96CBFF accent) and welcome seagull art</figcaption>
</figure>

## Architecture Layers

| Layer | Key Files | Responsibilities |
| --- | --- | --- |
| **Transport, Clock & Media Hint** | `ServerConnection.swift`, `APIClient.swift`, `NetworkClock.swift`, `HTTP2.swift` | Connection URI parsing, 2s NTP clock gate, zero-redirect discovery, `WSS → Rust PQ TLS 1.3 → /session/profile → HTTP/2` tunnel, and `Chirp-Media-SDK: swift` on `/room/signal` for DTLS 1.3 `X25519MLKEM768` |
| **Identity, Trust Store v1 & Deletion** | `DeviceIdentityStore.swift`, `IdentitySetup.swift`, `StatusDirectory.swift`, `TrustBook.swift`, `SocialIdentity.swift` | Non-sync Keychain, bounded CBOR-seq directory, Trust Store v1 (48B `root_hash` + account notes + unverified cleanup), auto-generated 20-char password & `.chirpkey` read-back, **macOS & iOS self-service account deletion** |
| **Room Security & Rotation** | `ApplicationSession.swift`, `SmoothRoomJoin.swift`, `GroupSession.swift`, `RoomSecurity.swift`, `RoomReports.swift`, `RoomRotation.swift`, `RoomPresenceSounds.swift` | 10-slot eligibility auto-admission, 26B/42B/35B encrypted trust reports, bilingual downgrade warning + 300 ms uplink hold, seamless 60s same-roster rotation (ABI `74–76`) |
| **Media & Native Frame Bridge** | `LiveKitCallMedia.swift`, `VoiceSession.swift`, `VoiceAdapter.swift`, `ChirpVoiceReceiver.mm` | Single-PeerConnection signaling proxy, mandatory first-frame encryption, `chirp_voice_valid_source` checking, 40 ms lookback, RNNoise `0.2`, iOS call auto-leave & media mixing |
| **Admin, Notices & Logs** | `NativeAdministration.swift`, `LicenseNotices.swift`, `LicenseView.swift`, `ChirpLogStore.swift` | In-app 428 two-step confirmation (plus local biometric unlock on high-risk actions), 30-day cert alert, offline filterable Third-Party Notices & Privacy links, 12-table 24h `.chirplog` |

## Five LiveKit Swift `2.21.0` Patches

[`scripts/prepare-livekit-swift.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) verifies SHA-256 checksums for LiveKit Swift `2.21.0`, WebRTC `150.7871.10` (`45da21b2`), and Abseil `8fb4507d`, applies **5 strict `--fuzz=0` patches**, and stages `AdmittedSignal.swift`, `EncodedAudio.swift`, and `ChirpVoiceReceiver.mm` inside the SDK build tree:

| # | Patch | Purpose |
| --- | --- | --- |
| **1** | `livekit-audio-devices.patch` | Standalone audio capture, device routing, iOS listen-only route, `.default` mode speaker playback after mic test, room audio mixing with media apps, recording-conflict reporting, and input enumeration without opening capture |
| **2** | `livekit-native-dependencies.patch` | Aligns upstream FFI dependency from `0.13.4` to **`0.20.0`** |
| **3** | `livekit-nanopb-runtime.patch` | Updates embedded `nanopb` runtime from `0.4.9.2` to `0.4.9.3` |
| **4** | `livekit-voice-receiver.patch` | Adds native Objective-C++ `ChirpVoiceReceiver` target; installs outbound transform before attaching track, silences inbound track until bound, rejects RED |
| **5** | `livekit-admitted-signal.patch` | Binds one-shot tunnel transport `/room/signal` into SDK state machine while disabling direct connections, external ICE/STUN, redirects, SDK auto-reconnect, and remote unmute |

- **WebRTC DTLS 1.3 Hybrid PQ Negotiation**: [`Client/apple/MLS/Sources/ChirpMLS/HTTP2.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/Sources/ChirpMLS/HTTP2.swift) sends `Chirp-Media-SDK: swift` on `/room/signal`, mapped by Go to `ClientInfo.SWIFT` (without OS/device details) so LiveKit `1.14.1` answers as DTLS server and negotiates `DTLS 1.3 + X25519MLKEM768` with WebRTC `150.7871.10` (while retaining `X25519` fallback).

## First-Frame Protection & 40 ms Capture Lookback

```mermaid
flowchart TD
    A["Create or update WebRTC transport"] --> B{"sframeRequireFrameEncryption<br/>enabled?"}
    B -->|No| X["Reject setup or drop frame (never pass plaintext)"]
    B -->|Yes| C["Mute sender / silence receiver first<br/>install & read back encoded transform"]
    C --> D{"Track, media alias & round<br/>match active binding?"}
    D -->|No| X
    D -->|Yes| E["Transform frame via Rust chirp_voice_* inside valid permit"]
    E --> F{"Re-verify binding & permit<br/>before returning?"}
    F -->|No| X
    F -->|Yes| G["Deliver to network or audio decoder"]
```

- **Zero First-Frame Leak**: Installing a decryptor only in async application callbacks leaves a race window where initial media packets arrive unbound. `ChirpVoiceReceiver.mm` bridges the exact C++ ABI of `LiveKitWebRTC 150.7871.10` (including Chromium `libc++` by-value `std::unique_ptr` calling conventions) and sets `sframeRequireFrameEncryption` on initial offer, JOIN, and reconfiguration so unbound or expired packets are always dropped.
- **10 ms `ptime` Preference & 40 ms Capture Lookback**: `AdmittedSignal.swift` adds `a=ptime:10` when SFU SDP permits local Opus send with no explicit `ptime`. Because capture, encoding, and packetization run on separate queues, `ChirpVoiceReceiver.mm` tags the earliest PCM capture timestamp across queues and looks back across at least two non-empty prior packets covering **≥ 40 ms** of Opus RTP time (2 packets at 20 ms, 4 packets at 10 ms; empty DTX does not advance history) so pre-unmute or pre-rotation buffers can never leak under a newer permit.
- **RNNoise `0.2`**: Built deterministically via [`scripts/prepare-rnnoise.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-rnnoise.py).

## Keychain Isolation, iOS Refinements & macOS Desktop Capabilities

- **Non-Sync Keychain & Shared Defaults**: Device private keys, certificate chains, and the 32-byte friend sync key live in the non-iCloud Keychain (`cn.youzifeile.chirp.identity.v6`, `AfterFirstUnlockThisDeviceOnly`, secret items with `userPresence`). Both iOS and macOS default to system language and appearance, and legacy compatibility paths (embedded JPEG login avatars and legacy deletion workarounds) have been removed.
- **iOS / iPadOS Enhancements**:
  - **Single-Column Login & Headerless Main Tabs**: Removed the legacy iPad-only split login layout (square welcome art ships Mac-only) and removed top navigation title bars on the four main tabs for cleaner room, friend, account, and admin layouts.
  - **Bottom-Bar Chat & Half-Sheet Rotation**: Equal-width bottom call bar (`Mic`, `Output`, `Chat`, `Leave`), swipe right from the left edge to return from chat with draft preserved, portrait half-sheet rotation details, and unified consecutive chat bubble grouping.
  - **Audio & Session Rules**: Defaults to speaker on fresh install; screen lock / display off / backgrounding preserves an active mic (only pending permission requests cancel on lock); cellular/CallKit calls or mic preemption auto-leave the room; supports mixing room audio with media playback; entry chime 3s expiry starts after auto-mic finishes.
  - **Self-Service Account Deletion**: Full in-app account deletion in **Me**, sharing macOS’s OS authentication, exact CBOR `null` receipt check, uncertain-receipt preservation, and `LAST_ADMIN` guard.
  - **Foreground Privacy & Silent Recovery**: App-switcher privacy veil; 8-second silent `continuity` resume on brief transport drops, falling back to single biometric `only_if_idle` sign-in without ever auto-rejoining rooms or unmuting.
- **macOS Desktop & Official Store Packaging**:
  - **Window Layout & Shortcuts**: First launch opens at **`1130 × 750`** (preserving OS-restored window sizes), minimum content `1040 × 608`, sidebar `212–248 pt`; supports `⌘,` for settings, `⇧⌘F` for room/member search, `⌘F` for admin search, `⇧⌘M` to toggle chat, consecutive bubble grouping with hover details, and compact key-ring rotation popover.
  - **Menu Bar Seagull Panel**: Shows active room and mute state with quick reopen or quit; closing the main window mutes the mic while keeping the call connected.
  - **Mac App Store Build & Codeless Resource Bundle Signing**: Packaged via `./scripts/package-apple.sh macos-store` (`scripts/package-macos-store.py`) and `Client/apple/Scripts/prepare-macos-resource-bundles.py`.

<figure class="compact-figure">
  <img src="/images/mac-menu-call.png" alt="macOS Menu Bar seagull call panel showing In Call, room name, microphone muted state, and Return to Call button" />
  <figcaption>macOS Menu Bar seagull panel: inspect live call & mute state and jump back into the room even after closing the main window</figcaption>
</figure>

<div class="phone-gallery">
  <figure class="compact-figure">
    <img src="/images/ios-call-dark.png" alt="iPhone dark mode room call view showing E2EE Ready, member cards, and four equal-width bottom call controls" />
    <figcaption>iPhone dark mode room call view</figcaption>
  </figure>
  <figure class="compact-figure">
    <img src="/images/ios-sas.png" alt="iPhone 3x4-digit PQ-SAS device verification view" />
    <figcaption>iPhone 3×4-digit PQ-SAS verification</figcaption>
  </figure>
</div>

---

**Source references**: [`Client/apple`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple) · [`Client/apple/Package.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Package.swift) · [`Client/apple/MLS/Sources/ChirpMLS/HTTP2.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/Sources/ChirpMLS/HTTP2.swift) · [`scripts/prepare-livekit-swift.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) · [`Client/apple/Patches`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Patches) · [`Client/apple/Voice/ChirpVoiceReceiver.mm`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Voice/ChirpVoiceReceiver.mm)
