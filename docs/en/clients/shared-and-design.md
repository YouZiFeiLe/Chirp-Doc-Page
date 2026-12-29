---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6 Salt v1.0.1 design system, shared day/night Tide & coastal seagull artwork, automated WCAG contrast checks, and the shared Rust 1.101.0 post-quantum core across Apple, Android, and Windows.
---

# Salt Design & Shared Core

All three Chirp V6 native platforms (Apple, Android, and Windows) unite around two common foundations: the **Salt (`v1.0.1`) visual system** and a **single shared Rust `1.101.0` post-quantum core (`Client/apple/MLS/native`)**. Each platform owns idiomatic native UI, audio hardware integration, and OS keystore security while sharing identical cryptography and state invariants.

## Cross-Platform Stack & Shared Core Matrix

<CrossPlatformMatrixDiagram />

## Salt (`v1.0.1`) Brand Palette & Visual System

Salt `v1.0.1` draws from a sea-salt seagull motif: broad low-saturation cool surfaces with crisp flat silhouettes, solid text containers (gradients reserved strictly for welcome backdrops and headers), and warm golden amber `#F2B445` reserved sparingly for the seagull beak and verification warnings.

### Seagull Mark Core Five Colors

<div class="swatch-grid">
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#CFE7EF;"></div>
    <div class="swatch-meta"><strong>Sea-Salt Base</strong><code>#CFE7EF</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#FCFCF7;"></div>
    <div class="swatch-meta"><strong>Warm Feather</strong><code>#FCFCF7</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#6F8390;"></div>
    <div class="swatch-meta"><strong>Slate Wing</strong><code>#6F8390</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#23323A;"></div>
    <div class="swatch-meta"><strong>Ink Eye</strong><code>#23323A</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#F2B445;"></div>
    <div class="swatch-meta"><strong>Golden Beak</strong><code>#F2B445</code></div>
  </div>
</div>

### Light & Dark Semantic Tokens Across Platforms

Because `#CFE7EF` against white yields only `~1.29:1` contrast, it is kept for the emblem backdrop and subtle selection tints. Primary controls deepen the same ocean-blue family for white labels in light mode, and lift to luminous sea-sky blue with deep ink labels in dark mode:

<div class="swatch-grid">
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#095EB5;"></div>
    <div class="swatch-meta"><strong>iOS Light Accent</strong><code>#095EB5</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#91CAFF;"></div>
    <div class="swatch-meta"><strong>iOS Dark Accent</strong><code>#91CAFF</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#0D5FB9;"></div>
    <div class="swatch-meta"><strong>Mac Light Accent</strong><code>#0D5FB9</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#155EB2;"></div>
    <div class="swatch-meta"><strong>Android Light Accent</strong><code>#155EB2</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#10634D;"></div>
    <div class="swatch-meta"><strong>E2EE / Success</strong><code>#10634D / #80E3C1</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#7F480D;"></div>
    <div class="swatch-meta"><strong>Waiting / Warning</strong><code>#7F480D / #FFCF83</code></div>
  </div>
  <div class="swatch-card">
    <div class="swatch-chip" style="background:#B0233F;"></div>
    <div class="swatch-meta"><strong>Revoke / Danger</strong><code>#B0233F / #FFA9B5</code></div>
  </div>
</div>

