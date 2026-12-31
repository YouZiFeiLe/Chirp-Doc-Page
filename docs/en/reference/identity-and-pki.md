---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2027-01-01T02:21:07+08:00'
description: "Why a friend’s new phone needs verification, who signs each device certificate and how pairing, authorization and private notes work."
---

# Site identity, device certificates and friends

A friend gets a new phone. Their photo and nickname are the same. Their new phone even knows the nickname they gave you. Why does your call show an unverified device again?

**Your friend recovered their note about you. You verified their old phone.** Those records live in two different encrypted address books. [Compare the numbers on the new phone](/en/guide/rooms-and-friends#verify) before you discuss anything private.

[Codes](#codes) · [Pairing](#pairing) · [Friend verification](#sas) · [Authorization](#directory) · [Sync](#sync) · [Revocation and deletion](#revoke)

## Which key do I need? {#roots}

There are two chains of signatures. The site root identifies the site you connect to. Your account root ties devices to your account. Both use ML-DSA-87.

<DeviceTrustTreeDiagram />

### What changes at renewal? {#site}

During setup, `chirp init` saves the site’s 32-byte root seed in an encrypted file named `server-root.chirproot` by default. The running service only needs the online private key. Each time the operator runs `chirp rotate-online-key`, the site root issues a certificate and a delegation for a new generation of the online key. They last **one calendar year**. The online key signs a manifest containing a digest of that delegation.

Members keep using the same connection code across [annual renewals](/en/hosting/renewal#dates). As long as the device retains its local site record, it checks the site ID, root fingerprint and highest accepted generation for that host and port. Android, for example, raises that minimum generation only after a successful handshake. Contact the operator if the site ID or root changes or the generation goes backwards.

[Files and connection codes](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) · [Delegation and manifest checks](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go) · [From HTTPS to the inner handshake](/en/reference/architecture#pq-tunnel)

### Does a chain limit mean a device limit? {#device-keys}

Count the signatures on the path from your account root to one device. That path can contain **up to eight device certificates**. If a laptop signs for two phones directly, both paths have the same length. At depth eight, pair from another authorized device with a shorter path or [recover from your backup](/en/guide/devices#recover). [What’s in the backup?](/en/reference/chirpkey)

Registration creates an account ID, an account root key and a 32-byte sync key. Each device also has three private keys of its own. Its [COSE_Sign1](https://www.rfc-editor.org/rfc/rfc9052.html#section-4.2) certificate binds the corresponding public keys to the site, account, device and issuer.

| Device key | When the app uses it |
| --- | --- |
| Signing key, ML-DSA-87 | Issue a certificate for a new device or sign a revocation for another device on your account |
| Login key, ML-KEM-1024 | Answer challenges for activation, sign-in and account deletion |
| Peer key, ML-KEM-1024 | Pairing, verification with a friend and the `pqKK` handshake between two devices in a room |

The app saves a pending request for registration or recovery. Keep the request on the original device and retain the backup. After registration is approved, [activate on that device](/en/guide/first-call#activate). Regular recovery requires an active, enabled account. Once recovery is approved, the device can go straight to sign-in. Activation and sign-in each use a fresh challenge. A successful sign-in replaces the previous session on that account, including its room access. [Reconnecting](/en/reference/api#reconnect) · [Certificate checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/identity.rs)

## Which code can I share? {#codes}

| Purpose | Contents |
| --- | --- |
| [Invite someone to a site](/en/hosting/verification#invite) · `chirp://connect` | `v=6`, the public HTTPS address `origin`, the 32-byte site ID `sid` and `root`, the SHA-384 fingerprint of the site root public key |
| [Authorize your own new device](/en/guide/devices#pair) · `chirp://pair` | `sid`, `origin`, a pairing session ID `session` and `hash`, the SHA-384 digest of the new device’s proposed identity. Scan this only with your own existing device |

Binary fields use unpadded Base64URL. The connection code carries the root fingerprint. Discovery supplies the full key. Keep the original spelling of `origin`. For example, `https://chat.example.org` and the same address with an explicit `:443` share a local host record, but signatures and backups bind the exact text.

For approval, compare the request ID and **all 96 hexadecimal digits of the device fingerprint**. The fingerprint is the SHA-384 digest of the complete last certificate in the chain. The 12-digit prefix shown in a call helps distinguish similar devices. To add a friend, start verification in the room.

## Pairing has two five-minute windows {#pairing}

The new phone generates its device ID and three keys, then shows a pairing code. The signed-in laptop scans it. Both sides run the [four-message exchange](#sas) and display three groups of digits. The phone uses the digest of its proposed identity in place of a certificate fingerprint. The exchange also binds the pairing purpose and relay session ID and derives a temporary key.

1. **Up to five minutes from opening the exchange on the new phone.** Compare the digits and confirm on both devices. The laptop checks the phone’s confirmation tag, rechecks its own authorization and issues a certificate. It encrypts the sync key with the temporary key using AES-256-GCM and the new device ID as associated data. It records the certificate fingerprint and calls `/pair` to register the phone. The phone checks the laptop’s tag. The laptop can relay the 32-byte pickup code (`claim`) once. The phone needs to receive it within this first window.
2. **Five minutes for pickup, starting at registration.** The phone sends the original code to `/pair/pickup`. The server uses its digest for lookup. The phone can retry with the same code while the delivery is available. The two windows overlap. If you start at 15:00 and register at 15:04, the phone needs the code before 15:05 and can use it until 15:09.
3. **Sign in after pickup.** The phone checks the certificate chain, ID and three public keys, decrypts the sync key and stages the identity. [Follow the platform prompts](/en/guide/devices#finish-pairing) to sign in with the phone’s own login key. Pairing needs no new administrator approval and never transfers the account root seed.

The first successful sign-in on the phone, revocation of that device, an account ban or a service restart clears the delivery. **A missed pickup can leave a registered device.** Resume any pending pickup on the phone. After sign-in, compare the local device ID with the device ID shown during pairing. **If the device IDs match, you’re done.** Signing back in on the laptop would replace the new session. Only if the phone failed to save the identity should you check the registration on the laptop by device ID and full fingerprint. [Resume an interrupted pairing](/en/guide/devices#interrupted) · [Delivery and pickup](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) · [Apple pairing flow](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/DevicePairingSession.swift)

## Why exchange four messages and still read the digits aloud? {#sas}

Both friends must have joined the room. The relay checks the room, session, two entry IDs and two device fingerprints in `room_context`. An invitation lasts up to ten minutes from the time it was sent. Either friend leaving ends it. If both identities and entries remain valid, someone else joining or a routine key rotation need not interrupt the comparison.

Imagine writing two notes and sealing both envelopes before opening either one. In this exchange the phone reveals its random value in message three. By then both devices have committed to their encapsulations.

<VerificationFlowDiagram />

Each device feeds three shared secrets, two random values and the exchange context into HKDF-SHA384 to derive five bytes. It takes the top 39 bits and splits them into three 13-bit numbers. Each appears as four digits between `0000` and `8191`. **Read the leading zeroes too.**

Compare all three groups in person or over a separate channel where you recognize your friend. If a digit differs, [report the mismatch](/en/guide/rooms-and-friends#verify). Choose **Numbers Don’t Match** on Apple devices, **Different** on Android or **Numbers differ** on Windows. The call won’t hang up automatically. Mute, pause private conversations and check with your friend another way.

If all digits match and both people confirm, the devices exchange direction-specific HMAC tags, check identity and authorization, then save their own records. Your friend may still need to retry even if your side saved successfully.

[See the comparison screen](/en/guide/rooms-and-friends#verify) · [Messages and short code derivation](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/security.rs) · [Invitations and relay](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sas.go)

## Why refresh authorization just after verification? {#directory}

Say a friend verified your phone yesterday. This morning you lost it and revoked it from another device. Your friend still has the verification record. To decide whether the phone can join a call now, the app needs a fresh signature from the site.

1. `/status/targets` lists activated accounts and registered devices, including banned accounts and revoked devices. The client must [read the entire sequence](/en/reference/api#streams), up to 2,048 accounts and 8,192 devices. The directory does not tell you who is online or who has verified whom.
2. The client generates a fresh 32-byte challenge for a device and fetches its signed status from `/status`. It checks the site, generation, signature, challenge, account root, certificate chain, timestamps and account revision. Each statement lasts 60 seconds. The earliest expiry across the set can shorten the usable time. Android, for example, refreshes every 20 seconds.
3. The device remembers accepted account revisions and permanent denials. If fresh authorization is unavailable, older records cannot extend access. A failed refresh alone tells you nothing about a permanent ban.

**What if someone deletes their account?** On Apple and Android, if the entire account disappears from both the complete directory and the latest member list, the app can retain old fingerprints and let you sign in. Those absent devices get no access and stay out of your current friends list. Absence alone cannot establish deletion. If the account is still there but a previously registered device is missing, validation still fails.

[Directory](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [Apple checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AuthorizationAuthority.swift) · [Android checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/Authorization.kt)

## What follows me to a new phone? {#sync}

The encrypted address book, or trust store, has a separate copy for each combination of site ID, original address, site root fingerprint and your account. For each peer account it stores a 48-byte digest of the root public key. Checking signatures still requires the full 2,592-byte key.

- **First meeting.** Browsing rooms and waiting for a place leave no record. After the local group proof passes, the app pins the device fingerprint as `seen` before publishing a Welcome or submitting `ready`. The record can survive even if the join later fails.
- **After verification.** Each device has its own `verified` state and platform at verification. All verified devices on the same account share a private note of 1 to 80 Unicode code points. A new device still needs its own check.
- **After a move.** Pairing or recovery gives the new phone the sync key to decrypt the copy held by the site. The old device’s local minimum version and manual trust removals stay behind.

Suppose `/sync/get` returns version 7. The app encrypts the next version using AES-256-GCM. Associated data includes the site, your account and the target version **8**. The version sent to `/sync/put` is **7**. It means “accept this change only if you still have version 7.” A new store starts at version 0 with `null`. The device remembers the highest version and a SHA-384 digest of its ciphertext. It rejects older versions and different ciphertext at the same version.

The plaintext limit is **262,080 bytes**. If you run out of space, [manage unverified devices](/en/guide/rooms-and-friends#friends). You can forget a device you have seen but never verified if it’s still authorized and its identity matches your records. Devices in use for a call or pairing are protected. That change syncs. Forgetting the last device on an account may also remove the record you use to check its root.

[Format and version checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/TrustBook.swift) · [Encrypted sync](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/TrustSync.kt)

## Remove trust, revoke, ban or delete? {#revoke}

| Action | Effect |
| --- | --- |
| [Remove trust locally](/en/guide/rooms-and-friends#friends) | Hides that device’s note here and reports the pair as unverified at the next update. This edit stays local. The call continues and you can verify again |
| [Revoke your lost device](/en/guide/devices#revoke) | Another authorized device on your account signs a `/revoke` statement. Revocation is permanent. Check each child device separately. Its certificate still works |
| Ban as an administrator | `/admin/ban-device` disables one device. `/admin/ban-account` blocks the entire account, including recovery from a backup. Both are permanent. The device blacklist in Friends is read-only |
| [Delete your account](/en/guide/devices#delete-account) | Your login key answers a 60-second challenge bound to the current tunnel. The site removes the profile, devices, encrypted sync data and your uploads, releases the nickname and keeps digests to prevent reuse of IDs and keys. Existing backups and copies saved by others remain |

`409 LAST_ADMIN` means deletion would leave the site without a usable administrator **account**. Pairing a second device still leaves you with one account. There’s currently no way to promote a member to admin, so the sole admin [can’t delete their account](/en/guide/devices#delete-account).

 A successful `POST /account/delete` needs HTTP 200 with exactly one byte, CBOR `null` (`0xf6`). If the outcome is uncertain, keep your local identity while you check with the site. [Deletion transaction](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go) · [API responses](/en/reference/api#routes)
