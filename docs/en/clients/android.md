---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:06:04+08:00'
description: "Set up the Android app, switch between speaker and earpiece, handle a lock or interruption, and check for updates. Follow the native audio path."
---

<script setup>
import DeviceAudioPath from '../../.vitepress/theme/components/DeviceAudioPath.vue'
</script>

# Chirp for Android

[Install the APK](/en/guide/clients#android) · [First sign-in](/en/guide/first-call) · [Switch outputs](#output) · [Lock screen and calls](#background) · [Update](#update) · [Build locally](/en/development/clients#android)

The APK on the download page is for **64-bit ARM devices running Android 15 or later**. Set up a secure screen lock first. Chirp asks you to unlock when submitting a registration request or using a saved identity.

## What permissions do I need? {#permissions}

- **Camera** — Needed for scanning in person. You can import a QR code already on the phone. In the preview, expand **Check the server root fingerprint** and compare the address and full root fingerprint with the administrator. Tap **Confirm and connect** only if they match.
- **Got a text invitation?** Tap **Enter code** and paste the whole link. [Expand **Check the server root fingerprint**](/en/guide/first-call#connect) and compare the address and full fingerprint with the administrator. Stop if anything differs. **Both Review server and the keyboard’s Done key can connect immediately.**
- **Local network** — On Android API 37 and later, allow access when connecting to a home or office server. If you’re using a domain name and see no prompt, open **Settings → Local network** in Chirp. If you declined and can’t request access again, press and hold the Chirp icon, open App info and check Permissions.
- **Microphone** — You can decline and still listen. You’ll need access for a [local mic test](/en/guide/audio-and-profile#test) or to speak. If permission is on but the mic is silent, check the system microphone switch in privacy settings.

Save the recovery file and password separately when you register. Chirp tries to read both back. Continue when you see **Backup ready**, or follow the [backup steps](/en/guide/first-call#backup) if it doesn’t appear. **Keep the request on this phone until first activation.**

On a new phone, choose **Pair this device** or **Recover account** under **Already have an account?** Expand **Other ways to sign in** if it’s collapsed. [Switch devices or finish an interrupted pairing](/en/guide/devices).

## Earpiece, speaker and headphones {#output}

The output button is next to the mic. **Speaker** and **Earpiece** name the **destination** of your next tap. Tap to switch or press and hold to check the current selection under **Output device**. If there’s no quick alternative, a tap also opens the list.

In landscape or with large text, you may see just the icon. Press and hold to find out where the sound will go. If two headsets share a name, rename or switch them in Android settings.

- Switching between the earpiece and speaker usually leaves your mic as it was. Check the bottom bar after a switch, especially if you changed inputs or connected or removed a headset. If the mic is off, tap **Mic** to speak again.
- On speaker, use the phone’s volume keys with Chirp in the foreground to adjust media volume. With the earpiece or headphones, check call volume. To change one friend’s volume, open their member card and adjust **Listening volume**.
- Try [noise reduction options](/en/guide/audio-and-profile#presets) under **Me → Audio settings**. Arrival and departure sounds have a separate switch. Silencing your ringtone won’t mute your mic.

## Check your mic before locking the phone {#background}

**By default, Chirp tries to turn the mic on when you join or switch rooms and audio connects.** You can cancel while waiting. If you see **Cancel unmute**, tap it to stay and listen. Once live, tap **Mute**. If chat fills the screen, go back to the call with the top-left arrow or mute from the system call notification.

| What happened | What to do |
| --- | --- |
| Locked the screen, switched apps or opened the photo picker | An active call can keep using your mic. Mute first for privacy. If you leave the app during the first attempt to unmute, that attempt can be canceled |
| Muted by system | Unmute in the system call controls first, then turn the mic on in Chirp |
| Android paused microphone access | Chirp has turned the mic off. Turn it back on once available |
| Listening interrupted | Tap **Resume listening**. The mic stays off until you turn it back on |
| A system call or another app took over recording | Chirp leaves the room. Rejoin when recording is available again. Playing music alone won’t trigger this behavior |

Returning to the room list can leave a call running. To end it, leave the room and confirm, or hang up from the system notification. **[Save attachments](/en/guide/chat#save) before leaving.**

## Updates, signing and clearing local data {#update}

Chirp checks for updates in the background at launch. For a manual check, open **Settings** before sign-in or **Me** afterwards. Under **About Chirp**, look for **Chirp version** and tap **Check for updates**. When an update is available, tap **Open download page**.

For version `2027.1.1` build `1`, the Android `versionCode` is `7`. If an update won’t install, check for a higher version code on the device or a different signing certificate. [Check the actual APK](/en/guide/clients#android) before proceeding. A local build may use a different signing key.

**Avoid uninstalling or clearing accounts to fix an update.** The app protects the local identity with [Android Keystore](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/IdentityVault.kt). Before switching phones, pair and test sign-in on the new one. If you’re the only admin, check that the other device can open the admin tools.

Before [clearing local account data](/en/guide/devices#sign-out), make sure you have another way to sign in to or recover every account. **Clearing affects all Chirp accounts on this phone.**

1. Before sign-in, open **Settings**. Below **General**, tap **Clear local account data**.
2. Read the warning and turn on **I can sign in to or recover each account another way**.
3. Tap **Unlock and clear** and follow the system prompt.

This removes saved accounts, trust records, pending work and cached attachments from the phone. Exported backups, app settings and diagnostic logs remain. [Deleting a site account](/en/guide/devices#delete-account) is a separate action.

## Android shows an active call. Why isn’t the mic live yet? {#pipeline}

Chirp needs both the audio device and permission from the room to send audio. When you plug in a headset, for example, the system may still be changing microphones. The call screen can appear before the recording thread gets fresh input from the new mic.

<DeviceAudioPath platform="android" />

The [call service](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/CallService.kt) connects to system call controls through AndroidX Core-Telecom. The [audio startup code](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/RoomMedia.kt) waits for the reader to start and checks fresh input, processing mode and permission to transmit. If the conditions no longer hold, it stops the attempt. Testing this behavior on real devices requires checking the earpiece, speaker, Bluetooth and wired headsets.

::: details Source guide for developers
- The [app build](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/build.gradle.kts) sets a minimum of API 35 and a target of API 37. Release packages only `arm64-v8a`. Debug also includes `x86_64`. The public snapshot omits the release signing directory. A reference certificate is compared only when a signing configuration and the certificate are both present.
- The [LiveKit Android build](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/livekit/build.gradle.kts) checks the SDK 2.32.0 source archive before applying its patch. The [version catalog](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/libs.versions.toml) pins WebRTC 150.7871.10 and LiveKit FFI 0.20.0.
- The [native build](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/cpp/CMakeLists.txt) links the JNI bridge, WebRTC frame handling and shared Rust library into `libchirp_mls.so`. A separate `libchirp_audio.so` provides RNNoise.
- The [Recents preview](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/TaskPreview.kt) covers the app’s contents during switching. Still take care with screenshots, recordings and external cameras.
:::

[Local network access](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/LocalAccess.kt) · [Output control](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/RoomAudioOutputButton.kt) · [Interruptions and recovery](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/CallController.kt) · [Update check](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/ReleaseChecker.kt)
