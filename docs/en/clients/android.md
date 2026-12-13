---
description: "Chirp V6 Android native client architecture: Android 15+ Jetpack Compose Material 3, libchirp_mls.so (Rust + JNI + WebRTC frame bridge), LiveKit 2.31.0 patch, and Core-Telecom."
---

# Android Client

Chirp Android V6 is a native **Android 15+ (API 35–37)** Jetpack Compose / Material 3 application (`cn.youzifeile.chirp.android`, targeting `arm64-v8a` and `x86_64`) talking directly to the V6 Go server (`schema 101`) with **zero legacy V5 code paths, identity imports, or protocol downgrade logic**.

::: info Current Verification Status
Android V6 has been installed and verified on **API 35 and API 37 emulators** in standard portrait layouts, with Go gateway, Rust/JNI, and local LiveKit integration verified using temporary identities and synthetic audio. **Physical-device microphone capture, acoustic quality, and real Bluetooth/wired headset handoffs remain ongoing hardware verification items** (see instrumented suites under [`Client/android/app/src/androidTest`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/android/app/src/androidTest)).
:::

## Module & Native Library Architecture

CMake `4.1.2` and NDK `30.0.16248370` link the shared Rust core, JNI glue, and WebRTC encoded-frame callbacks into one **`libchirp_mls.so`**, alongside **`libchirp_audio.so`** for pinned RNNoise:

| Area | Key Sources | Implementation Details |
| --- | --- | --- |
| **Tunnel & Serialization** | `Protocol.kt`, `Cbor.kt`, `ChirpHttp.kt` | Strict deterministic CBOR, `WSS → rustls PQ TLS 1.3 → HTTP/2` tunnel, 2s NTP clock gate |
| **Identity Vault & Auth** | `IdentityVault.kt`, `IdentitySetup.kt`, `ActiveAccount.kt`, `Authorization.kt` | Isolated V6 local store, anti-rollback floors, OS biometric/lockscreen unlock, `.chirpkey` read-back verification |
| **Friends, Pairing & Admin** | `DevicePairing.kt`, `Friends.kt`, `Administration.kt` | `chirp://connect` / `verify` / `pair` URIs, 3×4-digit PQ-SAS, encrypted friend table sync, in-app 428 Space Management |
| **Native Crypto & Frame Bridge** | `app/src/main/cpp/CMakeLists.txt`, `mls_jni.c`, `voice_receiver.cpp` | Links `Client/apple/MLS/native` directly into JNI calls and WebRTC per-frame crypto hooks |
| **Media & Telecom** | `SmoothJoin.kt`, `SecureGroup.kt`, `CallService.kt`, `RoomMedia.kt` | 10-slot waiting room, ordered event stream, AndroidX **Core-Telecom** call session/routing, patched LiveKit `2.31.0` |
| **Chat & Attachments** | `RoomChat.kt`, `RoomAttachments.kt`, `AttachmentDocuments.kt`, `AttachmentTransport.kt` | Roster-scoped MAC chat, 1 MiB resumable chunks, Storage Access Framework export, auto-wipe on room leave |

## Patched LiveKit `2.31.0` & Audio Routing

[`Client/android/livekit/build.gradle.kts`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/livekit/build.gradle.kts) verifies the upstream archive digest and applies [`Client/android/patches/livekit-2.31.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.31.0.patch):

- Routes room signaling exclusively through the admitted tunnel `/room/signal`, blocking direct connections and autonomous reconnects.
- Binds encoded audio frames into `voice_receiver.cpp` inside `libchirp_mls.so` (WebRTC upgrades require re-checking native C++ vtable layouts across both `arm64-v8a` and `x86_64`).
- Drives speaking indicators from **authenticated receive timestamps + locally decoded audio level**, never untrusted remote metadata.
- **Quick Output Toggle (`RoomAudioOutputButton.kt`)**: When both earpiece and speaker are available, tap switches between them and long-press opens the full picker; when Bluetooth/wired audio is connected, tap opens the picker directly without altering listen or mute states.

## Salt Material 3, Dynamic Color & Adaptive Layouts

- **Palette & Brand Protection**: Light base `#F6FAFA` / `#165F7A`, dark base `#0F1B22` / `#94D2ED`, supporting Android **Wallpaper Dynamic Color** and system contrast levels. Brand marks, launcher icons (`mipmap-anydpi-v33`), splash screen, and privacy cover render via untinted `Image` assets (guarded by `BrandMarkTest.kt`) so dynamic theming never tints the seagull emblem.
- **Shared Tide Panoramas**: The Gradle `prepareTide` task packages the exact day and night `2172 × 724` originals directly from `Client/apple/Shared/Brand.xcassets/ChirpTidePanorama.imageset` without duplicating binaries or needing Xcode, decoded on demand by `TideArtwork.kt`.
- **Phone, Tablet & Foldable (`AdaptivePane.kt`)**: Uses bottom navigation on compact phones and a navigation rail on wide/short screens; supports side-by-side directory/details and call/chat panes respecting vertical foldable hinges so controls are never obscured, gracefully falling back to single-pane under large font scales or horizontal folds.
- **Accessibility**: Monospace 3×4-digit PQ-SAS (`0042-0900-0007` preserves leading zeros for digit-by-digit TalkBack), decoupled waiting-room countdown announcements, keyboard-aware form scrolling, persistent return-to-call bar, and just-in-time permission prompts.

## Toolchain Requirements

Requires Gradle Wrapper, `JDK 27` (Java `17` bytecode target), `compileSdk 37.2` / `targetSdk 37` / `minSdk 35`, `NDK 30.0.16248370`, `CMake 4.1.2`, Python 3, Git, `patch`, and Rust (`aarch64-linux-android` & `x86_64-linux-android`). See [Native Client Builds](/en/development/clients).

---

**Source references**: [`Client/android`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/android) · [`Client/android/app/build.gradle.kts`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts) · [`Client/android/patches/livekit-2.31.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.31.0.patch) · [`Client/android/app/src/main/cpp/CMakeLists.txt`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/cpp/CMakeLists.txt)
