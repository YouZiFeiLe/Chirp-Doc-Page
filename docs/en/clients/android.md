---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: "Chirp V6 Android (2026.12.27 build 6) native architecture: LiveKit 2.32.0 + WebRTC DTLS 1.3 X25519MLKEM768, Chirp OSF signing certificate, self-service account deletion, libchirp_mls.so, and Coast motion."
---

# Android Client

Chirp Android V6 (**`2026.12.27` build `6`**, `versionCode 1`) is a pure Jetpack Compose client targeting **Android 15+ (API 35–37)** (`cn.youzifeile.chirp.android`), built exclusively for the `schema 102` / `chirp-room-security-v1` / `chirp-voice-tree-v2` backend with **zero legacy V5 fallback or identity migration**.

::: info Release Architecture, Chirp OSF Certificate & Hardware Scope
- **Release APKs bundle `arm64-v8a` only** to keep downloads lean; Debug builds additionally include `x86_64` for emulator testing. Both APKs pass ZIP and ELF 16 KiB page-alignment checks.
- **Unified Chirp OSF Release Certificate**: Starting `2026.12.27`, official Release builds standardize on `CN=Chirp OSF, OU=Free Communication Project, O=Chirp Open Source Foundation` (SHA-256: `4A95315BCC32340741FA1E229002F484AAC14C3DAE1E799831D99F9DE3CD0700`) and reset `versionCode` to `1`. Gradle verifies keystore certificate alignment whenever release signing is enabled. Because no APK v3 lineage proof connects older development keys, **upgrading from older-certificate APKs requires backing up recovery credentials and uninstalling first**.
- The protocol stack, bounded directory, DTLS 1.3 hybrid handshakes, encrypted trust reports, and seamless rotation are verified via Kotlin/JNI and isolated API 35 / API 37 emulators; physical phone acoustics and Bluetooth/wired headset hot-swapping continue to be verified on real hardware.
:::

## Core Modules & Native Libraries

**Gradle Wrapper `9.9.4`** + **Kotlin `2.5.0`** + **CMake `4.4.5`** + **NDK `30.0.16248370`** link the shared Rust `1.101.0` post-quantum core (including ABI Ops `70–76` and `chirp_voice_valid_source`), JNI bridge, and WebRTC frame callbacks into **`libchirp_mls.so`**, with fixed-model RNNoise in **`libchirp_audio.so`**:

| Area | Responsibilities & Highlights |
| --- | --- |
| **Tunnel, Profile & Media Hint** | Strict deterministic CBOR, `WSS → rustls PQ TLS 1.3 → POST /session/profile → HTTP/2` (static checks verify all **82** tunnel routes), 2s NTP clock gate, and `Chirp-Media-SDK: android` on `/room/signal` |
| **Storage, Approved Login & Account Deletion** | Isolated `LocalStorage` backed by Android Keystore; single-unlock cold auto-login; direct login confirmation via *Check Status* upon approval; pre-/post-login Privacy Policy links; full **self-service account deletion** (`AccountDeletion.kt`, verifying CBOR `null` receipts and preserving identity + disabling auto-login if uncertain) |
| **Trust Store v1, In-Room SAS & Admin** | Two QR flows only (`chirp://connect` & `chirp://pair`) with scan-first login (including inverted QR codes), in-room PQ-SAS, 48B `root_hash` Trust Store v1, *Free up space* pruning, local Remove Trust, read-only Blacklist, and in-app 428 Space Management |
| **Native Crypto & Frame Bridge** | `app/src/main/cpp/CMakeLists.txt`, `mls_jni.c`, `voice_receiver.cpp`: links `Client/apple/MLS/native` into JNI and WebRTC `150.7871.10` encoded-frame transforms |
| **Media, Seamless Rotation & Core-Telecom** | Eligibility auto-admission, 26B/42B/35B encrypted trust reports, bilingual downgrade cues + `300 ms` uplink hold, seamless 60s rotation, AndroidX **Core-Telecom**, and patched **LiveKit `2.32.0`** (FFI `0.20.0`) |
| **Chat & Direct Attachments** | Per-recipient MAC room chat, **direct send immediately after picking photos or files** (queue & cancel kept; roster change prompts re-selection), 1 MiB resumable chunks, SAF export, and automatic cache wipe on leave |

