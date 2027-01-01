---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T14:20:00+08:00'
description: "Clear security boundaries for Chirp V6 E2EE: role-by-role metadata visibility, endpoint realism, how three local anti-rollback histories catch backup rollbacks, and incident playbooks."
---

<script setup>
import PhotoVisibility from '../../.vitepress/theme/components/PhotoVisibility.vue'
</script>

# What does end-to-end encryption protect?

End-to-end encryption keeps eavesdroppers and curious servers out of your conversation, but it cannot substitute for **checking who is sitting in the room before you speak**—and no cryptography can stop a recipient from taking a screenshot, setting a voice recorder next to a speaker, or leaking plaintext from a compromised endpoint. A newly admitted member you have never verified can still hear you, read new chat messages and receive files; a room password only gates who can request entry.

[Check a call](#room) · [Who sees what](#visibility) · [A lost phone or backup](#respond) · [Site incidents](#site) · [Key scope](#scope)

## The call is encrypted. What else should I check? {#room}

1. **Watch your microphone.** By default, Chirp attempts to unmute on join, so audio can leave your device before you hit **Mute**. Cancel the pending attempt if it hasn’t completed, or hit **Mute** once live—pausing playback or locking the screen does not mute your mic. [Locking and background calls](/en/guide/audio-and-profile#background)
2. **Audit the admitted roster.** Waiting members receive zero room content; once formally admitted, they receive everything sent from that switch onward (past messages are never replayed). Before speaking privately with one person, confirm only the two of you are admitted—tapping someone’s avatar does not turn group chat into a private DM.
3. **Check verification progress.** On Apple devices, **Verification incomplete** signals unverified pairs; **Checking verification status** means a live report is missing; **Everyone verified** lights up only when every pair holds fresh, bidirectional confirmations. Solo rooms have nobody to verify. Hold private topics whenever membership shifts or checks are pending; if you see **Security alert** (Apple), **Security issue** (Windows) or **Room security uncertain** (Android), mute immediately, stop sending and leave to investigate. [Compare devices and read the status](/en/guide/rooms-and-friends#status)

Arrival chimes can be muted, masked by speech or still queued to play. Remember that [selecting an attachment starts sending immediately](/en/guide/chat#send): inspect the roster before opening the picker, and if the app halts a send due to a roster change, review the new list before reselecting.

## Who can see what? {#visibility}

Imagine sending Pip a photo with only the two of you in the room—and the original still embeds GPS coordinates. Toggle viewpoints below to trace exactly what each role observes.

<PhotoVisibility />

The table below separates **metadata and content visibility** across standard deployment roles. If the same person both operates the server and joins your room, combine the two rows.

| Role | What is visible during normal operation |
| --- | --- |
| Signed-in site member | Nicknames, avatars, rooms, admitted members and waiting counts, including locked rooms. The lobby hides the identities of people waiting. Members can query authorization for activated accounts and registered devices |
| Device taking part in group setup | Reports addressed to it can reveal verification relationships between other members. Private notes stay out of these reports. Admitted members also see pending entries and progress |
| In-app administrator | Applications, members, room settings and maintenance. Admin access alone provides no chat history or listening feature. Joining as a member gives the same access to new content as everyone else |
| Go service | Accounts, applications, certificate chains, avatars, submitted room passwords, verification participants, room entries and file delivery. It can link accounts, entry IDs, media aliases and transfers. Private notes, short codes and verification reports stay unreadable to the relay in the protocol |
| LiveKit | Rooms, media aliases, signaling, network addresses, tracks, headers, the first Opus byte and timing. Devices encrypt the audio before sending it, but packet sizes and timing remain visible |
| Network and HTTPS endpoint | The network operator can observe addresses, timing and traffic volume. The HTTPS proxy also sees outer paths, public discovery data, file tickets, ranges and ciphertext |
| Host operator | Storage, running processes, configuration and logs. Your choice of operator affects who has custody of this information |

**Room passwords are verified by Go in plaintext** against a salted Argon2id verifier stored in SQLite—never reuse your account recovery password or any other service password as a room password. [Submission](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sessions.go) · [Storage](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/room_password.go)

Clients may query external NTP servers even before your first site connection, and Windows, Android and direct Mac downloads check for updates against the download server (iPhone, iPad and Mac App Store builds skip that request). Those external endpoints see your source IP and timestamp. [External connections and updates](/en/privacy#updates) · [Where audio and files travel](/en/reference/architecture#routes)

## Something looks wrong. Where do I start? {#respond}

**First reflex: mute and stop sending.** Leaving immediately terminates active transfers and wipes this room’s local chat, drafts and temporary attachment cache (separately saved files remain untouched). Read any leave confirmation prompt carefully before proceeding.

| What happened | First action |
| --- | --- |
| One digit differs | Choose **Numbers Don’t Match** (Apple), **Different** (Android) or **Numbers differ** (Windows). Mute and pause private conversation. The check ends but the call can continue. Contact your friend through a separate familiar channel before [trying again](/en/guide/rooms-and-friends#verify) |
| A friend has a new phone or a fingerprint changed unexpectedly | If the member card is still available, note the account and full device fingerprint. Leave the room and check with your friend over a trusted channel. Verify new devices separately. If records conflict, keep the original and involve the administrator |
| You lost a device | Sign in on another trusted, authorized device, taking over the session if prompted. [Permanently revoke the lost device](/en/guide/devices#revoke). If you can’t sign in, contact the administrator. Review **every device on the account**. The list doesn’t show who authorized whom. Other devices approved by the lost one remain valid. Check any unfamiliar devices and revoke each one that isn’t yours |
| You lost only the backup file | Check whether the recovery password could be exposed too. If you can pair another device, preserve access first. Pairing cannot issue a replacement backup. Keep the plaintext password file separate |
| Someone got your `.chirpkey` and password, or your sync key may be exposed | Ask the administrator privately to decline unfamiliar recovery requests. Recovering the same account keeps its root and sync key. Discuss whether to [retire the account and register again](/en/guide/devices#missing). Ask friends to check the new identity |

Keep the distinction sharp: removing trust changes only your local verification judgment, whereas stripping login and room access from a lost device requires **permanent revocation or a ban**. **Never wait for the next 60-second key rotation to expel a lost device**—so long as it remains on the authorized roster, the next OpenMLS round will faithfully hand it fresh keys.

## How should an administrator respond? {#site}

- **Approved the wrong device.** Verify the account ID, device ID and full 96-digit fingerprint before [banning a single device or the whole account](/en/hosting/admin-console#ban). Bans are irreversible; keep at least one working administrator device intact.
- **Site root, online private key or database history in doubt.** Isolate the public entry point, halt approvals and automated deploys, preserve existing disk state and audit [issuance, authorization and sync histories](/en/hosting/maintenance#three-histories) in a trusted environment. An annual renewal cannot repair a compromised offline site root.
- **Suspected vulnerability in software or defaults.** [File a private GitHub security advisory](https://github.com/YouZiFeiLe/Chirp/security/advisories/new) with versions, platform, expected vs. observed behavior and minimal redacted reproduction steps; keep raw logs, tickets, private keys and backups strictly local. [Security policy](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md)

### Why did an old device warn me when the new one didn’t? {#history}

Picture an operator accidentally restoring a three-day-old database backup: a lost device revoked yesterday suddenly reappears, or your encrypted trust store jumps back to an earlier version. Your existing device immediately sounds the alarm, while a freshly paired phone sees nothing amiss. That happens because the existing device retains **three local monotonic anti-rollback histories** that the newcomer has never observed—so whenever a conflict fires, **preserve the older device as your forensic baseline instead of wiping and reinstalling**.

| Local record | What the device can detect |
| --- | --- |
| [Site identity](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/DeviceIdentityStore.swift) | A different site ID or root fingerprint at the same host and port, or a lower online generation |
| [Device authorization](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AuthorizationAuthority.swift) | A lower revision for a particular account or the return of an identity previously denied permanently |
| [Address book](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/TrustBook.swift) | An older sync version or different ciphertext at a version already accepted |

Neither pairing nor account recovery migrates all three local high-water marks, leaving a brand-new device without a prior reference point to spot rollbacks.

## How far does each key reach? {#scope}

The breakdowns below assume compromise of a single piece of key material. If an entire endpoint is compromised, include everything currently on screen, saved files and other active sessions on that machine.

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

Devices can learn of a revocation a few seconds apart: signed authorization snapshots last 60 seconds and media permits last at most three seconds, each independently enforced, with zero old-audio grace (0 ms) when a member is removed. Ultimately, no protocol timer can serve as a countdown for copies already saved outside the app. [Rotation and deadlines](/en/reference/e2ee-v6#rotation) · [Message deniability](/en/reference/deniability) · [Formal verification](/en/reference/formal-verification)
