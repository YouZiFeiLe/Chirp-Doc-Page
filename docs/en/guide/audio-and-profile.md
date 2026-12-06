# Audio Settings, Noise Suppression & Profiles

Beyond baseline calls, all four Chirp clients expose fine-grained audio presets, Voice Activity Detection (VAD), per-member gain, and live-synced profile controls.

<AudioPipelineDiagram />

## Audio Processing Presets & RNNoise

Chirp ships **[RNNoise](https://jmvalin.ca/demo/rnnoise/)** neural noise suppression on every platform alongside three tailored processing presets under **Voice Settings**:

| Platform | Available Presets | Under the Hood & When to Switch |
| --- | --- | --- |
| **macOS / iOS** | **Apple System Processing + RNNoise (Default)**<br>Apple System Processing<br>WebRTC AEC + RNNoise | Pairs Apple hardware Echo Cancellation (AEC) / AGC with RNNoise (using [CallKit](https://developer.apple.com/documentation/callkit) on iOS). Switch to **WebRTC AEC + RNNoise** if external audio interfaces conflict with system processing. |
| **Windows** | **System Communication + RNNoise (Default)**<br>System Communication<br>Software AEC (Sonora) + RNNoise | Combines [WASAPI](https://learn.microsoft.com/windows/win32/coreaudio/wasapi), Rust Sonora (WebRTC AEC3 + AGC2), and `Chirp.RNNoise.dll`. Plays room audio as standard media (so Windows does not duck other apps; playback follows the default media device while capture follows the default communications microphone). Use **Software AEC (Sonora) + RNNoise** if laptop or USB drivers deliver weak hardware echo cancellation. |
| **Android** | **WebRTC AEC + RNNoise (Default)**<br>WebRTC Built-in NS<br>AEC Only | Runs via [Core-Telecom](https://developer.android.com/develop/connectivity/telecom/voip-app/telecom) and Chirp's JNI pipeline, defaulting non-headset playback to Speaker with quick Speaker / Earpiece / Headset route switching in the call bar. Defaults to WebRTC AEC + RNNoise; switch presets to compare natural voice clarity. |

::: tip Test your preset locally before joining a call
In **Voice Settings**, click **Local Mic Test** and **Stop & Listen** (mutually exclusive with active room calls—entering a room stops the test automatically). Speak for up to 10 seconds, then click **Stop & Listen** to hear the **last 3 seconds processed through your active noise suppression and VAD gate**.
:::

## Voice Activity Detection (VAD) & Gain Controls

- **VAD gate**: Off by default (continuous transmission while unmuted). When enabled, audio transmits only above your threshold:
  - Default threshold: **−45 [dBFS](https://en.wikipedia.org/wiki/DBFS)** (adjustable from **−80 dBFS to −10 dBFS**).
  - **Mute always wins**: Manually muting silences output regardless of room noise. The live input meter displays pre-gate levels so you can dial thresholds precisely.
  - Stored locally on device and preserved across reconnects and preset switches.
- **Mute vs. Deafen**: Muting stops your outgoing mic; **Deafen** stops all incoming remote audio and room join/leave chimes (without replaying missed chimes when un-deafened).
- **Per-member volume**: Adjust any participant locally between **0% and 200%** without affecting anyone else.

## Cross-Platform Window & Background Behavior

- **macOS**: Uses a single-instance single main window with an in-window blurred settings overlay (`⌘,`). Closing the window **keeps your call and chat drafts running in the background**; reopen the window to return to the same call, and press `Cmd + Q` to quit cleanly.
- **Windows**: Uses a single main window paired with a native system tray icon (left-click brings the window to front; right-click opens **Exit Chirp**). Clicking `×` on the main window **ends the call immediately and terminates both `Chirp.exe` and `Chirp.Protocol.exe`**, notifying peers right away. If Windows Hello login resumption is enabled and within the original expiry window, relaunching prompts Windows Hello to restore the account session (room re-entry is still required).
- **iOS / Android**: Calls and scheduled key rotations survive screen lock and backgrounding (Android uses Core-Telecom + foreground service), and returning while the process is alive skips extra prompts. If an external phone call, FaceTime call, or another app permanently takes over audio focus, Chirp automatically leaves the room and releases the mic (`CLIENT_AUDIO_TAKEN_OVER`). **Force-swiping Chirp out of Recents** terminates the call and RAM session immediately; if valid cold-launch resumption is stored within the 20-hour window, reopening prompts biometrics to resume (explicit sign-out or missing resumption falls back to Passkey).
- **Smooth join & mic intent preservation**: When trusted peers join an active room or media keys rotate smoothly, existing participants stay connected without interruption, and your explicit muted/unmuted mic choice before or during the call is preserved across setup and rotations.

## Display Name & Avatar

Edit your profile anytime—updates broadcast seamlessly mid-call **without resetting rooms or keys**:

- **Display name**: **1–80 characters** (any language or emoji), leading/trailing whitespace trimmed, invisible control chars blocked. Updating your display name never alters your ASCII login handle.
- **Avatar**: Server accepts static **JPEG** or **PNG** (clients auto-convert HEIC and resize locally to `512 × 512`), **< 5 MB (5,000,000 bytes)**, max **8,192 px** per side, and **≤ 4,194,304 pixels (~4 MP)**.

## Friends vs. Device Trust

Adding someone as a friend does **not** authorize encrypted calls:

| Concept | Scope | Controls Encryption Keys? |
| --- | --- | --- |
| **Friends List** | One-way contact bookmarking for quick social status checks. | **No.** Friend status alone grants zero cryptographic trust. |
| **Device Trust (SAS)** | Binds a friend's **account root identity + specific device public key** once via safety codes. | **Yes.** Every device present in a room must be mutually trusted before OpenMLS distributes media keys. |

In short: **Friends identify people; safety codes authenticate devices.** If a friend buys a new phone, they stay on your Friends list, yet everyone verifies their new device once.

## Language Preference, In-App Diagnostics & Diagnostic Logs

- **Interface language**: Choose **简体中文**, **English**, or **Follow System** under Settings. Switching takes effect immediately without dropping calls.
- **Call & Sign-in Diagnostics panel**: Built into all four clients (accessible from the room toolbar or Settings), displaying local read-only sign-in and device certificate countdowns, current admission expiry and next key rotation, attachment stream and upload/download counts, OS microphone permissions, active I/O devices, and per-peer packet loss, jitter, RTT, and latest authenticated voice timestamp—kept strictly on device and never uploaded.
- **Local diagnostic logs (`.chirplog`)**: **Off by default** and configurable both before and after login. When enabled, Chirp logs sanitized timing, status codes, and crypto frame stats locally on a **24-hour rolling window** (never chat plaintext, attachments, server URLs, Passkeys, or secrets). Click **Export Logs** to save a single 24h `.chirplog` archive, or **Clear Logs** anytime. [Client Log Specification](/en/reference/chirplog)
