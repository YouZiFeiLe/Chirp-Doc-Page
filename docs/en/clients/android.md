---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Set up Chirp on Android, manage permissions and audio outputs, handle screen locks and calls, check update signing, and follow the native audio startup pipeline."
---

<script setup>
import DeviceAudioPath from '../../.vitepress/theme/components/DeviceAudioPath.vue'
</script>

# Chirp for Android

[Install the APK](/en/guide/clients#android) · [First sign-in](/en/guide/first-call) · [Switch outputs](#output) · [Lock screen and calls](#background) · [Update](#update) · [Build locally](/en/development/clients#android)

The official APK on the download page targets **64-bit ARM devices running Android 15 or later**. Make sure you have a secure screen lock enabled before you start—Chirp delegates identity unlocking and registration submission to your system lock screen.

## What permissions do I need? {#permissions}

- **Camera** — Only required when scanning a QR code in person. If someone sent you the code as an image, import it straight from your phone. In the preview screen, expand **Check the server root fingerprint** and confirm both the address and full root fingerprint with the administrator before tapping **Confirm and connect**.
- **Text invitation** — Tap **Enter code**, paste the entire invite string, and [expand **Check the server root fingerprint**](/en/guide/first-call#connect) to verify the address and full fingerprint with the admin. Stop immediately if anything doesn’t match. Keep in mind that **both Review server and the keyboard’s Done key can initiate the connection right away**.
- **Local network** — On Android API 37 and later, grant local network access when connecting to a home or office site. If you connect via a domain name and no system prompt appears, request it from **Settings → Local network** inside Chirp. If you previously declined and can’t re-trigger the prompt, long-press the Chirp launcher icon, open **App info**, and enable it under **Permissions**.
- **Microphone** — Optional if you only want to listen. You’ll be prompted when running a [local mic test](/en/guide/audio-and-profile#test) or unmuting in a room. If permission is granted yet nobody can hear you, check Android’s global microphone toggle in system privacy settings.

During registration, save the recovery file and the password file separately. Chirp immediately reads both back to verify them; continue once you see **Backup ready**, or follow the [backup checklist](/en/guide/first-call#backup) if verification stalls. **Do not delete the pending request on this phone until first activation finishes.**

When moving to a new phone, choose **Pair this device** or **Recover account** under **Already have an account?** (expand **Other ways to sign in** if it’s collapsed). [Switch devices or finish an interrupted pairing](/en/guide/devices)

## Earpiece, speaker and headphones {#output}

Right beside the mic toggle sits the audio output button. Labels like **Speaker** and **Earpiece** tell you **where your next tap will route audio**. Tap once for a quick switch, or press and hold to open **Output device** and inspect the active route; when there’s no quick toggle target, a single tap opens the picker as well.

In landscape orientation or with larger font scales, the button may collapse to an icon alone—press and hold whenever you’re unsure where audio is going. If two Bluetooth headsets share the same display name, rename or switch them in Android’s Bluetooth settings first.

- Switching between earpiece and speaker normally leaves your mic state untouched, though it’s still worth checking the bottom bar after plugging, unplugging, or switching inputs. If the mic turned off, tap **Mic** when you’re ready to talk.
- On speaker, your phone’s volume buttons adjust media volume while Chirp is in the foreground; on earpiece or headphones, they control call volume. To adjust a single friend’s loudness, tap their member card and drag **Listening volume**.
- Experiment with the [noise reduction presets](/en/guide/audio-and-profile#presets) under **Me → Audio settings**; arrival and departure chimes have their own toggle. Putting your phone’s ringer on silent does not mute your microphone.

## Check your mic before locking the phone {#background}

**By default, Chirp tries to unmute as soon as audio connects when you join or switch rooms.** You can cancel while waiting—tap **Cancel unmute** to stay in the room as a listener, or tap **Mute** once you’re live. If chat fills the screen, return to the voice screen via the top-left arrow or mute straight from Android’s system call notification.

| What happened | What to do |
| --- | --- |
| Locked the screen, switched apps, or opened the photo picker | An active call keeps capturing audio—mute first for privacy. Leaving the app before the initial unmute finishes can cancel that attempt |
| Muted by system | Unmute in Android’s system call controls first, then tap unmute inside Chirp |
| Android paused microphone access | Chirp has turned your mic off; unmute again once the mic is free |
| Listening interrupted | Tap **Resume listening**. Your mic stays off until you explicitly unmute |
| A phone call or another app took over recording | Chirp leaves the room automatically; rejoin once recording is available again. Ordinary music playback does not trigger this |

Backing out to the room list does not end a call. To disconnect cleanly, leave the room and confirm, or hang up from the system call notification. **[Save any attachments you want to keep](/en/guide/chat#save) before leaving.**

## Updates, signing and clearing local data {#update}

Chirp checks for updates in the background at launch. To check manually, open **Settings** before sign-in or **Me** afterward, find **Chirp version** under **About Chirp**, and tap **Check for updates**; when a newer build is ready, tap **Open download page**.

For release `2027.1.1` build `1`, the internal Android `versionCode` is `7`. If Android refuses to install an update, either a higher `versionCode` is already installed or the signing certificates don’t match. [Inspect the actual APK](/en/guide/clients#android) before taking action—locally compiled APKs generally use a different signing key.

**Never uninstall or clear local accounts just to force an upgrade through.** Your local identity is anchored in [Android Keystore](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/IdentityVault.kt). Before retiring a phone, pair your replacement and verify sign-in there; if you’re the sole administrator, confirm the spare device can open the admin console.

If you do need to [clear local account data](/en/guide/devices#sign-out), verify first that every account on the device can sign in or recover elsewhere. **Clearing wipes every Chirp account stored on this phone.**

1. Before signing in, open **Settings** and tap **Clear local account data** under **General**.
2. Read the warning and toggle **I can sign in to or recover each account another way**.
3. Tap **Unlock and clear** and complete the system authentication prompt.

This deletes locally saved accounts, trust records, pending requests, and cached attachments, while leaving exported backups, app preferences, and diagnostic logs intact. Permanently [deleting a site account](/en/guide/devices#delete-account) is a separate action.

## Android shows an active call. Why isn’t the mic live yet? {#pipeline}

Seeing an active call badge in Android’s status bar does not mean audio is cleared to transmit. Before a single frame leaves the device, two independent clearances have to line up: the OS has to settle audio routing so the capture thread is actually pulling fresh PCM samples, and the room protocol layer has to hold an unbroken transmit lease for the current membership. Plug in a headset, and for a brief window Android is still re-binding the hardware microphone—the call UI is already up, while the recording reader thread hasn’t yet seen a real frame from the new input.

<DeviceAudioPath platform="android" />

Under the hood, the [call service](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/CallService.kt) registers Chirp with Android’s system call controls via AndroidX Core-Telecom, while the [audio startup pipeline](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/RoomMedia.kt) acts as a strict launch gate: it waits until the capture reader is actively pumping frames, then re-validates fresh input, the selected processing mode, and transmit permission. If any invariant drops mid-handoff, the unmute aborts cleanly rather than leaking stale or half-initialized audio. Because this state machine is tightly coupled to OS audio routing, real confidence only comes from testing on physical hardware across earpiece, speaker, Bluetooth, and wired headsets.

::: details Source guide for developers
- The [app build](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts) sets minimum API 35 and target API 37. Release builds package `arm64-v8a` only; Debug builds add `x86_64`. The public source snapshot omits the release signing directory, and reference-certificate verification runs only when both a signing config and the reference certificate are present.
- The [LiveKit Android build](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/livekit/build.gradle.kts) verifies the SDK 2.32.0 source archive before applying Chirp’s patch. The [version catalog](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/libs.versions.toml) pins WebRTC 150.7871.10 and LiveKit FFI 0.20.0.
- The [native CMake build](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/cpp/CMakeLists.txt) links the JNI bridge, WebRTC frame hooks, and the shared Rust library into `libchirp_mls.so`, while a separate `libchirp_audio.so` ships RNNoise.
- The [Recents preview guard](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/TaskPreview.kt) obscures app contents in the task switcher, though you still need to guard against screenshots, screen recordings, and external cameras.
:::

[Local network access](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/LocalAccess.kt) · [Output control](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/RoomAudioOutputButton.kt) · [Interruptions and recovery](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/CallController.kt) · [Update check](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/ReleaseChecker.kt)
