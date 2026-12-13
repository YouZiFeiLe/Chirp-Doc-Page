---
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
| **Transport & Clock** | `ServerConnection.swift`, `APIClient.swift`, `NetworkClock.swift` | Connection URI parsing, 2s NTP clock gate, zero-redirect discovery, `WSS → Rust PQ TLS 1.3 → HTTP/2` tunnel, and outer 1 MiB attachment chunks |
| **Identity & Trust Floors** | `DeviceIdentityStore.swift`, `IdentitySetup.swift`, `ClientLogin.swift`, `SocialIdentity.swift` | Non-sync Keychain, anti-rollback floors (site root, generation, auth revision, friend sync digest), `.chirpkey` read-back check, pairing protocol |
| **Room State Machine** | `ApplicationSession.swift`, `SmoothRoomJoin.swift`, `GroupSession.swift`, `RoomPresenceSounds.swift` | 10-slot waiting room, verification alert chimes (2 bursts of 3 beeps every ~5s), 60s rekey orchestration, ≤1s old-round grace |
| **Media & Native Frame Bridge** | `LiveKitCallMedia.swift`, `VoiceSession.swift`, `VoiceAdapter.swift`, `ChirpVoiceReceiver.mm` | Single-PeerConnection signaling proxy, mandatory first-frame encryption, 40 ms capture lookback, RNNoise `0.2`, device enumeration |
| **Space Management & Logs** | `NativeAdministration.swift`, `NativeAdminView.swift`, `DiagnosticsLog.swift` | In-app 428 two-step confirmation, 30-day online cert warning, and 12-table 24-hour `.chirplog` diagnostics |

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
- **macOS Behavior**:
  - Transport drops or expired authorization return directly to manual sign-in.
  - Single-instance desktop window with close-mutes protection, native sidebar keyboard navigation, and verified codeless resource-bundle signing (`check-project.py`).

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
