---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T01:01:42+08:00'
description: "Get back to a call on Mac, check the mic on an iPhone or iPad, find updates and see why the app checks when sound was captured."
---

<script setup>
import CaptureHistory from '../../.vitepress/theme/components/CaptureHistory.vue'
</script>

# Mac, iPhone and iPad

Lost the call window on Mac? Look for the gull in the menu bar. On iPhone, **your mic can stay on when you switch apps or lock the screen**. Tap **Mute** in the call controls before a private conversation.

[Installation and signing](/en/guide/clients#mac) · [First call](/en/guide/first-call) · [Switch devices](/en/guide/devices) · [App gallery](/en/guide/gallery) · [Build from source](/en/development/clients#apple)

## Does closing the main window on Mac end the call? {#menu}

No. Click the red button on the **main window** or press `⌘W` while it’s active. Your mic mutes and the call continues. Closing another window, such as **About Chirp**, leaves the mic as it was. Before a private conversation, mute manually and click the gull in the menu bar to check for **Microphone muted**.

Choose **Return to call** to get back to the room. If you’re still waiting, choose **View Join Progress**. To quit Chirp, press `⌘Q`.

<ClientShot screen="mac-menu" alt="Mac menu bar panel with Beach House, Microphone muted, Return to call, Settings and Quit Chirp" caption="You’re still in Beach House with the mic muted. Minimizing or hiding the window preserves the previous mic state." />

| Task | On Mac |
| --- | --- |
| Get back from Friends or Settings | Choose **Call → Return to Call** |
| Find a room by name or member | Press `⇧⌘F`. If the right pane says **Previous selection**, choose the room you want on the left |
| Show or hide chat | Press `⇧⌘M` in the call. You keep your draft |
| Search an admin list | Press `⌘F` on a searchable requests, rooms or members list |
| Open settings | Press `⌘,`. After sign-in this opens **Account Settings** |

## Check who’s listening on a phone or tablet {#mobile}

After [joining a room](/en/guide/rooms-and-friends#join), check the verification status on the call screen. Tap a member card to adjust that person’s volume or [verify their device](/en/guide/rooms-and-friends#verify). Tap **Chat** in the call controls. If chat fills the screen, go back or swipe from the left edge to return to voice. If it sits beside the call, tap **Hide Chat**.

<ClientShot screen="ios-call-dark" alt="Four people on the dark iPhone call screen with Everyone verified and Microphone muted" caption="Unmute at the bottom left means your mic is off. This screen also shows the mic status at the top. If it’s hidden, dismiss the keyboard and check the bottom left of the call screen." />

The built-in speaker is the initial preference. Chirp keeps the current output if a headset or other external device is active, or if it can’t switch. During a call, switch output at the bottom. For more options, tap the back arrow on the call screen and open **Me → Audio settings**. You’ll stay in the room. When the system reports an incoming phone call, **you leave the room even if you don’t answer**. Rejoin manually afterwards. [Mic tests and interruptions](/en/guide/audio-and-profile#background)

## Will iCloud sign me in on a new phone? {#identity}

Each device needs its own authorization. If you can still sign in on the old phone, [scan the new phone’s pairing code with it](/en/guide/devices#pair). Signing in on the new phone ends the session and any call on the old one. The old phone stays registered.

<ClientShot screen="ios-devices" alt="Your devices on iPhone, showing a revoked device with ID and full fingerprint above Dismiss Reminder on This Device" caption="Check registrations under Me → Your devices. One device here has already been permanently revoked. Dismissing the reminder won’t restore access." />

**Registering for the first time?** Finish all three steps on this device.

1. Select **Choose Folder and Save**. Use a private folder for the `.chirpkey` file and the plain-text `.txt` password file. Once both pass verification, store them separately. You can’t export the same backup again after signing in.
2. Wait for the five-second countdown to finish and choose **Submit Registration**. Compare the [request ID and full device fingerprint](/en/guide/first-call#receipt) with the admin. **Files saved before you submit a request can’t recover an unregistered account.**
3. Return to this device. If approval still shows as pending, choose **Check Status**. Once approved, choose **Activate and sign in**. If you lost the connection during submission, [check the original request first](/en/guide/first-call#activate).

New identities have **Sign in automatically next time** selected by default. Turn it off on a shared computer. Automatic sign-in stops if this account is already online elsewhere. Choosing to switch back manually ends the login session and any call on the other device.

::: details How Chirp stores your identity and restores sign-in
The [device identity store](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/DeviceIdentityStore.swift) organizes Keychain entries by site and account under `cn.youzifeile.chirp.identity.room-security-v1`. The entries stay on this device with synchronization disabled. Sensitive entries also require `userPresence`. The store doesn’t take room call keys.

On iPhone and iPad, [session recovery](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ApplicationSession.swift) can try to sign you back in after a brief interruption and may ask you to authenticate again. On Mac, sign in again manually. Rejoin the room yourself on either platform.
:::

## Why can’t I find Check for Updates? {#updates}

The Mac version from the project download page checks in the background at launch. Choose **Chirp → Check for Updates** or use the button by the version number in Settings before sign-in or Account Settings afterwards. If a new build is available, follow the link and quit the app before replacing it. [Check your backup sign-in options first](/en/guide/clients#platforms).

<ClientShot screen="mac-settings" alt="Mac settings before sign-in with version 2027.1.1 (1), Check for Updates and Clear All Accounts on This Device" caption="In the direct download, the update button sits beside the version. The red button at the bottom clears local accounts across sites. Leave it alone when updating." />

Mac App Store builds, iPhone and iPad don’t have this download-page check. Use your original distribution channel. The [Mac distribution settings](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/macOS/Distribution.xcconfig) determine whether the app includes `CHIRP_DIRECT_UPDATES`. [What an update check sends](/en/privacy#updates)

## Why check earlier audio before sending a packet? {#capture}

You’ve just said “The birthday present is in the cupboard” when the birthday girl joins the room. The mic has finished capturing that sentence, but a few pieces may still be waiting in the encoder. **The send time alone can’t tell the app which audience the sound was recorded for.**

Chirp checks when the audio was captured before sending it. A codec can use earlier audio to help recover from packet loss. If a packet could include that older sound, the check starts with the earlier input. Try two common packet lengths below.

<CaptureHistory />

The 40 ms interval describes how much history the check needs. It doesn’t measure call latency. Carrying audio processing state into the next round requires the same audience, continuous permission to send and a mic that stayed on. A membership change or a break in permission means checking fresh input. On receipt, the app also checks who a track belongs to before allowing playback.

- The [native frame bridge](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Voice/ChirpVoiceReceiver.mm) tracks capture times. Only certain single-frame packets known to carry no error correction also get a separate timestamp for the current packet. Other packets use the earlier time.
- The [media gate](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/MediaLease.swift) checks the time window. The [voice adapter](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Voice/LiveKitAdapter/Sources/ChirpVoiceAdapter/VoiceAdapter.swift) passes the result to the current round.
- The [LiveKit Swift preparation script](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) applies [five patches](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Patches) to `2.21.0` for audio devices, native FFI dependencies, the nanopb runtime, voice frames and room signaling. Review the WebRTC frame interfaces when upgrading the SDK.
