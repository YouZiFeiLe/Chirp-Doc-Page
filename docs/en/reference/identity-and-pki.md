---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Inside Chirp V6's dual-root post-quantum PKI: offline site and account roots, 8-level device certificate chains, 4-message commit-reveal PQ-SAS verification, bounded authorization directory and CAS-protected trust store sync."
---

# Site identity, device certificates and friends

A friend gets a new phone. Same avatar, same display name—their phone even remembers the private nickname they gave you. Yet the moment you join a call together, your app flags an unverified device again.

**Your friend synced their note about you; you previously verified their old phone’s cryptographic identity.** Those records live in two separate encrypted trust stores, and neither can speak for the other. [Compare the short code on their new phone](/en/guide/rooms-and-friends#verify) first, then trace how Chirp’s dual-root post-quantum PKI binds sites, devices and peers together.

[Codes](#codes) · [Pairing](#pairing) · [Friend verification](#sas) · [Authorization](#directory) · [Sync](#sync) · [Revocation and deletion](#revoke)

## Which key do I need? {#roots}

Chirp’s trust model rests on two independent `ML-DSA-87` signature hierarchies: the **site root** proves which site you reached, and each **account root** proves which devices belong to that account. Keeping them separate means annual site renewals never disturb account trust, and device changes never touch site identity.

<DeviceTrustTreeDiagram />

### What changes at renewal? {#site}

At initialization, `chirp init` encrypts the site’s 32-byte offline root seed into `server-root.chirproot` by default. The live server never touches that root key, holding only an online private key. Each run of `chirp rotate-online-key` uses the offline root to issue a fresh online certificate and delegation valid for **one calendar year**, and the online key signs a manifest embedding that delegation’s digest.

Members therefore keep using the exact same connection code across [annual renewals](/en/hosting/renewal#dates). Whenever a client retains its local site record, it verifies the site ID, root fingerprint and highest accepted generation for that host and port—Android, for instance, advances that anti-rollback floor only after a complete handshake succeeds. If a site ID or root shifts, or a generation moves backward, verify with the operator before continuing.

[Files and connection codes](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) · [Delegation and manifest checks](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go) · [From HTTPS to the inner handshake](/en/reference/architecture#pq-tunnel)

### Does a chain limit mean a device limit? {#device-keys}

**No.** The **8-level cap** limits generational depth, not total headcount. One laptop can directly sign certificates for ten phones side by side and every single branch stays the exact same length; you hit the ceiling of **eight device certificates** only by nesting delegations generation after generation until an eighth-generation device tries to sign a ninth. At depth eight, pair from a shorter-chain device or [recover directly from your account backup](/en/guide/devices#recover). [What’s in the backup?](/en/reference/chirpkey)

Registration creates an account ID, an account root key and a 32-byte trust-store sync key. Every device independently generates three purpose-separated private keys, and its [COSE_Sign1](https://www.rfc-editor.org/rfc/rfc9052.html#section-4.2) certificate binds all three public keys to the site, account, device ID and issuer.

| Device key | When the app uses it |
| --- | --- |
| Signing key, ML-DSA-87 | Issue a certificate for a new device or sign a permanent revocation for another device on your account |
| Login key, ML-KEM-1024 | Answer channel-bound challenges for activation, sign-in and account deletion |
| Peer key, ML-KEM-1024 | Drive device pairing, friend PQ-SAS verification and pairwise `pqKK` handshakes inside a room |

Both registration and recovery persist a pending request locally; keep that request and your backup files intact until first activation finishes. Once approved, registration must [activate on the originating device](/en/guide/first-call#activate). Regular recovery requires an activated, unbanned account and proceeds straight to sign-in upon approval. Activation and sign-in each consume a fresh single-use challenge, and a successful sign-in immediately supersedes any prior session on that account, including its room access. [Reconnecting](/en/reference/api#reconnect) · [Certificate checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/identity.rs)

## Which code can I share? {#codes}

| Purpose | Contents |
| --- | --- |
| [Invite someone to a site](/en/hosting/verification#invite) · `chirp://connect` | `v=6`, the public HTTPS address `origin`, the 32-byte site ID `sid` and `root`, the SHA-384 fingerprint of the site root public key |
| [Authorize your own new device](/en/guide/devices#pair) · `chirp://pair` | `sid`, `origin`, a pairing session ID `session` and `hash`, the SHA-384 digest of the new device’s proposed identity. Scan this only with your own existing device |

All binary fields use unpadded Base64URL encoding. The connection code carries only the root fingerprint `root`; discovery returns the full public key for verification. Preserve the exact spelling of `origin`—for example, `https://chat.example.org` and the explicit `:443` form share one local host record, yet signatures and recovery backups bind the exact canonical text.

During approval, always verify both the request ID and **all 96 hexadecimal digits of the device fingerprint** (the SHA-384 digest of the complete terminal certificate). The 12-digit prefix displayed in calls is only a visual shorthand for telling similar devices apart. To add a friend, verify directly inside a room.

## Pairing has two five-minute windows {#pairing}

The new phone generates its device ID and three keys locally, then displays a pairing code. Once your signed-in laptop scans it, both sides execute the [four-message exchange](#sas) to derive three four-digit groups. Because the phone does not yet hold a signed certificate, it substitutes the digest of its proposed identity, binding both the pairing context and session ID while deriving a one-time symmetric key.

1. **Window 1: five minutes from starting the exchange.** Compare the digits and confirm on both devices. The laptop validates the phone’s confirmation tag, rechecks its own live authorization and issues a child certificate. It encrypts the sync key under the temporary key using AES-256-GCM with the new device ID as AAD, records the new fingerprint and calls `/pair` to register the phone. After the phone verifies the laptop’s tag, the laptop relays the 32-byte pickup code (`claim`) exactly once—all within this initial five-minute window.
2. **Window 2: five minutes for pickup from registration.** The phone submits the raw 32-byte code to `/pair/pickup`, where the server locates the delivery by its digest; retries with the same code succeed while the delivery stays live. The two windows overlap: start at 15:00 and register at 15:04, and the phone must receive the code before 15:05, then has until 15:09 to complete pickup.
3. **Sign in immediately after pickup.** The phone verifies the certificate chain, device ID and all three public keys, decrypts the sync key and stages the identity. [Follow the platform prompts](/en/guide/devices#finish-pairing) to sign in with the phone’s own login key. Pairing needs no administrator approval and never transfers the account root seed.

First successful sign-in on the new phone, device revocation, an account ban or a server restart clears the delivery immediately. **An interrupted pickup can still leave a registered device.** Resume pending pickup on the phone first; once signed in, verify that the local device ID matches the pairing device ID—**if they match, you are done.** Do not sign back in on the laptop, which would evict the new session; check the registration on the laptop by device ID and full fingerprint only if the phone failed to save its identity. [Resume an interrupted pairing](/en/guide/devices#interrupted) · [Delivery and pickup](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) · [Apple pairing flow](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/DevicePairingSession.swift)

## Why exchange four messages and still read the digits aloud? {#sas}

Both peers must be fully admitted to the room. The relay binds `room_context` to the room, session, both entry IDs and both device fingerprints. Invitations expire after ten minutes or immediately if either peer leaves; as long as both identities and entry IDs remain intact, a third person joining or a routine key rotation will not interrupt the exchange.

This four-message commit-reveal handshake works like sealing your rock-paper-scissors throw in an opaque envelope, swapping tamper-evident hashes, and opening both envelopes only after both sides are locked in—neither party can peek at the other’s nonce and grind a matching short code. In the diagram below, the phone reveals its random value only in message three, after both sides have already committed to their ML-KEM encapsulations.

<VerificationFlowDiagram />

Both devices feed three shared secrets, both random nonces and the full exchange context into HKDF-SHA384 to derive five bytes, split the top 39 bits into three 13-bit integers, and format each as four decimal digits from `0000` to `8191`. **Read leading zeroes aloud as well.**

Compare all three groups in person or over an independent channel where you recognize your friend. If even a single digit differs, [report the mismatch](/en/guide/rooms-and-friends#verify)—choose **Numbers Don’t Match** on Apple devices, **Different** on Android or **Numbers differ** on Windows. The call will not drop automatically: mute, pause private discussion and verify out of band.

Once all digits match and both users confirm, the devices exchange directional HMAC tags, reverify identity and authorization, and persist their local records independently. Your peer may still need to retry if their connection blipped after yours saved.

[See the comparison screen](/en/guide/rooms-and-friends#verify) · [Messages and short code derivation](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/security.rs) · [Invitations and relay](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sas.go)

## Why refresh authorization just after verification? {#directory}

Suppose a friend verified your phone yesterday, and this morning you lost it and permanently revoked it from your laptop. Your friend’s verification record still proves that phone once belonged to you, but it cannot tell whether the phone is **still authorized right now**. That requires a fresh signature from the site.

1. `/status/targets` streams a bounded `CBOR-seq` directory of all activated accounts and registered devices—including banned accounts and revoked devices—which the client must [consume through its explicit terminator](/en/reference/api#streams) (capped at 2,048 accounts and 8,192 devices). The directory reveals neither online presence nor who has verified whom.
2. For each target device, the client generates a fresh 32-byte challenge and fetches a signed statement from `/status`, checking site identity, generation, signature, challenge, account root, certificate chain, timestamps and account revision. Statements expire after 60 seconds, and the earliest expiry across a room roster can narrow the usable window; Android, for example, refreshes every 20 seconds.
3. Each device remembers accepted account revisions and permanent denials locally. When fresh authorization cannot be fetched, stale records never extend access—though a failed refresh alone does not imply a permanent ban.

**What if someone deletes their account?** On Apple and Android, if an entire account disappears from both the complete authorization directory and the latest member list, the app retains prior fingerprints without blocking sign-in; absent devices lose all access and stay hidden from current friends, though absence alone cannot prove deletion. If the account still exists yet a previously registered device vanishes, validation still fails.

[Directory](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [Apple checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AuthorizationAuthority.swift) · [Android checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/Authorization.kt)

## What follows me to a new phone? {#sync}

Your encrypted address book—the trust store—is scoped strictly per `(site ID, original address, site root fingerprint, your account)`. For each peer account it persists a 48-byte root-key digest, while signature verification still fetches and checks the complete 2,592-byte `ML-DSA-87` public key.

- **First contact (TOFU).** Browsing the lobby or waiting in queue writes nothing. Once local group-proof verification succeeds, the client pins each peer’s device fingerprint as `seen` before publishing a Welcome or submitting `ready`—so the record can persist even if admission later aborts.
- **Per-device verification, per-account notes.** Each peer device carries its own `verified` flag and platform snapshot, while all verified devices under one peer account share a single private note of 1 to 80 Unicode code points. Any new device must still be verified on its own.
- **What moves and what stays.** Pairing or recovery transfers the 32-byte sync key so the new device can decrypt the site-hosted store, whereas the old device’s local anti-rollback version floor and manual local trust removals stay behind.

Sync updates are protected by **compare-and-swap (CAS) anti-rollback**. Suppose `/sync/get` returns version 7: the client encrypts the updated store with AES-256-GCM binding the site, your account and target version **8** in AAD, while submitting expected base version **7** to `/sync/put` (“commit version 8 only if you still hold version 7”). A fresh store starts at version 0 with `null`. Locally, each device tracks the highest accepted version and the SHA-384 digest of its ciphertext, rejecting both version regressions and swapped ciphertexts at the same version.

Plaintext size is capped at **262,080 bytes**. When space runs low, [manage unverified devices](/en/guide/rooms-and-friends#friends): you may forget a device marked `seen` (never verified) only if it remains authorized and its identity matches your records, while devices active in calls or pairing are protected. Forgetting syncs across your devices—note that removing the last device under a peer account can also remove the local baseline used to check its account root.

[Format and version checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/TrustBook.swift) · [Encrypted sync](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/TrustSync.kt)

## Remove trust, revoke, ban or delete? {#revoke}

| Action | Effect |
| --- | --- |
| [Remove trust locally](/en/guide/rooms-and-friends#friends) | Hides that device’s note here and reports the pair as unverified at the next update. This edit stays local. The call continues and you can verify again |
| [Revoke your lost device](/en/guide/devices#revoke) | Another authorized device on your account signs a `/revoke` statement. Revocation is permanent. Check each child device separately. Its certificate still works |
| Ban as an administrator | `/admin/ban-device` disables one device. `/admin/ban-account` blocks the entire account, including recovery from a backup. Both are permanent. The device blacklist in Friends is read-only |
| [Delete your account](/en/guide/devices#delete-account) | Your login key answers a 60-second challenge bound to the current tunnel. The site removes the profile, devices, encrypted sync data and your uploads, releases the nickname and keeps digests to prevent reuse of IDs and keys. Existing backups and copies saved by others remain |

`409 LAST_ADMIN` means deletion would leave the site with zero usable administrator **accounts**—pairing a second device still leaves only one account. Because there is currently no path to promote a regular member to admin, the sole administrator [cannot delete their own account](/en/guide/devices#delete-account).

Account deletion is confirmed only when `POST /account/delete` returns HTTP 200 with a single byte, CBOR `null` (`0xf6`). If network loss leaves the outcome ambiguous, retain your local identity until you confirm status with the site. [Deletion transaction](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go) · [API responses](/en/reference/api#routes)
