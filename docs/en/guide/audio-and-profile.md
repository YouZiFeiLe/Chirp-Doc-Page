---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: Test your mic before joining, understand default mic ON & protective auto-mute, adjust 0%–200% per-peer volume, choose platform noise suppression presets (including Windows default software AEC3+AGC2+RNNoise), and manage avatars, nicknames, and account notes.
---

# Audio & Profile

Chirp V6 pairs real-time voice clarity with end-to-end encryption: pre-call microphone self-tests, platform-tuned noise suppression presets, 0%–200% per-peer volume, single-track crypto diagnostics, plus 240×240 avatars, nicknames, and account-level shared private notes.

<AudioPipelineDiagram />

## 1. Pre-Call Audio Setup & Mic Test

Listening-only requires no microphone permission; permission is requested when joining with mic ON, unmuting, or starting a mic test.

1. Outside a call, open **Audio Settings** (*Account → Pre-Call Audio* on iOS, *Account & Settings → Audio & Microphone* on Mac, *Audio Settings* on Android/Windows).
2. Choose input/output devices and your processing preset (persisted automatically).
3. Tap **Start Microphone Test**, speak briefly, and tap **Stop & Listen** within **10 seconds** to play back up to **3 seconds** of processed audio. Samples stay strictly in RAM—never uploaded or saved to disk.

## 2. Default Mic ON, Protective Mute & Per-Peer Volume (0%–200%)

- **Mic ON by Default (Cancelable While Connecting)**:
  - Joining or switching rooms requests microphone ON by default; tap **Cancel Mic** during connection if you prefer entering muted.
  - Turning off **Listen to Room Audio** (deafen) **only stops playback—it does not mute your microphone**. Always click **Mute** when you want to stop transmitting.
- **Protective Auto-Mute**:
  - Clients automatically mute your mic to avoid accidental hot-mic leaks on **screen lock, OS system mute, incoming phone call takeover, manual mic input change, external headset/Bluetooth route change**, as well as **closing the main window on macOS** or **closing to tray on Windows** (keeping the call connected via the Menu Bar / tray).
  - On **Android**, toggling **earpiece ↔ speaker** or switching built-in microphones **preserves your active mic state**.
  - On a room downgrade from Fully Verified to Restricted, clients also hold mic uplink up to `300 ms` while the bilingual warning plays.
- **Per-Peer Local Volume (0%–200%)**:
  - Tap any member card (headphone percentage on Mac) to adjust **0%–200%** in **5%** steps or locally mute that peer.
  - On **macOS**, boosting a peer above 100% keeps system cues at 100%, and setting a peer to 0% continues normal capture/reception while zeroing output gain. Stored per visit in RAM (survives rotations, resets on leave).

<figure class="compact-figure">
  <a href="/images/mac-volume.png" aria-label="Open full per-peer volume screenshot"><img src="/images/mac-volume.png" loading="lazy" alt="Chirp V6 per-peer local listening volume panel showing a 65% slider from 0% to 200%, local mute, and reset to 100% controls" /></a>
  <figcaption>Per-peer local volume panel (0%–200%, 5% steps): adjusts only your local playback without notifying peers.</figcaption>
</figure>

- **Reading Card Icons**: Crossed mic/speaker icons mean the peer turned them off; a **question mark (`?`)** indicates no fresh encrypted `audio_boxes` yet (normal briefly on join or network hiccups, steady across seamless rotations).

## 3. Noise Suppression Presets & VAD

### Apple (macOS / iOS / iPadOS)

| Preset | AEC & AGC | Noise Suppression | Best For |
| --- | --- | --- | --- |
| **Apple System + RNNoise (Default)** | Apple VoiceProcessingIO | System + bundled RNNoise `0.2` | Everyday voice clarity & strong ambient rejection |
| **Apple System Only** | Apple VoiceProcessingIO | System only | Natural voice tone or lower CPU use |
| **WebRTC AEC + RNNoise** | WebRTC software DSP | RNNoise (WebRTC NS off) | Fallback when OS policy disables VoiceProcessingIO |

### Windows & Android

- **Windows**: Now defaults to **Software Processing (Sonora AEC3 + AGC2 + RNNoise)** while keeping OS communications mode available as an option. Software AGC2 offers a **0–50 dB** cap in 1 dB steps (0 dB disables auto gain), plus manual input gain.
- **Android**: Uses `libchirp_audio.so` bundled RNNoise with Android Core-Telecom call routing.

### Voice Activity Detection (VAD)

Off by default; when enabled, defaults to **−45 dBFS** (adjustable **−80 to −10 dBFS**). Because mic capture remains active to meter levels, always tap **Mute** whenever you want zero capture.

## 4. Troubleshooting One Silent Peer & Room Switching

1. Confirm the call is ready, the peer isn’t muted, listening is enabled, the output device is correct, and local peer volume isn’t 0%.
2. Expand **Local Voice Reception** inside that peer’s volume panel to check subscription, network quality, packet loss, jitter, and **last cryptographically verified frame time** (receiving RTP packets alone does not mean decryption passed).
3. If one track stalls for 3 seconds, tap **Retry Receiving Audio** to reconnect only that track without dropping everyone else.
4. Switching rooms runs two `/room/preflight` checks (before and after confirming); if the second check fails, you stay in your original room.

## 5. Avatars, Nicknames & Account Private Notes

Open **Edit Profile** (*Account & Settings → Avatar & Nickname* on Mac):

- **Avatar**: Single static **JPEG, PNG, or HEIC/HEIF** (< 5,000,000 bytes, ≤ 8,192 px/side, ≤ 32 MP). Clients auto-orient and center-crop to **240×240 PNG** (≤ 240 KiB); the server re-encodes pixels to strip EXIF and keys `avatar_revision` by PNG SHA-384. Note that full square corners are uploaded even though circles are displayed.
- **Nickname**: `1–80` single-line characters (reserved words and URLs blocked), deduplicated via NFKC + case folding + whitespace collapse (immediately freed upon self-service account deletion; conflicts receive a random 8-char alphanumeric name).
- **Account-Level Shared Private Notes**: After in-room PQ-SAS verification, set a `1–80` character private note shared across all verified devices of that friend’s account and encrypted-synced across your own devices. Local **Remove Trust** immediately hides the private note for that device.
