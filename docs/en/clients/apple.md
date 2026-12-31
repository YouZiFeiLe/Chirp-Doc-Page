---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Recover a call from the Mac menu bar, manage audio and Keychain identities on iPhone and iPad, and see how Apple’s 40 ms Opus capture lookback guards room boundaries."
---

<script setup>
import CaptureHistory from '../../.vitepress/theme/components/CaptureHistory.vue'
</script>

# Mac, iPhone and iPad

Misplaced the call window on Mac? Glance up at the gull icon in the menu bar. On iPhone and iPad, keep one habit in mind: **your mic can stay live when you switch apps or lock the screen**. Before speaking privately to someone beside you, tap **Mute** in the call controls.

[Installation and signing](/en/guide/clients#mac) · [First call](/en/guide/first-call) · [Switch devices](/en/guide/devices) · [App gallery](/en/guide/gallery) · [Build from source](/en/development/clients#apple)

## Does closing the main window on Mac end the call? {#menu}

No. Clicking the red close button on the **main window**—or pressing `⌘W` while it’s active—mutes your mic while keeping you in the room. Closing secondary windows such as **About Chirp** leaves your mic untouched. Before a private side conversation, mute manually and click the menu bar gull to verify it reads **Microphone muted**.

Select **Return to call** to jump back into the room, or **View Join Progress** if you’re still waiting to be admitted. To disconnect completely and quit Chirp, press `⌘Q`.

<ClientShot screen="mac-menu" alt="Mac menu bar panel with Beach House, Microphone muted, Return to call, Settings and Quit Chirp" caption="You’re still in Beach House with the mic muted. Minimizing or hiding the window preserves the previous mic state." />

| Task | On Mac |
| --- | --- |
| Return from Friends or Settings | Choose **Call → Return to Call** |
| Find a room by name or member | Press `⇧⌘F`. If the right pane still reads **Previous selection**, pick the target room on the left |
| Show or hide chat | Press `⇧⌘M` inside a call; your draft stays intact |
| Search an admin list | Press `⌘F` on any searchable requests, rooms, or members list |
| Open settings | Press `⌘,` (opens **Account Settings** once signed in) |

## Check who’s listening on a phone or tablet {#mobile}

Once you [join a room](/en/guide/rooms-and-friends#join), the call header shows your current verification level at a glance. Tap any member card to adjust their volume on your device or [verify their device](/en/guide/rooms-and-friends#verify). Tap **Chat** in the bottom bar to message the room: if chat takes over the screen, tap Back or swipe from the left edge to return to voice; in split view, tap **Hide Chat**.

<ClientShot screen="ios-call-dark" alt="Four people on the dark iPhone call screen with Everyone verified and Microphone muted" caption="Unmute at the bottom left means your mic is off. This screen also shows the mic status at the top. If it’s hidden, dismiss the keyboard and check the bottom left of the call screen." />

When using built-in audio for the first time, Chirp defaults to the speaker; if headphones or another external device are already active, or if switching fails, it keeps the current route. You can switch outputs from the bottom bar during a call, or tap Back from the call screen and head to **Me → Audio settings** for deeper controls without leaving the room. If iOS reports an incoming phone call, however, **Chirp leaves the room even if you decline or ignore the call**—just rejoin manually afterward. [Mic tests and interruptions](/en/guide/audio-and-profile#background)

## Will iCloud sign me in on a new phone? {#identity}

No—every device holds its own cryptographic identity and must be authorized individually. If your old phone can still sign in, the fastest move is to [scan the new phone’s pairing code from the old one](/en/guide/devices#pair). Signing in on the new phone immediately ends any active session or call on the old device, while keeping the old device listed under your registered devices.

<ClientShot screen="ios-devices" alt="Your devices on iPhone, showing a revoked device with ID and full fingerprint above Dismiss Reminder on This Device" caption="Check registrations under Me → Your devices. One device here has already been permanently revoked. Dismissing the reminder won’t restore access." />

**Registering for the first time?** Complete all three steps on the same device:

1. Tap **Choose Folder and Save**, and pick a private folder for the `.chirpkey` file and its plain-text `.txt` password file. Once Chirp verifies both files, move them to separate locations—you cannot re-export this backup after signing in.
2. Wait out the five-second countdown, tap **Submit Registration**, and compare the [request ID and full device fingerprint](/en/guide/first-call#receipt) with your administrator. **Files saved without submitting the request cannot recover an unregistered account.**
3. Return to this same device once approved. If it still displays pending, tap **Check Status**, then **Activate and sign in**. If the network dropped right as you submitted, [check your original request first](/en/guide/first-call#activate) instead of starting over.

New identities enable **Sign in automatically next time** by default; turn it off on shared Macs. At launch, automatic sign-in pauses if your account is already active elsewhere, so it won’t bump another device offline unless you explicitly choose to take over the session.

::: details How Chirp stores your identity and restores sign-in
The [device identity store](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/DeviceIdentityStore.swift) organizes Keychain items by site and account under `cn.youzifeile.chirp.identity.room-security-v1`. Entries remain device-local with iCloud synchronization disabled, and sensitive entries enforce `userPresence`. The store never holds room call keys.

After a brief drop on iPhone or iPad, [session recovery](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ApplicationSession.swift) attempts to restore your sign-in automatically and may prompt for system authentication. On Mac, sign in again manually. On all Apple platforms, you choose when to rejoin a room.
:::

## Why can’t I find Check for Updates? {#updates}

The direct-download Mac build checks for updates in the background at launch. You can also trigger a check from **Chirp → Check for Updates** or click the button beside the version number in **Settings** (before sign-in) or **Account Settings** (after sign-in). When a newer release appears, follow the download link and quit Chirp before replacing the app bundle. [Verify your backup sign-in options first](/en/guide/clients#platforms)

<ClientShot screen="mac-settings" alt="Mac settings before sign-in with version 2027.1.1 (1), Check for Updates and Clear All Accounts on This Device" caption="In the direct download, the update button sits beside the version. The red button at the bottom clears local accounts across sites. Leave it alone when updating." />

Mac App Store builds, iPhones, and iPads omit this direct updater—update them through their original distribution channel instead. At compile time, the [Mac distribution settings](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/macOS/Distribution.xcconfig) control whether `CHIRP_DIRECT_UPDATES` is built in. [See what an update check sends](/en/privacy#updates)

## Why check earlier audio before sending a packet? {#capture}

Picture this: you finish saying “The birthday present is in the cupboard” the very instant the birthday girl walks into the room. Your mic has already finished capturing the sentence, yet the last few encoded frames may still be sitting in the encoder queue. **Looking only at the transmit timestamp cannot tell the client which audience that audio was actually spoken for.**

There is a subtler leak inside the codec itself. To survive packet loss, Opus routinely packs in-band forward error correction (FEC)—a trailing shadow of the previous frame—inside the next packet’s payload. If the gate only checked the current packet’s send time, the tail end of “in the cupboard” could hitch a ride on an FEC packet straight into the newcomer’s ears. Before releasing any packet onto the wire, the Apple client traces its capture horizon backward: whenever a packet could carry error-correction history, the capture timestamp reaches 40 ms further into the past so pre-join audio never slips across a membership boundary. Compare the two common packet durations below:

<CaptureHistory />

That 40 ms window is the historical lookback the safety gate requires—it is not a measurement of live call latency. An audio pipeline can carry processing state smoothly across rounds only when the audience is unchanged, transmit permission is unbroken, and the mic has stayed continuously open. Any roster change or lease break forces fresh capture validation. On the receive side, the app likewise verifies which participant owns an incoming track before routing a single sample to playback.

- The [native frame bridge](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Voice/ChirpVoiceReceiver.mm) tracks capture timestamps continuously. Only specific single-frame packets proven to contain no error-correction data may stamp the current packet’s capture time separately; every other packet falls back to the earlier, conservative horizon.
- The [media gate](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/MediaLease.swift) enforces the valid time window, and the [voice adapter](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Voice/LiveKitAdapter/Sources/ChirpVoiceAdapter/VoiceAdapter.swift) feeds that decision into the active round.
- The [LiveKit Swift preparation script](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) applies [five patches](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Patches) to pinned `2.21.0` for audio device routing, native FFI linkage, the nanopb runtime, voice frame protection, and room signaling. Whenever the upstream SDK moves, audit the WebRTC frame callbacks alongside it.