| Semantic Role | iOS / iPadOS (Light / Dark) | macOS (Light / Dark) | Android Base (Light / Dark) |
| --- | --- | --- | --- |
| Canvas (`canvas`) | `#F3F6FA` / `#0E151F` | `#F4F7FA` / `#131A22` | `#EEF2F7` / `#0C1520` |
| Primary Surface (`surface`) | `#FFFFFF` / `#1A2533` | `#FFFFFF` / `#1E2834` | `#FFFFFF` / `#152232` |
| Raised Surface (`raised`) | `#FFFFFF` / `#202E40` | `#FFFFFF` / `#222E3B` | Material 3 elevated |
| Primary Text (`ink`) | `#12243B` / `#F2F6FF` | `#13263B` / `#EFF5FC` | `#122338` / `#ECF3FC` |
| Secondary Text (`secondary`) | `#405570` / `#C2D1E4` | `#40566B` / `#C6D5E5` | M3 `onSurfaceVariant` |
| Accent (`accent`) | `#095EB5` / `#91CAFF` | `#0D5FB9` / `#96CBFF` | `#155EB2` / `#8AC5FF` (supports Dynamic Color) |
| Text on Accent (`onAccent`) | `#FFFFFF` / `#082542` | `#FFFFFF` / `#082443` | M3 `onPrimary` |
| Control Fill / Border | System semantic | `#FFFFFF` / `#2B3949`; border `#BCCBDB` / `#516780` | Material 3 controls |
| Disabled Fill / Text | System semantic | `#E9EDF2` / `#1C2632`; text `#5A687A` / `#ACBACA` | Material 3 disabled |
| Chat Canvas (`chatCanvas`) | `#F1F5FA` / `#111C2A` | `#F0F5F9` / `#18212D` | Canvas surface |

### Automated WCAG Contrast Verification

[`Client/apple/Tests/ChirpThemeTests.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Tests/ChirpThemeTests.swift) programmatically checks resolved sRGB contrast across 9 text roles on 10 iOS and 13 macOS surfaces, 101 gradient sample stops, speaking-halo composites, and white-camera overlays—enforcing **`≥ 4.5:1`** for normal text and **`≥ 3.0:1`** for graphical/input boundaries (macOS primary button `6.26:1` light / `9.14:1` dark; matrix text floor `5.11` / `5.44` on Mac, `5.09` / `5.32` on iOS):

| Pair (iOS / iPadOS) | Light Contrast | Dark Contrast |
| --- | ---: | ---: |
| Primary text / card | `15.66 : 1` | `14.30 : 1` |
| Secondary text / canvas | `7.04 : 1` | `11.81 : 1` |
| Primary button (rest / hover / press) | `6.40` / `8.10` / `9.96` | `8.94` / `10.93` / `7.18` |
| Room title / white-wave scrim | `6.02 : 1` | `7.73 : 1` |
| Speaking ring / halo minimum | `4.10 : 1` | `4.06 : 1` |
| Full matrix floor (text / graphics) | `5.09` / `3.16` | `5.32` / `3.61` |

### Shared Coastal & Tide Watercolor Artwork

Apple, Android (via Gradle `prepareTide`), and Windows all share the `2172 × 724` (`3:1`) day and night panoramas from [`ChirpTidePanorama.imageset`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Shared/Brand.xcassets/ChirpTidePanorama.imageset) plus **5 shared 4-cell coastal seagull watercolor atlases (20 poses)**—spanning Apple’s `ChirpAccountGulls`, `ChirpPreferences`, and `ChirpSoundAndSafety` alongside Windows’ `Coast.jpg`, `Welcome.png`, `Gulls.png`, and `SettingsGulls.png`. Artwork never doubles as a security indicator.

<figure class="compact-figure">
  <img src="/images/tide-day.jpg" alt="Chirp Salt daytime seagull and tide panorama artwork (2172 x 724)" />
  <img src="/images/tide-night.jpg" alt="Chirp Salt nighttime seagull and tide panorama artwork (2172 x 724)" style="margin-top:0.55rem;" />
  <figcaption>Shared ChirpTidePanorama day and night originals (2172 × 724) used across connect screens, room headers, and rotation details</figcaption>
</figure>

## Shared Rust Post-Quantum Core (`CHIRP_FRAME_ABI = 2`)

A single Rust **`1.101.0`** crate in [`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native) (pinning unmodified upstream OpenMLS rev `a5570bdc`) compiles into:
- **Apple**: `ChirpMLSNative.xcframework` (macOS / iOS / iOS Simulator static archives)
- **Android**: `libchirp_mls.so` (Rust core + `mls_jni.c` + `voice_receiver.cpp`; `arm64-v8a` only in Release, plus `x86_64` in Debug)
- **Windows**: `chirp_mls_native.dll` (called by `Chirp.Protocol.exe` & desktop runtime)

