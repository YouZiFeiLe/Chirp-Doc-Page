---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:19:59+08:00'
description: "Return from the tray, mute your mic, protect local accounts, update safely and follow a voice packet through the two Windows processes."
---

<script setup>
import DeviceAudioPath from '../../.vitepress/theme/components/DeviceAudioPath.vue'
</script>

# Chirp for Windows

**People may still hear you after you click ×.** By default, Chirp goes to the system tray and keeps your call and mic as they were. For privacy, click **Mute** in the call controls. To end a call, save any files you need, then leave the room.

[Install and check the file](/en/guide/clients#windows) · [First sign-in](/en/guide/first-call) · [Protect local accounts](#hello) · [Build for Windows](/en/development/clients#windows)

## Return to a call from the tray {#tray}

Look for Chirp near the clock on the taskbar. Expand the hidden icons if necessary. Right-click the icon for the menu.

| What you need | Choose |
| --- | --- |
| I’m waiting to be admitted | Check join progress |
| I’m already in a call | Return to call. The menu also shows your mic state |
| Just open the window | Open Chirp |
| Quit before updating | Exit Chirp |

Closing the window while Chirp is still checking your request can cancel it. If the menu offers no progress option, choose **Open Chirp** and check the room list. The mic stays off while you wait for admission. When you join a room in the foreground, Chirp tries to turn the mic on as you connect. [Learn how to listen without transmitting audio.](/en/guide/audio-and-profile) If the call connects while Chirp is in the tray, check your mic when you return. Unmute to speak.

To quit when you close the window, turn off **Minimize to tray on close** in **System settings**. Minimizing also preserves your mic state. **Locking Windows, disconnecting a Remote Desktop session or putting the PC to sleep interrupts your login and call.** Check your sign-in and rejoin the room when you return.

The taskbar preview hides the window contents. Before sharing your screen, put away private chats, account details and pairing codes.

## Sign in on this PC {#hello}

If you see **Continue**, select **Switch server or account**. If you’re already in the account picker, choose **Switch server** beside the site address. On the connection screen you’ll find **Settings** and **Scan from image**.

- **An invite arrived as a picture.** Choose **Scan from image** with one QR code per image. Light codes on dark backgrounds also work. Check the full link and site before continuing. [Compare the site root fingerprint](/en/guide/first-call#connect).
- **Let your phone authorize the PC.** Connect to the same site on the PC. In the account picker, expand **Add another account** if it’s shown, then choose **Pair this PC**. Open **Me** on your own phone, select the option to authorize a new device and scan the PC’s code. [Compare the numbers on both screens](/en/guide/devices#pair).
- **Still talking on your phone?** Automatic sign-in at launch leaves an active account alone. Choosing **Continue** manually can bring the account back to the PC and end the phone call. New identities have **Sign in automatically next time** selected by default.
- **Sharing a PC?** Use separate Windows accounts. Even with automatic sign-in off, someone using the same Windows account might still get in by clicking **Continue**. Avoid saving a Chirp identity on a borrowed PC.
- **Require another local check.** Enable **Windows Hello** in settings to protect all Chirp accounts saved by this Windows user. Before resetting Windows Hello, make sure you have another device or [a working recovery path](/en/guide/devices#recover). Deleting a site account requires system verification even if sign-in protection is off.

## Pasting a picture in chat can send it immediately {#paste}

Check who’s in the room first, especially when you’ve just switched back from another window.

| Key | In the message field |
| --- | --- |
| Enter | Send text. An input method composing characters gets Enter first |
| Shift + Enter | New line |
| Ctrl + V or Shift + Insert | Paste text if available. Without text, a single supported image may be sent immediately |

Pasted images must be previewable and fit within 20 MiB and 60 megapixels. For larger pictures, click the paperclip and **Choose a file** to send the original, up to 100 MiB.

**Want to keep a file you received?** Choose **Download now** or **Resume download** if shown. Once the download is complete, select **Save → Choose folder**. [Transfers and receipts](/en/guide/chat#transfer)

## Adjust audio {#audio}

Before joining, open **System settings → Sound and microphone → Devices & test**. In a call, that tab becomes **Devices & volume**. Use this tab for **Microphone volume**. For **Chirp playback volume**, open **Playback & alerts**. **Setting microphone volume to zero leaves the mic active. Click Mute to stop capture.**

Switching devices mutes your mic. Unmute to speak again. Restarting Chirp brings back the system default devices and keeps your microphone and playback volume settings.

The default under **Processing** is **Echo control & auto volume (recommended)**. Only that mode shows **Maximum boost for quiet voices**. If a quiet cough gets amplified too much, try lowering this setting. It goes from 0 to 50 dB. At 0, echo control and noise reduction stay on while adaptive boost turns off. If only one friend is too loud, right-click their card and [change their volume](/en/guide/audio-and-profile#one).

## Update without uninstalling {#update}

Chirp checks at launch. To check manually, open [**Settings** before sign-in](#hello) or **System settings** afterwards. Under **About Chirp**, select **Check for updates** by the version number. If there’s a newer build, choose **Open download page**. [Verify the installer](/en/guide/clients#windows), exit from the tray and install over the existing copy.

**Uninstalling removes this PC’s device identities, Chirp’s Windows Hello key, settings and cache.** Complete any first activation on this PC before uninstalling. For active accounts, pair another device and make sure you can sign in. Files and logs exported elsewhere are yours to manage. Uninstalling leaves the [site account](/en/guide/devices#delete-account) in place.

## Why does Task Manager show two processes? {#processes}

`Chirp.exe` handles the window, audio devices and microphone. It starts `Chirp.Protocol.exe` from the same folder to handle the connection, rooms and media transport. Both should be running. Ending just the second process cuts the connection the call needs.

<DeviceAudioPath platform="windows" />

::: details Source guide for developers
The [WinUI 3 project](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/Chirp.csproj) targets x64 and ships with .NET 11 and the Windows App SDK. The [window layout](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/DesktopState.cs) aims for 1,184 × 780 device-independent pixels with a minimum of 1,120 × 700. Both can shrink to fit the work area.

- The desktop process handles [devices and audio encoding](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/AudioService.cs). The default uses [Sonora](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/audio/src/lib.rs) for echo control, gain and limiting, then RNNoise.
- The [process bridge](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/ProtocolClient.cs) passes line-delimited UTF-8 JSON over the child process’s standard input and output. Audio doesn’t wait for a UI redraw. The [Go engine](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/voice.go) calls the [shared Rust library](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/abi_windows.go) for voice frame protection. A [build script](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) prepares LiveKit Go 2.20.1, Pion WebRTC 4.2.30 and DTLS 4.0.4 specifically for Windows.
- The [local directory](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/DesktopStorage.cs) is `%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\RoomSecurityV1`. The [identity store](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/vault.go) uses the current user’s [Windows data protection API](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/protect_windows.go). Use pairing or recovery to move to another PC. Copying this directory won’t transfer the identity.
:::

[Window and tray](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/MainWindow.xaml.cs) · [Windows Hello](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/LocalProtection.cs) · [Installer and uninstaller](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/installer/Chirp.iss)
