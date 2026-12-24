---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: "Chirp V6 Android native client architecture: Android 15+ Jetpack Compose Coast UI, ARM64-only Release APK, libchirp_mls.so (Rust + JNI + WebRTC frame bridge), LocalStorage isolation, scan-first login, and Core-Telecom."
---

# Android Client

Chirp Android V6 (`2026.12.22`, `versionCode 51`) is a pure Jetpack Compose client targeting **Android 15+ (API 35–37)** (`cn.youzifeile.chirp.android`), built exclusively for the `schema 102` / `chirp-room-security-v1` / `chirp-voice-tree-v2` backend with **zero legacy V5 fallback or identity migration**.

::: info Release Architecture & Hardware Testing Scope
- **Release APKs bundle `arm64-v8a` only** to keep downloads lean; Debug builds additionally include `x86_64` for emulator testing.
- The protocol stack, bounded directory, encrypted trust reports, and seamless same-roster rotation (including R08/R09 checks) are verified via Kotlin/JNI and emulator suites. Because emulator `AudioRecord` cannot substitute for physical hardware, real-device microphone capture, acoustic echo cancellation, and Bluetooth/wired headset hot-swapping continue to be verified on physical phones.
:::

## Core Modules & Native Libraries

CMake `4.1.2` + NDK `30.0.16248370` link the shared Rust post-quantum core (including ABI Ops `70–76` and `chirp_voice_valid_source`), JNI bridge, and WebRTC frame callbacks into **`libchirp_mls.so`**, with fixed-model RNNoise in **`libchirp_audio.so`**:

| Area | Responsibilities & Highlights |
| --- | --- |
| **Tunnel & Profile Pinning** | Strict deterministic CBOR, `WSS → rustls PQ TLS 1.3 → POST /session/profile → HTTP/2`, 2-second NTP clock gate |
| **Isolated Storage & Single-Unlock Auto-Login** | Identities live in an isolated `LocalStorage` namespace backed by Android Keystore; cold-start auto-login completes cleanly with a single biometric/lock-screen unlock |
| **Trust Store v1, In-Room SAS & Admin** | Two QR flows only (`chirp://connect` & `chirp://pair`) with scan-first login (including inverted QR codes), in-room PQ-SAS, 48B `root_hash` Trust Store v1, local Remove Trust, read-only Blacklist, and in-app 428 Space Management |
| **Native Crypto & Frame Bridge** | `app/src/main/cpp/CMakeLists.txt`, `mls_jni.c`, `voice_receiver.cpp`: links `Client/apple/MLS/native` into JNI and WebRTC encoded-frame transforms |
| **Media, Seamless Rotation & Core-Telecom** | Eligibility auto-admission, 26B/42B/35B encrypted trust reports, bilingual downgrade cues + `300 ms` uplink hold, seamless 60s rotation, AndroidX **Core-Telecom**, and patched LiveKit `2.31.0` |
| **Chat & Attachments** | Per-recipient MAC room chat, 1 MiB resumable chunks, SAF export, and automatic cache wipe on leave |

## Patched LiveKit `2.31.0` & Audio Routing

[`Client/android/livekit/build.gradle.kts`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/livekit/build.gradle.kts) verifies upstream checksums before applying [`Client/android/patches/livekit-2.31.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.31.0.patch):

- Routes room signaling strictly through `/room/signal` inside the PQ tunnel and blocks direct public reconnection.
- Hooks WebRTC encoded frames directly into `voice_receiver.cpp` inside `libchirp_mls.so`.
- **Default Mic ON & Earpiece↔Speaker Continuity**: Joining requests mic ON (cancelable while connecting); switching between **earpiece ↔ speaker** or built-in microphones **preserves mic state**, while external headset changes, lock screen, or cellular calls apply protective auto-mute.

## Coast Theme, Floating Nav & Recents Privacy Mask

- **Floating Bottom Nav & Amber Return Bar**: Compact floating bottom nav on phones, adaptive rail & hinge-aware split panes on tablets/foldables, plus a persistent return-to-call bar that turns amber whenever the active room is Restricted.
- **Recent-Tasks Privacy Overlay**: Applies a brand privacy overlay in Android’s recents switcher so chat text and SAS digits never leak into system thumbnails.
- **Dynamic Color & Shared Artwork**: Supports Material You Dynamic Color while preserving native seagull brand colors; Gradle `prepareTide` packages `ChirpTidePanorama.imageset` directly from `Client/apple/Shared/Brand.xcassets`.

## Build Toolchain

Uses Gradle Wrapper, `JDK 27` (Java 17 bytecode), `compileSdk 37.2` / `targetSdk 37` / `minSdk 35`, `NDK 30.0.16248370`, `CMake 4.1.2`, Python 3, Git, `patch`, and Rust `1.100.1` (`aarch64-linux-android` & `x86_64-linux-android`). See [Building Clients](/en/development/clients) for `scripts/check-android.py` and build commands.

---

**Source references**: [`Client/android`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/android) · [`Client/android/app/build.gradle.kts`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts) · [`Client/android/patches/livekit-2.31.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.31.0.patch) · [`scripts/check-android.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/check-android.py)
