---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:06:39+08:00'
description: "Check who can receive a call, see what the site can observe and respond to a lost phone, exposed backup or unexpected identity change."
---

<script setup>
import PhotoVisibility from '../../.vitepress/theme/components/PhotoVisibility.vue'
</script>

# What does end-to-end encryption protect?

**Before sharing something private, check who is in the room.** A new member you haven’t verified can hear you, read new group messages and receive files. You need the room password to request entry to a locked room.

[Check a call](#room) · [Who sees what](#visibility) · [A lost phone or backup](#respond) · [Site incidents](#site) · [Key scope](#scope)

## The call is encrypted. What else should I check? {#room}

1. **Your microphone.** By default Chirp tries to turn it on when you connect. People may hear you before you tap **Mute**. Cancel the attempt if it is still pending. Once the mic is on, use **Mute** in the call controls. Pausing playback or locking the screen can leave it on. [Locking and background calls](/en/guide/audio-and-profile#background)
2. **The member list.** People waiting to join get no room content. Once admitted, they can receive new content. Past messages are never replayed to them. If you want to speak to one friend privately, check that only the two of you are in the room. Tapping their avatar still leaves you in group chat.
3. **Verification progress.** On Apple devices, **Verification incomplete** means some devices haven’t verified each other. **Checking verification status** means a current report is missing. **Everyone verified** requires current confirmation in both directions for every pair. When you’re alone there’s nobody to verify. Pause private conversations after membership changes or while checks are pending. Mute, stop sending and leave to investigate if you see **Security alert** (Apple), **Security issue** (Windows) or **Room security uncertain** (Android). [Compare devices and read the status](/en/guide/rooms-and-friends#status)

An arrival sound may be muted, lost in the conversation or still waiting to play. [Choosing an attachment starts sending it](/en/guide/chat#send). Check the list before picking a photo. If membership changed and the app stopped the send, review the new list before reselecting the file.

## Who can see what? {#visibility}

Imagine sending Pip a photo. Only the two of you are in the room and the original includes a location. Switch viewpoints to see which information travels with the photo.

<PhotoVisibility />

These roles describe a standard deployment. A server operator might also be a member of your room. In that case, consider what they can see in both roles.

| Role | What is visible during normal operation |
| --- | --- |
| Signed-in site member | Nicknames, avatars, rooms, admitted members and waiting counts, including locked rooms. The lobby hides the identities of people waiting. Members can query authorization for activated accounts and registered devices |
| Device taking part in group setup | Reports addressed to it can reveal verification relationships between other members. Private notes stay out of these reports. Admitted members also see pending entries and progress |
| In-app administrator | Applications, members, room settings and maintenance. Admin access alone provides no chat history or listening feature. Joining as a member gives the same access to new content as everyone else |
| Go service | Accounts, applications, certificate chains, avatars, submitted room passwords, verification participants, room entries and file delivery. It can link accounts, entry IDs, media aliases and transfers. Private notes, short codes and verification reports stay unreadable to the relay in the protocol |
| LiveKit | Rooms, media aliases, signaling, network addresses, tracks, headers, the first Opus byte and timing. Devices encrypt the audio before sending it, but packet sizes and timing remain visible |
| Network and HTTPS endpoint | The network operator can observe addresses, timing and traffic volume. The HTTPS proxy also sees outer paths, public discovery data, file tickets, ranges and ciphertext |
| Host operator | Storage, running processes, configuration and logs. Your choice of operator affects who has custody of this information |

**Go reads a room password to check it.** The database stores a salted Argon2id verifier. Pick a password you don’t use for account recovery or any other service. [Submission](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sessions.go) · [Storage](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/room_password.go)

The app may contact time servers before you first connect to a site. Windows, Android and the direct Mac download check for updates. iPhone, iPad and the Mac App Store build skip that download-site request. The relevant services can see the source IP and time. [External connections and updates](/en/privacy#updates) · [Where audio and files travel](/en/reference/architecture#routes)

## Something looks wrong. Where do I start? {#respond}

**Mute and stop sending first.** Leaving stops transfers and clears this room’s chat, drafts and temporary files on this device. Files you saved separately remain. Read the confirmation prompt before leaving.

| What happened | First action |
| --- | --- |
| One digit differs | Choose **Numbers Don’t Match** (Apple), **Different** (Android) or **Numbers differ** (Windows). Mute and pause private conversation. The check ends but the call can continue. Contact your friend through a separate familiar channel before [trying again](/en/guide/rooms-and-friends#verify) |
| A friend has a new phone or a fingerprint changed unexpectedly | If the member card is still available, note the account and full device fingerprint. Leave the room and check with your friend over a trusted channel. Verify new devices separately. If records conflict, keep the original and involve the administrator |
| You lost a device | Sign in on another trusted, authorized device, taking over the session if prompted. [Permanently revoke the lost device](/en/guide/devices#revoke). If you can’t sign in, contact the administrator. Review **every device on the account**. The list doesn’t show who authorized whom. Other devices approved by the lost one remain valid. Check any unfamiliar devices and revoke each one that isn’t yours |
| You lost only the backup file | Check whether the recovery password could be exposed too. If you can pair another device, preserve access first. Pairing cannot issue a replacement backup. Keep the plaintext password file separate |
| Someone got your `.chirpkey` and password, or your sync key may be exposed | Ask the administrator privately to decline unfamiliar recovery requests. Recovering the same account keeps its root and sync key. Discuss whether to [retire the account and register again](/en/guide/devices#missing). Ask friends to check the new identity |

Removing trust changes a decision on this device. Revocation or a ban removes login access. **Don’t wait for key rotation to deal with a lost device.** A device still on the authorized roster can receive the next round’s material.

## How should an administrator respond? {#site}

- **Approved the wrong device.** Check the account ID, device ID and full fingerprint before [disabling one device or the account](/en/hosting/admin-console#ban). Bans are permanent. Keep a working administrator device.
- **Site root, online key or database history in doubt.** Isolate the public entry point, suspend approvals and automatic deployments, and keep the existing copies. Check [issuance, authorization and sync history](/en/hosting/maintenance#three-histories) in a trusted environment. An annual renewal cannot restore trust in an exposed site root.
- **Possible issue in the software or default settings.** [Report it privately on GitHub](https://github.com/YouZiFeiLe/Chirp/security/advisories/new). Include versions, platform, expected and observed results and minimal redacted steps. Keep raw logs, tickets, private keys and backups on your own device. [Security policy](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md)

### Why did an old device warn me when the new one didn’t? {#history}

The old device may remember more. Keep it and its records while investigating a conflict. Clearing the app too soon can remove a useful point of comparison.

| Local record | What the device can detect |
| --- | --- |
| [Site identity](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/DeviceIdentityStore.swift) | A different site ID or root fingerprint at the same host and port, or a lower online generation |
| [Device authorization](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AuthorizationAuthority.swift) | A lower revision for a particular account or the return of an identity previously denied permanently |
| [Address book](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/TrustBook.swift) | An older sync version or different ciphertext at a version already accepted |

Pairing and recovery cannot reliably transfer all this local history. A device that has never seen a newer version lacks that point of comparison.

## How far does each key reach? {#scope}

These examples consider one item at a time. When you lose control of a whole device, also consider what was on screen, saved files and other signed-in sessions.

::: details Account, site and media credentials

| Material | Scope to check |
| --- | --- |
| Device login, peer and signing keys | Sign-in, peer verification and handshakes, or issuing and revoking devices, respectively. [Three separate keys](/en/reference/identity-and-pki#device-keys) |
| Opened account backup | Contains the account root and sync key. The latter protects the address book and notes. Store the backup separately from its plaintext password |
| Online site private key | Site identity and status signatures under the current delegation. Check permanent denials remembered by devices too |
| Offline site root | Future site key issuance. It cannot recover a member’s account |
| `livekit.keys` | Media service tokens and routing privileges. Devices in the group generate room content keys |
:::

::: details Scope and lifetime of room keys

- A voice leaf covers one frame number in one direction in one round. Its parent covers a range. A tree root covers the whole tree. A late window starts when the receiver discovers a gap. [Voice tree](/en/reference/e2ee-v6#binary-key-tree)
- A message key covers one body. A chain key matters for that sender’s subsequent messages in that round. If the message describes a file, include the file key inside it. [Message chains](/en/reference/e2ee-v6#chat)
- Chat authentication, audio status and verification reports use separate material. Pairwise channels can span rounds. Private group state may contain enough material to derive the round’s voice and chat keys again.
- A delivered file key, ciphertext and corresponding context can give access to the original and thumbnail. Rotation, expiry and revocation cannot recall copies already saved by others. [File delivery](/en/reference/attachments#receipts)
:::

Devices may learn of a revocation at different times. Authorization statements last 60 seconds and media permits at most three seconds. Both have to pass their own checks. Removing a member gives no old-audio grace period. None of these timers can tell you when every copy has disappeared. [Rotation and deadlines](/en/reference/e2ee-v6#rotation) · [Message deniability](/en/reference/deniability)
