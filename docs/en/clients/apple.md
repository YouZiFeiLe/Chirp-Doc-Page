---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: "Chirp V6 Apple (iOS / iPadOS / macOS 27+) native architecture: 5 LiveKit Swift 2.21.0 patches, ChirpVoiceReceiver C++ ABI bridge, first-frame encryption, 40ms lookback, RNNoise, and non-sync Keychain."
---

# Apple Client (macOS / iOS)

The Apple client is Chirp V6's reference implementation. One Xcode workspace builds both **iOS / iPadOS 27.0+** and **macOS 27.0+ (Apple Silicon)** in Swift 6 strict concurrency, linking the shared Rust core `ChirpMLSNative.xcframework` and a five-patch build of LiveKit Swift `2.21.0`.

<figure class="compact-figure">
  <img src="/images/mac-connect-dark.png" alt="macOS dark mode Chirp V6 connect view with Salt dark ocean-blue theme and night Tide panorama" />
  <figcaption>macOS dark mode connect view featuring the Mac Salt dark palette (#131A22 canvas / #96CBFF accent) and night Tide panorama</figcaption>
</figure>

## Architecture Layers

| Layer | Key Files | Responsibilities |
| --- | --- | --- |
| **Transport & Clock** | `ServerConnection.swift`, `APIClient.swift`, `NetworkClock.swift` | Connection URI parsing, 2s NTP clock gate, zero-redirect discovery, `WSS → Rust PQ TLS 1.3 → /session/profile → HTTP/2` tunnel, and outer 1 MiB attachment chunks |
| **Identity & Trust Store v1** | `DeviceIdentityStore.swift`, `IdentitySetup.swift`, `StatusDirectory.swift`, `TrustBook.swift`, `SocialIdentity.swift` | Non-sync Keychain, bounded CBOR-seq directory, Trust Store v1 (48B `root_hash` + account notes + unverified cleanup), auto-generated 20-char password & `.chirpkey` read-back, Mac self-service account deletion |
| **Room Security & Rotation** | `ApplicationSession.swift`, `SmoothRoomJoin.swift`, `GroupSession.swift`, `RoomSecurity.swift`, `RoomReports.swift`, `RoomRotation.swift`, `RoomPresenceSounds.swift` | 10-slot eligibility auto-admission, 26B/42B/35B encrypted trust reports, bilingual downgrade warning + 300 ms uplink hold, seamless 60s same-roster rotation (ABI `74–76`) |
| **Media & Native Frame Bridge** | `LiveKitCallMedia.swift`, `VoiceSession.swift`, `VoiceAdapter.swift`, `ChirpVoiceReceiver.mm` | Single-PeerConnection signaling proxy, mandatory first-frame encryption, `chirp_voice_valid_source` checking, 40 ms lookback, RNNoise `0.2`, default mic ON & protective mute |
| **Admin, Notices & Logs** | `NativeAdministration.swift`, `LicenseNotices.swift`, `LicenseView.swift`, `ChirpLogStore.swift` | In-app 428 two-step confirmation (plus local biometric unlock on high-risk actions), 30-day cert alert, offline filterable Third-Party Notices & Privacy links, 12-table 24h `.chirplog` |

## Five LiveKit Swift `2.21.0` Patches

[`scripts/prepare-livekit-swift.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) verifies SHA-256 checksums for LiveKit Swift `2.21.0`, WebRTC `45da21b2`, and Abseil `8fb4507d`, applies **5 strict `--fuzz=0` patches**, and stages `AdmittedSignal.swift`, `EncodedAudio.swift`, and `ChirpVoiceReceiver.mm` inside the SDK build tree:

| # | Patch | Purpose |
| --- | --- | --- |
| **1** | `livekit-audio-devices.patch` | Standalone audio capture, device routing, iOS listen-only route, and input enumeration without opening capture |
| **2** | `livekit-native-dependencies.patch` | Aligns upstream FFI dependency from `0.13.4` to `0.18.0` |
| **3** | `livekit-nanopb-runtime.patch` | Updates embedded `nanopb` runtime from `0.4.9.2` to `0.4.9.3` |
| **4** | `livekit-voice-receiver.patch` | Adds native Objective-C++ `ChirpVoiceReceiver` target; installs outbound transform before attaching track, silences inbound track until bound, rejects RED |
| **5** | `livekit-admitted-signal.patch` | Binds one-shot tunnel transport `/room/signal` into SDK state machine while disabling direct connections, external ICE/STUN, redirects, SDK auto-reconnect, and remote unmute |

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

## Keychain Isolation, Foreground Recovery & Platform Differences

- **Non-Sync Keychain**: Device private keys, certificate chains, and the 32-byte friend sync key are stored under service `cn.youzifeile.chirp.identity.v6` with `AfterFirstUnlockThisDeviceOnly` (never synced to iCloud); secret entries require `userPresence` (Face ID / Touch ID / device passcode). Multiple local accounts per site are isolated cleanly.
- **iOS Background Privacy & Silent Recovery**:
  - Covers the UI with a Salt privacy veil in the app switcher so screenshots never leak chats or SAS digits.
  - If the transport drops or authorization expires while the process remains alive, iOS ends the old session/call cleanly; returning to the foreground attempts silent recovery within **8 seconds** using the unlocked identity and in-memory continuity token (with one `400 ms` retry on transport error), falling back to a single biometric prompt with `only_if_idle`. Recovery **never auto-rejoins rooms, unmutes, or replays requests**.
- **macOS Desktop & Official Store Packaging**:
  - **Menu Bar Seagull Panel**: Displays active room, mic status, and unread messages with quick mute, reopen, or leave actions; closing the main window mutes the mic while keeping the call connected.
  - **Unified iOS & Mac UI**: Shares login, application-progress, and account layouts alongside `ChirpAccountGulls`, `ChirpPreferences`, and `ChirpSoundAndSafety` coastal artwork, plus *About Chirp*, GitHub, [Privacy Policy](/en/privacy), and filterable offline Third-Party Notices (`LicenseView.swift`).
  - **Self-Service Account Deletion**: Built into macOS *Account & Settings → Delete Account* with 60s ML-KEM challenge and `LAST_ADMIN` guard.
  - **Mac App Store Build & Codeless Resource Bundle Signing**: Packaged via `./scripts/package-apple.sh macos-store` (`scripts/package-macos-store.py`) and `Client/apple/Scripts/prepare-macos-resource-bundles.py`.

<div class="phone-gallery">
  <figure class="compact-figure">
    <img src="/images/ios-call-dark.png" alt="iOS dark mode voice call view showing E2EE Ready, speaking halos, and mute controls" />
    <figcaption>iOS dark mode room call view</figcaption>
  </figure>
  <figure class="compact-figure">
    <img src="/images/ios-sas.png" alt="iOS 3x4-digit PQ-SAS device verification view" />
    <figcaption>iOS 3×4-digit PQ-SAS verification</figcaption>
  </figure>
</div>

---

**Source references**: [`Client/apple`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple) · [`Client/apple/Package.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Package.swift) · [`scripts/prepare-livekit-swift.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) · [`Client/apple/Patches`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Patches) · [`Client/apple/Voice/ChirpVoiceReceiver.mm`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Voice/ChirpVoiceReceiver.mm) · [`Client/apple/Shared/DeviceIdentityStore.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/DeviceIdentityStore.swift)
