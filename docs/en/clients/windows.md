---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Understand closing to the tray, muting, local account protection, safe updates, and how Windows splits UI, audio, and protocol work across two processes."
---

<script setup>
import DeviceAudioPath from '../../.vitepress/theme/components/DeviceAudioPath.vue'
</script>

# Chirp for Windows

**Clicking × in the top-right corner does not automatically mute you.** By default, Chirp tucks itself into the system tray while keeping both your call and your microphone state intact. To step away quietly, click **Mute** in the call bar; to end the call altogether, save any files you want to keep and leave the room.

[Install and check the file](/en/guide/clients#windows) · [First sign-in](/en/guide/first-call) · [Protect local accounts](#hello) · [Build for Windows](/en/development/clients#windows)

## Return to a call from the tray {#tray}

Look for the Chirp icon near the taskbar clock (expand the hidden-icons chevron if you don’t see it) and right-click to open the tray menu:

| What you need | Choose |
| --- | --- |
| Waiting to be admitted | Check join progress |
| Already in a call | Return to call (your live mic state is shown right alongside it) |
| Bring the window back | Open Chirp |
| Quit completely before updating | Exit Chirp |

Closing the window while Chirp is still validating your join request may cancel the attempt; if the tray menu shows no progress item, select **Open Chirp** and check the room list. Your mic stays off while waiting in the lobby, whereas joining a room in the foreground tries to unmute as soon as audio connects. [Learn how to join silently without transmitting.](/en/guide/audio-and-profile) If a call finishes connecting while Chirp is sitting in the tray, glance at the mic indicator when you reopen the window and unmute when you’re ready to speak.

Prefer closing the window to exit the app? Turn off **Minimize to tray on close** in **System settings**. Minimizing the window also preserves your current mic state. Note that **locking Windows, disconnecting a Remote Desktop session, or putting the PC to sleep interrupts both your sign-in and any active call**—verify your session and rejoin the room when you return.

Taskbar previews automatically hide window contents, though you should still tuck away private chats, account details, and pairing codes before sharing your screen.

## Sign in on this PC {#hello}

If launch lands on a single **Continue** button, click **Switch server or account**. From the account picker, click **Switch server** beside the site address to return to the connection screen, where **Settings** and **Scan from image** live.

- **Received a QR code image** — Choose **Scan from image** with one QR code per image (light codes on dark backgrounds work too). Inspect the full connection link and site address before continuing. [Compare the site root fingerprint](/en/guide/first-call#connect)
- **Authorize the PC with your phone** — Connect to the same site on the PC, expand **Add another account** if it’s collapsed, and choose **Pair this PC**. On your own phone, open **Me**, select the option to authorize a new device, and scan the PC’s QR code. [Verify the three groups of numbers on both screens](/en/guide/devices#pair)
- **Still on a call on your phone?** — Automatic sign-in at startup skips accounts that are already online elsewhere, whereas clicking **Continue** manually transfers the session to this PC and ends your phone call. New identities enable **Sign in automatically next time** by default.
- **Sharing a PC?** — Always use separate Windows user accounts. Even with automatic sign-in turned off, anyone logged into the same Windows account can still click **Continue** and enter your Chirp account. Avoid saving a Chirp identity on a borrowed machine.
- **Add an extra local gate** — Turn on **Windows Hello** in settings to protect every Chirp account saved under this Windows user. Before resetting Windows Hello, verify you have a spare device or [a working recovery path](/en/guide/devices#recover). Permanently deleting a site account triggers system verification regardless of whether sign-in protection is enabled.

## Pasting a picture in chat can send it immediately {#paste}

Glance at who is in the room before pasting—especially right after switching back from another window.

| Key | In the message field |
| --- | --- |
| Enter | Sends text (an active IME composing characters receives Enter first) |
| Shift + Enter | Inserts a new line |
| Ctrl + V or Shift + Insert | Pastes text if present; otherwise, a single supported image may be sent immediately |

Pasted images must be previewable and stay within 20 MiB and 60 megapixels. For larger images, click the paperclip and select **Choose a file** to send the original up to 100 MiB.

**Want to keep an incoming file?** Click **Download now** or **Resume download** if displayed; once the transfer finishes, choose **Save → Choose folder**. [See transfers and receipts](/en/guide/chat#transfer)

## Adjust audio {#audio}

Before joining a room, open **System settings → Sound and microphone → Devices & test**; once you’re in a call, that same tab becomes **Devices & volume**. Adjust **Microphone volume** here, and switch to **Playback & alerts** for **Chirp playback volume**. Keep one rule straight: **dragging microphone volume to zero leaves the mic capturing—click Mute to stop capture.**

Switching audio devices automatically mutes your mic; unmute again when you’re ready to speak. Restarting Chirp reverts to your system default devices while preserving your saved microphone and playback levels.

Under **Processing**, the default preset is **Echo control & auto volume (recommended)**, which is the only mode exposing **Maximum boost for quiet voices**. If soft sounds like a cough come through too loud, dial this down (range 0 to 50 dB)—at 0, adaptive boost turns off while echo control and noise suppression stay active. If just one friend sounds too loud, right-click their card and [adjust their volume individually](/en/guide/audio-and-profile#one).

## Update without uninstalling {#update}

Chirp checks for updates automatically at startup. To check manually, open [**Settings** before sign-in](#hello) or **System settings** afterward, locate **About Chirp**, and click **Check for updates** next to the version number. When a new build is available, click **Open download page**, [verify the installer](/en/guide/clients#windows), exit Chirp from the system tray, and install right over your existing copy.

**Uninstalling wipes this PC’s device identities, Chirp’s Windows Hello key, settings, and cache.** Finish any pending first-time activation before uninstalling; for active accounts, pair a second device and confirm you can sign in there first. Files and logs exported elsewhere remain yours to clean up, and uninstalling does not [delete your site account](/en/guide/devices#delete-account).

## Why does Task Manager show two processes? {#processes}

Seeing two Chirp entries in Task Manager isn’t a stray duplicate—it’s an intentional two-process isolation boundary. `Chirp.exe` owns the foreground desktop experience: the WinUI window, audio hardware devices, and local microphone capture and DSP. At launch it spawns `Chirp.Protocol.exe` from the same folder and delegates site connections, room state, end-to-end encryption, and media transport to that companion process. Both processes belong together; terminating `Chirp.Protocol.exe` leaves the UI window stranded with its call and site connection severed.

<DeviceAudioPath platform="windows" />

Separating UI and protocol work keeps real-time audio out of the render thread’s way and lets the transport and crypto stack evolve cleanly behind an explicit process boundary.

::: details Source guide for developers
The [WinUI 3 project](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/Chirp.csproj) targets x64 and bundles .NET 11 alongside the Windows App SDK. The [window layout](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/DesktopState.cs) targets 1,184 × 780 device-independent pixels with a 1,120 × 700 floor, shrinking automatically to fit smaller work areas.

- The desktop process runs [device management and audio encoding](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/AudioService.cs). Its default chain routes capture through [Sonora](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/audio/src/lib.rs) for echo control, gain, and limiting, followed by RNNoise.
- The [process bridge](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/ProtocolClient.cs) exchanges line-delimited UTF-8 JSON over the child process’s stdin/stdout pipes so audio scheduling never stalls behind UI redraws. The [Go protocol engine](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/voice.go) calls into the [shared Rust DLL](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/abi_windows.go) for voice frame protection, while a [Windows build script](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) stages LiveKit Go 2.20.1, Pion WebRTC 4.2.30, and DTLS 4.0.4.
- The [local data directory](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/DesktopStorage.cs) sits at `%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\RoomSecurityV1`, and the [identity store](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/vault.go) encrypts secrets via the current Windows user’s [Data Protection API (DPAPI)](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/protect_windows.go). Move accounts to a new PC through pairing or recovery—copying this directory won’t transfer an identity.
:::

[Window and tray](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/MainWindow.xaml.cs) · [Windows Hello](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/LocalProtection.cs) · [Installer and uninstaller](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/installer/Chirp.iss)
