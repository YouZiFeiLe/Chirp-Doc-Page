---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Test your mic before joining, check per-platform lock-screen, call-interruption, and audio-mixing rules, adjust 0%–200% per-peer volume, choose platform noise suppression presets, and manage avatars, nicknames, and account notes.
---

# Audio & Profile

Chirp V6 pairs real-time voice clarity with end-to-end encryption: pre-call microphone self-tests, platform-tuned noise suppression presets, 0%–200% per-peer volume, single-track crypto diagnostics, plus 240×240 avatars, nicknames, and account-level shared private notes.

<AudioPipelineDiagram />

## 1. Pre-Call Audio Setup & Mic Test

Listening-only requires no microphone permission; permission is requested when joining with mic ON, unmuting, or starting a mic test.

1. Outside a call, open audio settings:
   - **iPhone / iPad**: **Me → Pre-Call Audio Settings** (during a call, use **Me → Audio Settings**; the bottom-bar output button switches playback routes).
   - **Mac**: Press `⌘,` or open **Account & Settings → Audio & Microphone** under **Devices & Mic Test** (switches to **Devices & Volume** during a call).
   - **Android / Windows**: Open **Audio Settings**.
2. Choose input/output devices and your processing preset (persisted automatically).
3. Tap **Start Test / Start Microphone Test**, speak briefly, and tap **Stop & Listen** within **10 seconds** to play back up to **3 seconds** of processed audio (on Mac, mic test is blocked while mic volume is `0%`; on iOS, speaker playback switches to normal playback mode for full volume). Samples stay strictly in RAM—never uploaded or saved to disk.

<figure class="product-figure">
  <a href="/images/mac-sound-precall.png" aria-label="Open full macOS pre-call audio settings screenshot"><img src="/images/mac-sound-precall.png" loading="lazy" alt="Chirp V6 macOS Audio & Microphone settings showing Devices & Mic Test and Audio Processing tabs, Microphone 100% slider, Start Test button, Speaker & Headphones slider, and join/leave cues toggle" /></a>
  <figcaption>macOS pre-call “Audio & Microphone → Devices & Mic Test”: tune independent Chirp mic/playback volumes (0%–200%) and audition noise suppression locally.</figcaption>
</figure>

## 2. Default Mic ON, Platform Lock-Screen / Call Rules & Per-Peer Volume (0%–200%)

- **Mic ON by Default (Cancelable While Connecting)**:
  - Joining or switching rooms requests microphone ON by default; tap **Cancel Mic** during connection if you prefer entering muted.
  - Turning off **Listen to Room Audio** (deafen) or setting volume to `0%` **does not stop microphone capture**. Always click **Mute** when you want to stop transmitting.

### Lock Screen, Background, Phone Calls & Output Routing by Platform

Audio session and call-interruption behavior differs meaningfully across operating systems:

| Platform | Lock Screen / Background / Close Window | Calls or Mic Preemption | Output, Mixing & Route Switches |
| --- | --- | --- | --- |
| **iPhone / iPad** | **Screen off, lock screen, and app switching do NOT auto-mute an active mic** (tap Mute explicitly; muted stays muted across lock/unlock; only a pending mic-permission request cancels if locked before granted) | Incoming/outgoing cellular or CallKit calls, or another app preempting the microphone, **automatically leave the room** (even before answering); rejoin manually afterward | First install **defaults to speaker** (connected headsets keep their route; manual choices persist). **Mixes room voice** with video/music played in other apps |
| **macOS** | **Closing the main window (`⌘W` / red button) mutes the mic while keeping the call active**; minimizing/hiding preserves mic state | When audio is interrupted, an optional **Listen after recovery** toggle restores playback only—never auto-unmuting | Playback > 100% boosts voice/mic-test only while keeping cues at 100%; device disconnects show fallback notices |
| **Android** | Requires manual re-unmuting after lock screen or background interruptions; call notification supports mute/hang-up | Telecom call takeover or external input changes require manual re-unmuting; waits for WebRTC read-thread callback before opening mic | Toggling **earpiece ↔ speaker** **preserves your active mic state**; Bluetooth/wired headset changes trigger protective mute |
| **Windows** | Screen lock, session disconnect, or sleep **ends the active login and call**; closing to tray mutes mic while minimizing keeps mic state | Tray menu offers **Return to Room** (preserving mic state); network recovery never auto-rejoins rooms or unmutes | Defaults to software Sonora AEC3 + AGC2 + RNNoise with manual input gain |

