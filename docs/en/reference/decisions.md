---
createdAt: '2026-12-31T23:07:34+08:00'
updatedAt: '2027-01-01T02:21:07+08:00'
description: "Why one sign-in at a time, why wait to join and who gets a photo? Explore the trade-offs with two to ten people and follow the changes in the public code."
---

<script setup>
import PairCount from '../../.vitepress/theme/components/PairCount.vue'
</script>

# Why does Chirp work this way?

You’ve just set up a site and want to check for echo using your phone and laptop. Both have the app. You sign in on the laptop and the phone signs out.

That’s a trade-off many people meet on day one. **An account can have several registered devices and one active login at a time.** For a test call, invite a second person to register another account. To hear your own mic, it’s quicker to [try local playback](/en/guide/audio-and-profile#test).

[Switching devices](#identity) · [How many pairs?](#pairs) · [Joining mid-call](#call) · [Photos](#files) · [Running a site](#admin) · [Follow the changes](#history)

## What should come with you to another device? {#identity}

Your phone is in a call when your laptop starts up. Maybe you just want to check email. Automatic sign-in should leave your call alone. Explicitly choosing **Continue** is different. On [Windows](/en/clients/windows#hello), that action can bring your session back to the PC and end the call on your phone.

One thing you probably want to keep when changing phones is the name you gave a friend. Your friend, in turn, needs a chance to recognize your new device. The sync key lets you recover your encrypted address book. Your friend still checks the new phone separately.

[Pair your own device](/en/guide/devices#pair) · [Login conditions](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/login.go) · [Friend verification and sync](/en/reference/identity-and-pki#sync)

### Do I need an invitation, approval and verification? {#checks}

| Who decides | Question | When |
| --- | --- | --- |
| The person receiving the invitation | Is this the site my friend meant? | At first connection, check the address and root fingerprint |
| The administrator | Did the person I spoke to submit this request? | At registration or recovery, compare the request ID and full device fingerprint |
| Two people in a call | Do I recognize this device? | Once both have joined, [compare three groups of digits](/en/guide/rooms-and-friends#verify) in person or over another trusted channel |

If you still have your old device, [pairing](/en/guide/devices#pair) skips another administrator review. Friends on previously verified devices needn’t read out the digits on every call. A newcomer can say hello first. Save the private conversation until everyone is sure who’s there.

## Ten people meet for the first time. How many checks? {#pairs}

Assume one device per person. Start with two and move up to ten. Keep the slider at ten and select **One newcomer**. The other nine have already verified each other. None has checked device 1 before.

<PairCount />

A dashed line still needs a check. It becomes solid once both people save their confirmations and the client receives valid reports from both sides. Ten strangers make 45 pairs, but **you only need to check your own nine peers**. Adding one person to nine mutually verified friends adds just nine pairs. You cannot verify two other people on their behalf.

If every pair had to finish before connecting, one missed comparison could leave everyone waiting outside. Chirp checks eligibility to communicate first and shows which pairs remain unverified in the call. That lets you talk sooner. It also means you need to watch for new arrivals.

[What 2/3 and 3/3 mean](/en/guide/rooms-and-friends#pairs) · [Who sees verification relationships?](/en/reference/security#visibility)

## How can people keep talking while I join? {#call}

Pip and Sal are in a call. You select **Join room** and wait. When it’s your turn and the devices on both sides have checked that they can communicate, all three begin preparing the next round. You still can’t hear the call. Pip and Sal can keep talking while their authorization and permits remain valid. Once the three devices have checked the roster and keys and the site has all confirmations, each device switches when it receives the decision.

**A departure has a different priority.** The next words should reach only those staying. The old round stops and the remaining members build a new group. There’s no grace period for old audio when the room loses a member, so a short pause is more likely.

Keys change periodically even if everyone stays. Waiting for an old permit to expire before arranging the next one could cost half a word in network delay. Chirp prepares ahead and, when conditions allow, includes a new permit in the switch. The receiver still checks which round each frame belongs to. [Follow the 60-second timeline](/en/reference/e2ee-v6#rotation)

### Does my phone upload nine copies in a ten-person room? {#media}

Just one. LiveKit forwards the same encrypted payload to subscribers. That saves phone upload bandwidth and puts the forwarding traffic on the server. It also explains why the website may load and sign-in may work even when a blocked media port leaves the room silent. [Estimate extra bandwidth](/en/reference/e2ee-v6#bandwidth) · [Check the ports](/en/hosting/operations#ports)

## The birthday guest arrives halfway through an upload {#files}

You’re sending Pip a photo of Sal’s cake. Sal joins the room. Did you just spoil the surprise?

It depends on **who has fully joined when the site reserves space for the file**. Unverified devices count. Those still waiting do not. If only you and Pip were in the room then, Sal won’t get the old description and key upon joining.

**Choosing an attachment starts sending it. Check the list before opening the picker.** Suppose Sal joins while you’re picking a photo. If the app says the roster changed and the photo didn’t go out, decide whether Sal should see it. Check the new list before selecting it again.

If there’s a thumbnail, it arrives with the file description. The original takes a separate path in chunks. A large download can resume without holding up the chat. Seeing the preview doesn’t mean you have the original yet. Even an original recipient gets a new entry ID on leaving and rejoining, so they can’t retrieve the original transfer. Before resending, check the new roster.

[Save a photo](/en/guide/chat#save) · [Recipient selection](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go#L909) · [Resuming and receipts](/en/reference/attachments#resume)

### What about chat history? {#history-in-room}

Rooms suit people who are online together. Late arrivals get no earlier messages. After leaving, you can’t scroll back through a previous call. If you need a record of a decision, agree with the group and save what you need before leaving. Remember that others can keep copies too. [What a message tag establishes](/en/reference/deniability)

## What does running a site involve over time? {#admin}

The prebuilt image keeps the first start short. Someone still needs to look after the site root, review requests, renew credentials each year and check that backups can actually be restored.

**Day one**

1. On the server, [set up and start the site](/en/hosting/). Move the site root backup offline and [generate an invite](/en/hosting/verification#invite).
2. In your app, open the invite, save the account recovery file and password, then [submit your registration](/en/hosting/verification#apply). Copy the request ID and full device fingerprint.
3. Check both on the server and [approve the first administrator](/en/hosting/verification#bootstrap).
4. [Activate and sign in](/en/hosting/verification#activate) on the original device. Pair a spare device and try signing in on it.

**After setup**

- **Day to day.** Contact applicants through a trusted channel. The site root issues online credentials. It cannot replace a member’s lost account backup.
- **Renewing or moving.** [Check the expiry date](/en/hosting/renewal#dates). Compare [three histories](/en/hosting/maintenance#three-histories) before restoring. A backup may open perfectly and still be missing the most recent revocation.

## Follow the changes in the code {#history}

These are **public repository commits** from December 2026. Dates refer to the code appearing in the public repository. Each link opens the corresponding change.

| Public commit | What it means today |
| --- | --- |
| [Dec 18 · Room admission](https://github.com/YouZiFeiLe/Chirp/commit/e4afbe233ea35c73a95434ee4bb414de9852b227) | The app separates eligibility from personal verification. You can talk and then see which pairs still need to check each other |
| [Dec 21 · Same-roster rotation](https://github.com/YouZiFeiLe/Chirp/commit/a8513abee96b481d300111a73d11213a1dd12b88) and [Dec 23 · Apple integration](https://github.com/YouZiFeiLe/Chirp/commit/89bad52f0b47b71bafb6229565014e6b63ea41ac) | During a routine rotation, devices try to carry verification status and the first permit into the new round. When membership or authorization changes, devices recheck access automatically. Previously verified devices need no repeat comparison just because someone joined. Check new devices separately |
| [Dec 30 · Windows login and tray](https://github.com/YouZiFeiLe/Chirp/commit/04be6128c9637a5ea59582409cc5a06c0572a22c) | Automatic login and deliberate switching are separate choices. Closing to the tray leaves your microphone as it was. Mute it first if you want to go quiet |
| [Dec 31 · Apple registration and authorization](https://github.com/YouZiFeiLe/Chirp/commit/bd942d81dc963e23e39f836d36c13e93f9d3fca5) | Pick one folder for both backup files and let the app read them back. When a former contact deletes an account, a new device cross-checks the authorization directory and member list |

The aim for Beta is to make breaking updates less frequent. Before deployment, still check [which clients and services need updating together](/en/changelog/2027-01-01-b1-beta).
