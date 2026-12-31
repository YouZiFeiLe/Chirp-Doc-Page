---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Test your mic, tweak individual volumes, see what happens when you lock your screen or close a window, try voice activation, and update your profile."
---

<script setup>
import VoiceThreshold from '../../.vitepress/theme/components/VoiceThreshold.vue'
</script>

# Microphone, playback and profile

**When you want privacy, mute your mic first.** On Apple devices and Windows, pausing playback only silences what *you* hear—locking your phone, turning system volume to zero, or turning on voice activation won’t mute your mic for you.

[Listen only](#mute) · [Test your mic](#test) · [Lock screen or close window](#background) · [Calls and headsets](#headset) · [One person’s volume](#one) · [Noise reduction](#presets) · [Voice activation](#threshold) · [Photo and name](#profile)

## Hear yourself before joining {#test}

**Just dropping in to listen? Skip the mic test for now.** Once you grant microphone access for the test, Chirp can turn on your mic automatically when you join a room without asking again. If you want to be certain nothing goes out, turn off Chirp’s mic permission in OS settings or use your headset’s hardware mute before joining, then [check your mic state](#mute) once connected.

When you’re ready to talk, put on the headphones you plan to use and open audio settings **outside a call**:

| Device | Where to go | Start recording |
| --- | --- | --- |
| iPhone and iPad | Me → Pre-call audio settings → Devices & Test | Start microphone test |
| Mac | Account Settings → Sound and Microphone → Devices & Test | Test microphone |
| Windows | System settings → Sound and microphone → Devices & test | Test microphone |
| Android | Me → Audio settings | Start test |

Speak a quick sentence at your normal volume, and within **10 seconds** select **Stop and listen** (**Stop and play** on Windows) to play back up to the last 3 seconds. Everything stays strictly on your device—nothing is uploaded. To compare two noise-reduction presets fairly, say the same phrase from the same distance.

<ClientShot screen="mac-audio" alt="Mac Devices & Test pane with both volumes at 100% and the system defaults selected" caption="These sliders change only Chirp’s volume. Check the output device under Speakers & headphones. If the playback volume is zero, turn it up before listening to your test." />

## How do I mute my mic? {#mute}

You can always decline microphone permission and still listen in. By default, Chirp tries to unmute as soon as you join; while it’s starting up, choose **Cancel** in the Apple call toolbar or **Cancel unmute** on Android and Windows to stop it.

**Read the button label—it tells you what tapping it will do next.** Tap **Mute** to turn the mic off; if the button already says **Unmute** or **Retry Mic** (**Mic** on Android), your mic is off, so leave it alone. Mac and iPhone draw their mic icons differently, making the label much more reliable than looking for a slash.

**Paused playback yourself and ready to hear everyone again?** Click **Resume** in the call toolbar on Mac or Windows, or open **Me → Audio settings → Devices & Listening** on iPhone or iPad and toggle **Listen to room audio** back on. [System interruptions](#headset) use separate controls.

Still hearing nothing at all? Head over to [audio troubleshooting](/en/guide/help#sound).

## Can people still hear me if I lock the screen or close the window? {#background}

| Action | What happens |
| --- | --- |
| Lock an iPhone or iPad, or switch apps | A live mic stays live and a muted mic stays muted; locking while waiting on a permission prompt cancels the unmute request |
| Lock an Android phone or switch apps | An established call keeps its current mic state, though a first-time unmute still in progress may cancel; you can mute or hang up straight from the call notification |
| Close the main window on Mac with its red button or `⌘W` | You stay in the call and your mic mutes automatically (unmute after reopening the window); minimizing or hiding the window leaves your mic as it was |
| Close Chirp to the system tray on Windows (the default) | **Both the call and your mic keep running as-is.** Use **Return to call** from the tray, or **Check join progress** if you’re waiting |
| Lock Windows, disconnect a desktop session or put the PC to sleep | Both your sign-in session and the call are interrupted; verify your sign-in and rejoin once you’re back |

### Phone calls and headset changes {#headset}

- **iPhone and iPad** — As soon as iOS reports an incoming call, you leave the room even if you don’t pick up; outgoing calls and detected mic takeovers end the room call too, so rejoin when you’re free. If you’re still in the room after a headset disconnect or brief audio hiccup, tap **Resume audio** when offered and unmute when you’re ready to speak. Music or video can play alongside room audio, and output defaults to the speaker unless headphones are already connected.
- **Android** — System phone calls or another app taking over recording will remove you from the room, while regular media playback won’t. Switching between earpiece and speaker preserves your mic state, though it’s worth checking the mic after changing inputs or plugging in a headset. If you see **Muted by system**, unmute in Android’s system call controls first, then unmute inside Chirp; if Android paused mic access, simply turn the mic back on once it’s free again. For [interrupted playback](/en/clients/android#background), tap **Resume listening**, then unmute whenever you want to speak.
- **Mac** — After a system interruption, check **Play on Resume**, click **Resume audio**, and unmute manually when ready. Putting your Mac to sleep ends the call.
- **Windows** — Switching audio devices mid-call automatically mutes your mic; if you’re still in the room and see **Audio paused**, choose **Resume audio** and unmute when ready. Restarting Chirp returns to your Windows default devices while keeping your mic and playback volume sliders intact.

## Turn up just one person {#one}

Open that friend’s member details—tap their avatar on a phone, click ⓘ on their card on Mac, or right-click their card on Windows—and boost their volume from 100% up to 200%. Dragging them to 0% silences them only on your end.

<ClientShot screen="mac-boost" alt="Pip’s Mac member details show playback volume at 175%, a reset to 100% and local audio reception details" caption="Pip is a little quiet, so we’ve turned up just Pip to 175%. Everyone else’s volume and your own mic stay the same." />

If just one person seems quiet, double-check that you haven’t set them to 0% locally before asking whether their mic is on. You can quiet arrival and departure chimes in audio settings, while verification invites and security-status changes keep their own alerts—**still, glance at the member list yourself rather than waiting on a chime.**

## Which noise setting should I try? {#presets}

Start with the default. If friends hear themselves echoing back, try throwing on headphones first—your mic may simply be picking up your speakers. When you do want to experiment, open **Processing** or audio settings and apply your choice if prompted:

| Device | For fans or keyboards | Lighter processing | Another option |
| --- | --- | --- | --- |
| iPhone and iPad | Enhanced Noise Reduction | Apple Voice Processing | WebRTC Echo Cancellation |
| Mac | Enhanced Noise Reduction | Mac Standard | Alternate Echo Cancellation |
| Windows | Windows + noise reduction (noisy places) | Windows only (noise-cancelling headset) | The default, Echo control & auto volume (recommended) |
| Android | Strong noise reduction (Recommended) | Standard noise reduction | Natural voice (echo cancellation only) |

On Apple devices, **Enhanced Noise Reduction** layers RNNoise on top of Apple’s built-in processing. If your voice sounds a bit muffled, try switching to **Apple Voice Processing** on iPhone/iPad or **Mac Standard** on Mac; the alternate option swaps in WebRTC echo cancellation while keeping noise reduction active.

## People miss the start of my sentences {#threshold}

Open **Processing** on Apple devices or Windows (the slider is named **Threshold** on Mac and **Activation level** on Windows), or go to **Audio settings → Voice activation → Detect speech** on Android.

First check whether voice activation is actually enabled—it starts off by default on Apple devices, so sliding the threshold won’t change anything while it’s off ([test your mic](#test) first instead). If it *is* on, try nudging the threshold from −45 down to −50 and repeating the same line, or raise it back up if background noise keeps opening the mic. Closer to zero means a louder sound is needed to trigger:

<VoiceThreshold />

The demo evaluates each sound in isolation; during a real call, Chirp holds the gate open briefly across natural pauses between words. Remember that while the mic is live, Chirp still captures audio locally to measure volume—**mute the mic whenever you want capture to stop completely.**

<div class="shot-pair">
  <ClientShot screen="ios-audio" alt="Pre-call audio settings on iPhone with input and output choices above Start microphone test" caption="Test before joining. With Speaker selected, people nearby may hear the sample too." />
  <ClientShot screen="ios-threshold" alt="iPhone Processing pane shows a threshold of minus 45 dBFS and an active input level of minus 29 dBFS" caption="Here the input is above the threshold. During a call, use Me → Audio settings to adjust it." />
</div>

## Change your photo or name {#profile}

Open **Me** on a phone or tablet, **Account Settings** on Mac, or **My account** on Windows, then choose **Edit profile** and double-check how things look after saving.

- **Photo.** A still JPEG or PNG under 5 MB is the easiest pick, staying within 8,192 pixels on each side and 32 megapixels overall. Chirp crops it into a 240 × 240 square—even though avatars display as circles, **the square corners are uploaded too**, so crop out anything private beforehand.
- **Name.** Use 1 to 80 characters on a single line, steering clear of links and reserved names. If someone else already has that name, the server may assign another, so glance at what saved. Changing your name never breaks device verification or overwrites the private labels other people gave you.

Everyone on the same site can see your public profile; if you only want a personal nickname for a friend that nobody else sees, [edit a private note](/en/guide/rooms-and-friends#friends) instead.

[Apple audio processing](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AudioPreset.swift) · [Android voice activation](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/CaptureSettings.kt) · [Windows sound settings](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/SoundSettings.cs)