Through [`ChirpMLSNative.h`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h) (`CHIRP_FRAME_ABI = 2`), it exports `chirp_mls_call` (including Room Security & Seamless Rotation Ops **`70–76`**) and zero-copy `chirp_voice_*` frame transforms (including `chirp_voice_valid_source`) covering:
- **Inner PQ TLS 1.3 Client**: `rustls 0.23` restricted to `TLS_AES_256_GCM_SHA384` + `ML-KEM-1024` + `ML-DSA-87`, locking `chirp-room-security-v1` via `/session/profile`, and exporting 48-byte `EXPORTER-Chirp-v6-binding`.
- **PKI, Trust Store v1 & Backups**: COSE_Sign1 (`{1: -50}`) delegations, manifests, device cert chains (`≤8`), revocations, Format v2 `.chirpkey` (Argon2id + AES-256-GCM), bounded CBOR-seq directory checks, in-room 4-packet PQ-SAS, and Trust Store v1 (48B `root_hash` + 1–80 char account notes).
- **Group, Trust Reports & Seamless Rotation**: OpenMLS draft ciphersuite `0x0022` (zero classical fallback), pairwise `pqKK`, 26B/42B/35B encrypted trust & rotation boxes, `chirp-voice-tree-v2` seamless 60s rotation, 65,536-slot binary-tree per-frame voice ratchet with 32-slot / 500 ms OOO window, symmetric per-recipient MAC chat, and 256 KiB AES-256-GCM attachment records.
- **Sleep-Aware Clocks**: Permits and replay windows rely on monotonic wall-aware clocks so waking from OS sleep never misclassifies expired permits as valid.

## Cross-Platform Behavioral Contracts

- **WebRTC DTLS 1.3 Hybrid Post-Quantum Media**: All three clients send `Chirp-Media-SDK` (`swift`, `android`, `windows`) on `/room/signal` so LiveKit `1.14.1` negotiates `DTLS 1.3 + X25519MLKEM768` (with `X25519` fallback), while voice frame E2EE remains completely independent of DTLS group selection.
- **2-Second NTP Clock Gate**: Concurrent NTP (`UDP 123`) verification blocks login and device authorization whenever system clock skew exceeds 2 seconds.
- **Default Mic ON & Platform Audio Boundaries**: Joining or switching rooms requests microphone ON by default (cancelable while connecting), remote signaling can never unmute a mic, and room security downgrades hold uplink up to `300 ms`. Lock-screen and call-interruption behavior follows each platform’s audio rules cleanly (iOS keeps active mic across lock screen, auto-leaves on phone calls/mic preemption, and mixes media; macOS mutes on main-window close; Windows ends session on lock and mutes on close-to-tray; Android keeps mic across earpiece↔speaker).
- **Unified Direct Attachment Send & Cross-Platform Account Deletion**: All four clients send selected photos/files directly from the OS picker (halting for re-selection if the formal roster changes), open the login confirmation screen upon approval, and support in-app self-service account deletion.
- **Single Active Login per Account**: Signing in manually on a second device takes over the session cleanly; signing out keeps local vault identity while wiping local accounts clears stored keys and trust floors.
- **Unified Error Catalog (102 Codes)**: Client and server error codes live in [`Client/apple/Shared/ClientError.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientError.swift) and [`Errors.strings`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/Resources/en.lproj/Errors.strings), synced into [Client Error Codes](/en/reference/error-codes).

---

**Source references**: [`Client/apple/Shared/Views/ChirpTheme.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/Views/ChirpTheme.swift) · [`Client/apple/Tests/ChirpThemeTests.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Tests/ChirpThemeTests.swift) · [`Client/apple/MLS/native/Cargo.toml`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.toml) · [`Client/apple/MLS/native/include/ChirpMLSNative.h`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h)
