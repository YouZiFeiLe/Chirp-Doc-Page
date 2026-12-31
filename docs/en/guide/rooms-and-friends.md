---
createdAt: '2026-12-31T19:56:32+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Understand room queues, room passwords, verification status, comparing three groups of digits, and managing trusted devices and private notes."
---

<script setup>
import PairProgress from '../../.vitepress/theme/components/PairProgress.vue'
</script>

# Rooms, friends and verification

Pick a room and [jump right in](/en/guide/first-call#call)—you don’t need to add each other as friends first just to talk. Before a conversation gets private, though, scan the member list for unfamiliar faces and [verify your friends’ devices](#verify).

[Joining](#join) · [Security status](#status) · [Why 2/3?](#pairs) · [Manage friends](#friends)

## Joining and waiting {#join}

Open the room preview to see who’s inside and how many spots are free. Locked rooms ask for the **room password** set by the admin—keep your account recovery password out of that box. **Every room holds ten spots, and anyone waiting to join counts toward that ten.**

<ClientShot screen="mac-queue" alt="Beach House on Mac is full at 10/10 with three people in the room and seven waiting" caption="Three people have joined. Seven more are waiting, so all ten spots are taken." />

While you’re waiting, your mic stays off and you won’t hear the call or receive messages or files. Once you’re admitted, Chirp tries to turn on your mic by default, so mute it if you’re only dropping by to listen.

In the background, everyone’s devices check reachability and negotiate the next round of keys automatically. Current members don’t have to click approve for each arrival, and they can keep chatting while the previous keys and permissions are still valid. If you seem stuck in the queue, check your network, room capacity, and any maintenance notice, or cancel and try joining again.

**Pause private conversations the moment someone starts joining.** Once they’re in, they’ll receive all subsequent voice, messages, and files—an arrival chime can lag a beat behind live audio, and someone joining won’t mute your mic for you. Check the member list in locked rooms too: changing the room password leaves current members inside, while anyone still waiting has to rejoin with the new password.

## Can we talk if verification is incomplete? {#status}

Yes—audio, chat, and files are still end-to-end encrypted. “Incomplete” simply means at least one pair of devices in the room hasn’t verified each other yet. If a friend shows up on a brand-new phone with the same name and avatar, taking ten seconds to make sure it’s really them holding it is well worth the pause.

<div class="shot-pair">
  <ClientShot screen="ios-limited" alt="A two-person iPhone call with Verification incomplete under the room name" caption="Tap the security banner at the top." />
  <ClientShot screen="ios-safety" alt="The iPhone Security Status panel shows 0/1 and a Verify action" caption="Two people make one pair. Select the other device here." />
</div>

| Status on Apple devices | What to do |
| --- | --- |
| Just you | Sit tight for a friend—there’s nobody else to verify yet |
| Members changed | Hold off on private topics until the status settles, then check the list again since newcomers receive everything sent from here on |
| Checking verification status | A few reports are still arriving or refreshing; give it a moment before getting into anything sensitive |
| Verification incomplete | Finish your own pending checks first, then expand the progress between other members |
| Everyone verified | Every pair of devices currently in the room has verified each other; glance again whenever someone joins or switches devices |
| Security alert | Android may show **Room security uncertain**. Mute right away, stop sending, and confirm leaving if prompted; check device access and reach out to the admin if needed (leaving clears this call’s chat) |

Windows labels incomplete verification **Limited security**, while Android may show **Some members haven’t verified each other**—or, once your own checks are done, **Other members still need to verify each other**.

## Add a friend by comparing three groups of digits {#verify}

1. Once you’re both inside the room, open your friend’s member details or tap the security banner and choose **Verify**. On Android, tap their avatar, choose **Start verification**, then tap **Send invite**; on Windows, click ⓘ on their member card or the status text next to the member count.
2. Before accepting an invite, check who sent it and which device it came from. On Apple devices, choose **Review invite** (or **Review invitation** from the Mac banner), then **Device Details and Fingerprint**; on Android, choose **View invite → Details**; on Windows, choose **View invite → Device and fingerprint**. Accept only if both match. You can verify one device at a time within **ten minutes** of the invite being sent, and either person leaving the room ends the exchange.
3. Compare all three groups of four digits, including any leading zeros. For your first check, do it in person or over another channel you already trust—**anything you read aloud inside the room can be heard by everyone else there.**
4. Keep the suggested private note or type a name you’ll recognize (1–80 characters on a single line). Confirm on both screens only when all three groups match exactly. Once both devices save the match and their reports arrive, that pair counts toward the room’s progress.

<ClientShot screen="mac-compare" alt="The Mac verification window shows three groups of digits, a private note, device information and confirmation controls" caption="Read the first group in this example as zero, eight, nine, two. Your screens will have their own numbers." />

::: warning If even one digit differs
Select **Numbers Don’t Match** on Apple devices, **Different** on Android, or **Numbers differ** on Windows. The verification stops, while the call itself keeps going and any earlier saved records stay intact. Mute your mic and pause sensitive topics; if you suspect someone else has access to the device, leave the room and check with your friend over another channel. Friend verification never uses QR codes—[pairing codes are strictly for your own devices](/en/guide/devices#pair).
:::

## Why am I done but the room still says 2/3? {#pairs}

Progress counts **pairs of devices**, not people. In a three-person room with you, Pip, and Sal, you can verify both Pip and Sal yourself, but you can’t vouch for them to each other—Pip and Sal still have to compare digits between themselves.

When you see 2/3, open the security details: either that last pair hasn’t compared numbers yet, or they just finished and the update hasn’t reached your device. On Apple devices, your own task list hides itself as soon as your checks are done, so check the section showing progress between the others. Here’s how that third pending pair looks:

<PairProgress />

<ClientShot screen="mac-verified" alt="A verified three-person Mac room shows 3/3 with separate sections for your matches and verification between other members" caption="All three pairs are verified. The panel shows whether your friends verified each other. It doesn’t show their numbers." />

A full ten-person room has 45 pairs in total, though each person only ever checks at most nine other devices. Saved verifications follow the same devices from room to room, and routine background key rotations never ask you to read numbers again. [How room keys and verification differ](/en/reference/e2ee-v6)

## Notes, new phones and removing trust {#friends}

- **Edit a note.** Open a friend under **Friends → Verified Devices** (or **Verified** on Android) and select **Edit note** on Mac or Android, or **Edit label** on iPhone or Windows. All verified devices under that friend’s account share one private note that only you can see—names, pictures, and platform badges can all change, so they never prove who’s behind a device.
- **A friend changed phones.** Spot their current device in a room and verify it; if two phones are the same model, the full fingerprint tells them apart.
- **Remove trust.** In Friends, expand the person’s devices, check the full fingerprint, and confirm **Remove Trust** (**Remove trust for this device** on Android). That cancels verification and hides your note on this device only—your friend stays in the call, and verifying again in a room restores trust.
- **Blocklist** (Apple) / **Blacklist** (Android and Windows). A read-only view of site-confirmed bans and device revocations; a failed verification check won’t add a friend here.

::: details When the trust store is full
In Friends, open **Manage Unverified Devices** (**Unverified devices** on Android). Only devices you’ve never verified—and that are still authorized and match your records—can show up here, while any record actively used for a call or pairing is protected. Pick only what you no longer need and check the space estimate before confirming.

If nothing is eligible to clear, trimming a few long private notes can also free up room. Forgetting records syncs across your own devices; keep in mind that if you forget the very last device for an account, Chirp loses the reference it used to detect an identity change, so verify carefully the next time you meet.
:::

[No sound](/en/guide/help#sound) · [Messages and files](/en/guide/chat) · [Set a room password as an admin](/en/hosting/admin-console#password)
