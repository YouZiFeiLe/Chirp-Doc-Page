---
createdAt: '2026-12-31T19:56:32+08:00'
updatedAt: '2027-01-01T02:06:39+08:00'
description: "Join a room, understand the waiting list and verification status, compare three groups of digits and manage trusted devices and notes."
---

<script setup>
import PairProgress from '../../.vitepress/theme/components/PairProgress.vue'
</script>

# Rooms, friends and verification

[Join the same room](/en/guide/first-call#call). You can talk before you add each other as friends. Before sharing anything private, look for unfamiliar people in the room and [check your friend’s device](#verify).

[Joining](#join) · [Security status](#status) · [Why 2/3?](#pairs) · [Manage friends](#friends)

## Joining and waiting {#join}

Check the preview for people and available spots. For a locked room, ask for the **room password** set by the admin. Keep your account recovery password private. **A room has ten spots, including anyone waiting to join.**

<ClientShot screen="mac-queue" alt="Beach House on Mac is full at 10/10 with three people in the room and seven waiting" caption="Three people have joined. Seven more are waiting, so all ten spots are taken." />

While you wait, your mic is off and you can’t hear the call or receive messages or files. By default, Chirp tries to turn on your mic when you connect. Mute it if you just want to listen.

Devices check whether they can communicate and establish the next set of keys. Members don’t have to approve each arrival. They can keep talking while the previous keys and permissions are valid. If you’re stuck, check the network, capacity and any maintenance notice. You can cancel and try again.

**Pause private conversations as soon as someone starts joining.** Once admitted, they can receive new audio, messages and files. You may be heard before an alert finishes playing. An arrival won’t mute your mic. Check the list even in a locked room. A password change leaves current members in the room. Anyone waiting needs to join again with the new password.

## Can we talk if verification is incomplete? {#status}

Yes. Audio, messages and files are still end-to-end encrypted. Some devices haven’t verified each other yet. If a friend appears with the same name and picture on a new phone, take a moment to check who’s holding it.

<div class="shot-pair">
  <ClientShot screen="ios-limited" alt="A two-person iPhone call with Verification incomplete under the room name" caption="Tap the security banner at the top." />
  <ClientShot screen="ios-safety" alt="The iPhone Security Status panel shows 0/1 and a Verify action" caption="Two people make one pair. Select the other device here." />
</div>

| Status on Apple devices | What to do |
| --- | --- |
| Just you | Wait for a friend. There’s nobody to verify yet |
| Members changed | Pause private conversations until the status is clear. Check the list again. New members will receive what you send next |
| Checking verification status | Some reports are pending or need refreshing. Wait before sharing anything private |
| Verification incomplete | Check your own tasks first. Once yours are done, expand the progress between other people |
| Everyone verified | Every pair of current devices has verified each other. Check again after someone joins or switches devices |
| Security alert | Android may say **Room security uncertain**. Mute, stop sending and confirm that you want to leave if prompted. Check device access and contact the admin if needed. Leaving clears this call’s chat |

Windows calls incomplete verification **Limited security**. Android may show **Some members haven’t verified each other** or, when your part is done, **Other members still need to verify each other**.

## Add a friend by comparing three groups of digits {#verify}

1. Once you’re both in the room, open your friend’s member details or the security banner and choose **Verify**. On Android, tap the avatar, choose **Start verification**, then tap **Send invite**. On Windows, choose ⓘ on the member card or the status beside the member count.
2. Check the sender and device before accepting. On Apple devices, choose **Review invite** (or **Review invitation** in the Mac banner), then **Device Details and Fingerprint**. On Android, choose **View invite → Details**. On Windows, choose **View invite → Device and fingerprint**. Accept only if both match. Verify one device at a time. You have **ten minutes** from when the invitation was sent. Leaving the room ends the exchange for both of you.
3. Compare all three groups of four digits, including leading zeros. For your first check, try to meet in person or use a separate channel you already trust. **If you read them aloud in the room, everyone can hear.**
4. Keep the suggested private note or choose a name you’ll recognize. Use 1–80 characters on one line. Confirm on each screen only if all three groups match. The pair counts once both devices have saved the match and their reports arrive.

<ClientShot screen="mac-compare" alt="The Mac verification window shows three groups of digits, a private note, device information and confirmation controls" caption="Read the first group in this example as zero, eight, nine, two. Your screens will have their own numbers." />

::: warning If even one digit differs
Choose **Numbers Don’t Match** on Apple devices, **Different** on Android or **Numbers differ** on Windows. The check ends, but the call continues and previously saved records remain. Mute your mic and pause sensitive conversations. If you suspect someone else is using the device, leave and contact your friend independently. You don’t scan a code to verify a friend. [Pairing codes are for your own devices](/en/guide/devices#pair)
:::

## Why am I done but the room still says 2/3? {#pairs}

Progress counts **pairs of devices**. Imagine a room with you, Pip and Sal. You can check each friend yourself, but Pip and Sal have to check each other too.

At 2/3, open the security details. The last pair may still need to compare digits, or they may have just finished and the new results haven’t reached you yet. On Apple devices, your task list disappears once you’re done. Check the progress between the others. In the example below, the third pair hasn’t compared digits yet.

<PairProgress />

<ClientShot screen="mac-verified" alt="A verified three-person Mac room shows 3/3 with separate sections for your matches and verification between other members" caption="All three pairs are verified. The panel shows whether your friends verified each other. It doesn’t show their numbers." />

Ten people make 45 pairs. Each person has at most nine other devices to check. Saved results work across rooms for the same devices. Routine key changes don’t require reading out numbers again. [How room keys and verification differ](/en/reference/e2ee-v6)

## Notes, new phones and removing trust {#friends}

- **Edit a note.** Open a friend under **Friends → Verified Devices**. On Android, look under **Verified**. Select **Edit note** on Mac or Android, or **Edit label** on iPhone or Windows. All verified devices for that friend share a private note only you can see. Names, pictures and platform labels can’t establish who’s using a device.
- **A friend changed phones.** Find the current device and verify it. Use the full fingerprint to tell similar phones apart.
- **Remove trust.** In Friends, expand the person’s devices, check the full fingerprint and confirm **Remove Trust** (**Remove trust for this device** on Android). This cancels verification and hides the note only on the device you’re using. Your friend stays in the room. Verify again in a room to restore trust.
- **Blocklist** on Apple devices, **Blacklist** on Android and Windows. This read-only list shows bans and device revocations confirmed by the site. A failed check won’t block a friend.

::: details When the trust store is full
In Friends, look for **Manage Unverified Devices**, or **Unverified devices** on Android. Only devices you’ve never verified can appear here. They must still be authorized and match your records. Devices in use for a call or pairing are protected. Select only records you no longer need and check the space estimate first.

If there’s nothing to remove, try shortening a few private notes. Forgetting records syncs across your devices. If you forget the last device for an account, Chirp loses the reference it used to check for a change in identity. Verify again next time you meet.
:::

[No sound](/en/guide/help#sound) · [Messages and files](/en/guide/chat) · [Set a room password as an admin](/en/hosting/admin-console#password)