- On a room downgrade from Fully Verified to Restricted, all four clients hold mic uplink up to `300 ms` while the bilingual warning plays.

### Per-Peer Local Volume (0%–200%)

- Tap any member card (click `ⓘ` or right-click on Mac) to open **Member Details**, adjusting **0%–200%** in **5%** steps or locally muting/resetting to `100%`.
- Setting a peer to `0%` continues normal reception while zeroing output gain. Stored per visit in RAM (survives rotations, resets on leave).

<figure class="product-figure">
  <a href="/images/mac-volume.png" aria-label="Open full macOS member details & per-peer volume screenshot"><img src="/images/mac-volume.png" loading="lazy" alt="Chirp V6 macOS Member Details dialog showing 175% local volume slider (0%–200%), Mute Peer, Reset to 100%, Local Voice Reception diagnostics, and Verified status" /></a>
  <figcaption>Member Details & per-peer local volume (0%–200%, 5% steps): adjusts only your local playback while giving quick access to reception diagnostics and verification.</figcaption>
</figure>

- **Reading Card Icons**: Crossed mic/speaker icons mean the peer turned them off; a **question mark (`?`)** or “Audio status unknown” indicates no fresh encrypted `audio_boxes` yet (normal briefly on join or network hiccups, steady across seamless rotations).

## 3. Noise Suppression Presets & VAD

### Apple (macOS / iOS / iPadOS)

| Preset | AEC & AGC | Noise Suppression | Best For |
| --- | --- | --- | --- |
| **Apple System + RNNoise (Default)** | Apple VoiceProcessingIO | System + bundled RNNoise `0.2` | Everyday voice clarity & strong ambient rejection |
| **Apple System Only** | Apple VoiceProcessingIO | System only | Natural voice tone or lower CPU use |
| **WebRTC AEC + RNNoise** | WebRTC software DSP | RNNoise (WebRTC NS off) | Fallback when OS policy disables VoiceProcessingIO |

### Windows & Android

- **Windows**: Defaults to **Software Processing (Sonora AEC3 + AGC2 + RNNoise)** while keeping OS communications mode available as an option. Software AGC2 offers a **0–50 dB** cap in 1 dB steps (0 dB disables auto gain), plus manual input gain.
- **Android**: Uses `libchirp_audio.so` bundled RNNoise with Android Core-Telecom call routing.

### Voice Activity Detection (VAD)

Off by default; when enabled, defaults to **−45 dBFS** (adjustable **−80 to −10 dBFS**). Because mic capture remains active to meter levels, always tap **Mute** whenever you want zero capture.

## 4. Troubleshooting One Silent Peer & Room Switching

1. Confirm the call is ready, the peer isn’t muted, listening is enabled, the output device is correct, and local peer volume isn’t 0%.
2. Expand **Local Voice Reception** inside that peer’s details panel to check subscription, network quality, packet loss, jitter, and **last cryptographically verified frame time** (receiving RTP packets alone does not mean decryption passed).
3. If one track stalls for 3 seconds, tap **Retry Receiving Audio** to reconnect only that track without dropping everyone else.
4. Switching rooms runs two `/room/preflight` checks (before and after confirming); if the second check fails, you stay in your original room.

## 5. Avatars, Nicknames & Account Private Notes

Open **Edit Profile** (*Me / Account & Settings → Edit Profile*):

- **Avatar**: Single static **JPEG, PNG, or HEIC/HEIF** (< 5,000,000 bytes, ≤ 8,192 px/side, ≤ 32 MP). Clients auto-orient and center-crop to **240×240 PNG** (≤ 240 KiB); the server re-encodes pixels to strip EXIF and keys `avatar_revision` by PNG SHA-384. Note that full square corners are uploaded even though circles are displayed.
- **Nickname**: `1–80` single-line characters (reserved words and URLs blocked), deduplicated via NFKC + case folding + whitespace collapse (immediately freed upon self-service account deletion; conflicts receive a random 8-char alphanumeric name).
- **Account-Level Shared Private Notes**: After in-room PQ-SAS verification, set a `1–80` character private note shared across all verified devices of that friend’s account and encrypted-synced across your own devices. Local **Remove Trust** immediately hides the private note for that device.
