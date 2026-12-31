---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T01:34:05+08:00'
description: "Test your mic, set one person’s volume and check what happens when you lock the screen. Try the voice activation demo or change your picture and name."
---

<script setup>
import VoiceThreshold from '../../.vitepress/theme/components/VoiceThreshold.vue'
</script>

# Microphone, playback and profile

**Mute your mic when you want privacy.** On Apple devices and Windows, pausing playback only changes what you hear. Locking a phone, turning the volume down to zero or enabling voice activation can still leave your mic on.

[Listen only](#mute) · [Test your mic](#test) · [Lock screen or close window](#background) · [Calls and headsets](#headset) · [One person’s volume](#one) · [Noise reduction](#presets) · [Voice activation](#threshold) · [Photo and name](#profile)

## Hear yourself before joining {#test}

**Just here to listen? Skip the mic test for now.** If you grant access for the test, Chirp can turn the mic on when you join without asking again. To keep audio private, disable Chirp’s microphone access in system settings or use hardware mute before joining. [Check the mic state](#mute) once connected.

When you’re ready to speak, put on the headphones you’ll use and open audio settings **outside a call**.

| Device | Where to go | Start recording |
| --- | --- | --- |
| iPhone and iPad | Me → Pre-call audio settings → Devices & Test | Start microphone test |
| Mac | Account Settings → Sound and Microphone → Devices & Test | Test microphone |
| Windows | System settings → Sound and microphone → Devices & test | Test microphone |
| Android | Me → Audio settings | Start test |

Say something in your usual voice. Within **10 seconds**, choose **Stop and listen**. On Windows the button is **Stop and play**. You’ll hear up to the last 3 seconds. The sample stays on this device. To compare two noise settings, say the same thing at the same distance from the mic.

<ClientShot screen="mac-audio" alt="Mac Devices &amp; Test pane with both volumes at 100% and the system defaults selected" caption="These sliders change only Chirp’s volume. Check the output device under Speakers &amp; headphones. If the playback volume is zero, turn it up before listening to your test." />

## How do I mute my mic? {#mute}

You can decline microphone access and still listen. By default, Chirp tries to turn on the mic when you join a call. While it’s starting, choose **Cancel** in the Apple call toolbar or **Cancel unmute** on Android and Windows.

**The button tells you what tapping it will do.** Select **Mute** to turn off the mic. If you only want to listen, leave **Unmute** and **Retry Mic** alone. On Android, leave the **Mic** button alone. The icons on Mac and iPhone differ, so don’t rely on the slash alone.

**Paused playback yourself?** Choose **Resume** in the call toolbar on Mac or Windows. On iPhone or iPad, open **Me → Audio settings → Devices & Listening** and turn on **Listen to room audio**. [System interruptions](#headset) use different controls.

Still can’t hear anyone? See [audio troubleshooting](/en/guide/help#sound).

## Can people still hear me if I lock the screen or close the window? {#background}

| Action | What happens |
| --- | --- |
| Lock an iPhone or iPad, or switch apps | A live mic stays live. A muted one stays muted. Locking while waiting for permission cancels the request to turn it on |
| Lock an Android phone or switch apps | An established call keeps its mic state. The first attempt to turn the mic on may be canceled. You can mute or hang up from the call notification |
| Close the main window on Mac with its red button or `⌘W` | You stay in the call and the mic mutes. Unmute after reopening the window. Minimizing or hiding it keeps the previous mic state |
| Close Chirp to the system tray on Windows (the default) | **The call and your mic stay as they were.** Choose **Return to call** from the tray, or **Check join progress** if you’re waiting |
| Lock Windows, disconnect a desktop session or put the PC to sleep | Your login session and call are interrupted. Check your sign-in and rejoin the room when you return |

### Phone calls and headset changes {#headset}

- **iPhone and iPad** — When the system reports an incoming call, you leave the room even before answering. Outgoing calls and detected microphone takeovers also end the room call. Rejoin when you’re done. If a headset disconnects and you’re still in the room, tap **Resume audio** when offered. Your mic stays muted until you unmute. Music or video can play alongside room audio. The speaker is the initial default unless headphones are already connected.
- **Android** — A system call or another app taking over recording makes you leave the room. Playing ordinary media alone won’t do that. Switching between the earpiece and speaker preserves your mic setting. Check the mic after changing inputs or headsets. For **Muted by system**, unmute in the system call controls first, then turn the mic back on in Chirp. If Android paused microphone access, turn the mic back on once it’s available. For [interrupted playback](/en/clients/android#background), tap **Resume listening**. Unmute when you want to speak.
- **Mac** — After an interruption, select **Play on Resume**, then click **Resume audio**. Unmute when you’re ready to speak. Putting the Mac to sleep ends the call.
- **Windows** — Switching audio devices in a call mutes your mic. If you’re still in the room and see **Audio paused**, choose **Resume audio**. Unmute when ready. Restarting Chirp restores the Windows default devices and keeps your microphone and playback volume settings.

## Turn up just one person {#one}

Open the person’s details. On a phone, tap their avatar. On Mac, click ⓘ on their card. On Windows you can also right-click the card. Raise their volume from 100% to as much as 200%. At 0%, only you stop hearing them.

<ClientShot screen="mac-boost" alt="Pip’s Mac member details show playback volume at 175%, a reset to 100% and local audio reception details" caption="Pip is a little quiet, so we’ve turned up just Pip to 175%. Everyone else’s volume and your own mic stay the same." />

If just one person is silent, check whether you’ve muted them locally, then ask if their mic is on. You can turn off arrival and departure sounds in audio settings. Verification invites and changes in security status have separate alerts. **Check who’s in the room even if you haven’t heard an alert.**

## Which noise setting should I try? {#presets}

Start with the default. If someone hears their own voice coming back, try headphones. Your mic could be picking up your speakers. To make changes, open **Processing** or audio settings and apply the new choice if prompted.

| Device | For fans or keyboards | Lighter processing | Another option |
| --- | --- | --- | --- |
| iPhone and iPad | Enhanced Noise Reduction | Apple Voice Processing | WebRTC Echo Cancellation |
| Mac | Enhanced Noise Reduction | Mac Standard | Alternate Echo Cancellation |
| Windows | Windows + noise reduction (noisy places) | Windows only (noise-cancelling headset) | The default, Echo control & auto volume (recommended) |
| Android | Strong noise reduction (Recommended) | Standard noise reduction | Natural voice (echo cancellation only) |

On Apple devices, Enhanced Noise Reduction uses RNNoise after Apple’s own processing. If your voice sounds muffled, try **Apple Voice Processing** on iPhone and iPad or **Mac Standard** on Mac. The alternate echo canceller uses WebRTC and still applies noise reduction.

## People miss the start of my sentences {#threshold}

Open **Processing** on Apple devices or Windows. The slider is called **Threshold** on Mac and **Activation level** on Windows. On Android, open **Audio settings → Voice activation → Detect speech**.

Check whether voice activation is on. It’s off by default on Apple devices. While it’s off, changing the threshold won’t help. [Test the mic](#test) first. If it’s on, try lowering the threshold from −45 to −50 and repeating the same sentence. Raise it if room noise keeps triggering the mic. A value closer to zero requires a louder sound.

<VoiceThreshold />

The example tests each sound on its own. In a real call, Chirp allows for brief pauses between words. With the mic on, it still captures audio to measure the level. **Mute to stop capture.**

<div class="shot-pair">
  <ClientShot screen="ios-audio" alt="Pre-call audio settings on iPhone with input and output choices above Start microphone test" caption="Test before joining. With Speaker selected, people nearby may hear the sample too." />
  <ClientShot screen="ios-threshold" alt="iPhone Processing pane shows a threshold of minus 45 dBFS and an active input level of minus 29 dBFS" caption="Here the input is above the threshold. During a call, use Me → Audio settings to adjust it." />
</div>

## Change your photo or name {#profile}

Open **Me** on a phone or tablet, **Account Settings** on Mac, or **My account** on Windows. Choose **Edit profile** and check the result after saving.

- **Photo.** A still JPEG or PNG under 5 MB is the simplest choice. Keep each side within 8,192 pixels and the whole picture within 32 megapixels. Chirp crops a 240 × 240 square. The display is round but **the corners are uploaded too**. Crop anything private out first.
- **Name.** Use 1 to 80 characters on one line. Avoid links and reserved names. If your choice is taken, the server may assign a different name. Check what was saved. Renaming doesn’t affect device verification or other people’s private labels for you.

Members of the same site can see your profile. To give someone a name that only you see, [edit a private note](/en/guide/rooms-and-friends#friends).

[Apple audio processing](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AudioPreset.swift) · [Android voice activation](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/CaptureSettings.kt) · [Windows sound settings](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/SoundSettings.cs)
