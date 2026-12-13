---
description: Run pre-call microphone tests, separate mute vs deafen, adjust per-member 0%–200% volume, switch RNNoise presets, diagnose single-track silence, and edit your 240×240 avatar and nickname.
---

# Audio Tuning & Profile

Chirp V6 integrates low-latency audio processing directly with its per-frame post-quantum encryption pipeline: offering pre-call local mic testing, three selectable noise-suppression presets, per-member 0%–200% local volume, single-track voice diagnostics, and synced 240×240 avatars.

<AudioPipelineDiagram />

## 1. Pre-Call Sound Settings & Local Mic Test

Listening to a room never requires microphone permission; Chirp requests microphone access only when you manually unmute or start a local mic test.

1. While not in a call, open **Me → Pre-Call Audio Settings** (iOS/iPadOS), **Account & Settings → Audio & Microphone** (Mac), or **Audio Settings** (Android/Windows).
2. Choose your input device, output device, and audio processing preset (saved for future calls).
3. Select **Start Microphone Test**, speak briefly, and tap **Stop and Listen** within **10 seconds** to play back up to the last **3 seconds** of processed audio. Samples stay strictly in local RAM—never uploaded or written to disk.

## 2. Mute, Deafen & Per-Member Volume (0%–200%)

- **Mute and Deafen Are Independent**:
  - You always join muted and unmute manually after E2EE is ready.
  - Turning off **Listen to Room Audio** (Deafen) **only pauses local playback—it does not mute your microphone**. Always click **Mute** when you want to stop transmitting.
  - Switching tabs or minimizing never drops your call. **Closing the main macOS window mutes your microphone while keeping the call active**; Windows defaults to muting and minimizing to the system tray (configurable in Settings).
- **Switching Output Devices**:
  - On iPhone and Android, tap the quick output button to toggle earpiece/speaker (long-press on Android for full device picker), or choose Bluetooth/wired peripherals from **Output**.
- **Per-Member Local Volume**:
  - Tap any verified member card (or the headphone percentage on Mac) to adjust their local playback volume from **0% to 200%** in **5% steps**, or tap **Mute Locally**.
  - Unmuting restores the previous non-zero volume; **Reset to 100%** restores default gain. Preferences stay in local memory for the current room visit, survive key rotations, and reset upon leaving.

<figure class="compact-figure">
  <a href="/images/mac-volume.png" aria-label="Open full-size per-member volume control screenshot"><img src="/images/mac-volume.png" loading="lazy" alt="Chirp V6 per-member local volume slider set to 65% with 0% to 200% scale, Mute Locally, and Reset 100% buttons" /></a>
  <figcaption>Per-member local playback volume (0%–200%, 5% increments): affects only what you hear locally.</figcaption>
</figure>

- **Reading Card Icons**: A slashed mic/speaker means off; a **question mark (`?`)** means no fresh encrypted audio status box (`audio_boxes`) has been received yet (normal right after join or key rotation). Status icons are self-reported by peers and never prove someone is actually listening or alone.

## 3. Noise Suppression Presets & Voice Activation (VAD)

### Apple Presets (macOS / iOS / iPadOS)

| Preset | Echo Cancellation & AGC | Noise Suppression | Best For |
| --- | --- | --- | --- |
| **Apple System Processing + RNNoise (Default)** | Apple VoiceProcessingIO | System processing followed by bundled RNNoise `0.2` | Most rooms—strong echo control plus deep noise suppression |
| **Apple System Processing (No RNNoise)** | Apple VoiceProcessingIO | System noise suppression only | More natural timbre or minimal CPU usage |
| **WebRTC Echo Cancellation + RNNoise** | WebRTC software AEC/AGC | WebRTC NS disabled; handled by RNNoise | Fallback when device audio policy disallows Apple system processing |

### Windows & Android Processing

- **Windows**: Defaults to system communications processing (optionally stacked with RNNoise); the software preset chains **Sonora AEC3** + **AGC2** (configurable 1 dB cap from **0 to 50 dB**, with 0 dB disabling adaptive gain) + RNNoise, plus a manual **Input Gain** multiplier.
- **Android**: Uses `libchirp_audio.so` bundled RNNoise integrated with Android Core-Telecom routing.

### Voice Activation (VAD)

- Off by default. When enabled, defaults to **−45 dBFS** (adjustable from **−80 to −10 dBFS**). Lower the threshold if quiet speech clips; raise it if ambient noise triggers capture.
- While unmuted with VAD on, Chirp still captures locally to measure audio level—always use **Mute** (which overrides everything) when you want guaranteed silence.

## 4. Diagnosing Single-Peer Silence & Room Switching

1. **Check Basics**: Confirm **End-to-end encryption ready**, the peer is unmuted, your local listening is on, the right output device is selected, and their local volume is above 0%.
2. **Inspect Local Voice Reception**: Inside the peer’s volume panel, expand **Local Voice Reception** to inspect subscription state, network quality, received/lost packets, jitter, and the **timestamp of the most recently authenticated voice frame**. Receiving RTP packets does not mean frames passed cryptographic verification.
3. **Single-Track Retry**: If one peer’s track stays unready for ≥ 3 seconds, tap **Retry Receiving Voice** to rebind that track without interrupting other speakers. If the entire LiveKit connection drops, leave and rejoin the room.
4. **Two-Pass Check When Switching Rooms**: Selecting **Switch to This Room** preflights the target room first; confirming **Leave and Request Join** runs a second preflight before leaving your current room. If the second check fails, your active call remains intact. Once your old slot is released, rejoining your previous room requires a fresh join request.

## 5. Custom Avatars & Nicknames

Open **Me → Edit Profile** (or **Account & Settings → Edit Avatar & Nickname** on Mac):

### Avatars

- Accepts a single static **JPEG, PNG, HEIC, or HEIF** under **5,000,000 bytes**, ≤ **8192 px** per side, and ≤ **32 MP** total.
- Clients normalize orientation and center-crop to a **240 × 240 PNG** (≤ 240 KiB); the Go server re-encodes from raw pixels (stripping EXIF metadata) and computes `avatar_revision` as the SHA-384 of the stored PNG bytes.
- **Heads-up**: Avatars display as circles in lists, but **the full square image (including corners) is uploaded**. The server and other signed-in members can view your avatar; unverified room devices continue displaying status icons instead.

### Nicknames

- Single-line text (**1–80 characters**); reserved administrative titles and link formats are rejected.
- Uniqueness uses NFKC normalization, case folding, and whitespace collapsing (pending requests do not reserve names; approved unactivated and banned accounts still hold their names).
- If a collision occurs upon approval or rename, the server assigns a unique **8-character alphanumeric nickname** which you can later change. Renaming never alters device trust or friends’ private device labels.