## Patched LiveKit `2.32.0`, DTLS 1.3 Hybrid PQ & Audio Routing

[`Client/android/livekit/build.gradle.kts`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/livekit/build.gradle.kts) verifies upstream checksums before applying [`Client/android/patches/livekit-2.32.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.32.0.patch) and pinning `livekit-ffi-android 0.20.0`:

- **WebRTC DTLS 1.3 `X25519MLKEM768`**: [`ChirpHttp.kt`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/ChirpHttp.kt) sends `Chirp-Media-SDK: android` on `/room/signal`, mapped by Go to `ClientInfo.ANDROID` (`Protocol: 16`). With LiveKit `1.14.1` and WebRTC `150.7871.10` (hybrid groups enabled by default), Android acts as DTLS client and negotiates `DTLS 1.3 (0xFEFC)` + `X25519MLKEM768 (0x11ec)` (1120B server share), retaining `X25519` compatibility.
- **Single-Connection Isolation & `stopStandard`**: Routes room signaling strictly through `/room/signal`, disables autonomous SDK reconnection, and stops revoked outbound tracks via WebRTC `stopStandard` to prevent premature SDP m-line recycling during rapid mute/unmute cycles.
- **AudioRecord Startup Race Guard**: [`RoomMedia.kt`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/RoomMedia.kt) waits for a fresh WebRTC read-thread callback (within the 3s budget) and re-checks authorization and device state before enabling live capture.
- **Default Mic ON & Earpiece↔Speaker Continuity**: Joining requests mic ON (cancelable while connecting); toggling **earpiece ↔ speaker** preserves active mic state, while external headset changes, lock screen, or cellular calls require manual re-unmuting.

## Coast Theme, Shared Artwork, Motion & Privacy Mask

- **Shared Coastal & Seagull Artwork**: Gradle `prepareTide` packages both Apple day/night panoramas, Apple’s three watercolor brand atlases, and shared Windows coastal art (5 four-cell atlases, 20 poses), loaded on demand via `CoastalArtwork.kt` with Compose BOM `2026.12.00`.
- **Unified Transitions & Adaptive Icon**: [`ChirpMotion.kt`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/ChirpMotion.kt) standardizes tab slides, detail pushes, bottom-up room sheets, and expand animations; standard and round launcher entries share one adaptive icon (`mipmap-anydpi/ic_chirp_launcher.xml`) with monochrome layer support.
- **Floating Nav & Recents Privacy Overlay**: Compact floating bottom nav (with scroll inset clearance on settings), hinge-aware adaptive rail on foldables/tablets, amber return-to-call bar when Restricted, and privacy overlay in Android’s recents switcher.

## Build Toolchain

Uses **Gradle Wrapper `9.9.4`**, AGP `9.5.3`, **Kotlin `2.5.0`**, `JDK 27` (Java 17 bytecode), `compileSdk 37.2` / `targetSdk 37` / `minSdk 35`, `NDK 30.0.16248370`, **`CMake 4.4.5`**, Python 3, Git, `patch`, and **Rust `1.101.0`** (`aarch64-linux-android` & `x86_64-linux-android`). See [Building Clients](/en/development/clients) for `scripts/check-android.py` and build commands.

---

**Source references**: [`Client/android`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/android) · [`Client/android/app/build.gradle.kts`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts) · [`Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/ChirpHttp.kt`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/ChirpHttp.kt) · [`Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/AccountDeletion.kt`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/AccountDeletion.kt) · [`Client/android/patches/livekit-2.32.0.patch`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/patches/livekit-2.32.0.patch) · [`scripts/check-android.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/check-android.py)
