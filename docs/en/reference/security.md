---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: "Chirp V6 security boundaries & compromise impact: visibility matrix, E2EE ready vs. Restricted/Fully Verified levels, TOFU & default mic-on boundaries, three local anti-rollback stores, compromise matrix, and incident response."
---

# Security Boundaries & Compromise Impact

Chirp V6 end-to-end encrypts **room audio payloads, chat text, file contents, thumbnails, per-peer audio status boxes, and pairwise encrypted verification reports**. At the same time, any honest security guide must state the other half clearly: **the server still knows who signed in, who shares a room, when communication occurred, and approximate packet sizes**; voice frames keep the 1-byte Opus TOC visible; and any legitimate participant can save files, screenshot, or record audio on their own device.

As YouZiFeiLe notes candidly in [A note from the developer](/en/#developer-note), every end-to-end encrypted voice tool rests on one hard assumption: **every participant’s endpoint device must itself be trusted.** Once an endpoint is compromised, an attacker can tap the microphone directly rather than fighting post-quantum math. For client permissions, data retention, and official Apple store policies, see [Privacy & Official Distribution](/en/privacy).

## Visibility Matrix Under Normal Operation

| Role | Visible Metadata or Content | Cannot See |
| --- | --- | --- |
| **Intermediate Network / ISP** | Outer TLS host, packet sizes, timing, UDP 7882 traffic cadence | Any inner HTTP/2 paths, accounts, room names, or plaintext voice/chat/files |
| **Outer Reverse Proxy (Nginx)** | Static homepage, discovery manifest, `/v6/tunnel` connection, outer chunk URLs, single-use Bearer tickets, Range headers & ciphertext lengths | Inner PQ TLS 1.3 requests (`/login`, `/admin`, `/room/signal`) or any room plaintext |
| **Go Server** | Accounts, device cert chains, nicknames/avatars, approvals, directory queries, in-room SAS endpoints, formal/waiting membership, room passwords (salted Argon2id), message kind/seq/size, file recipient list & ciphertext SHA-384, fixed-length box sizes | Room audio, chat text, filenames/MIME/thumbnails, attachment plaintext, file keys, Trust Store & private notes, PQ-SAS digits, and **who verified whom inside encrypted trust boxes** |
| **LiveKit SFU** | Room ID, random media aliases, internal signaling, client IPs, tracks, 1B Opus TOC, frame indices, random nonces, packet sizes & timing | Voice plaintext, mapping from random media aliases to real accounts (held only by Go) |
| **In-App Admin** | Approvals, rooms, member devices, and maintenance controls (host root also accesses disk/network/processes) | Admin rights grant **zero decryption keys** for voice, chat, or attachments |
| **Other Site Members** | Lobby room names, descriptions, password flags, formal/waiting counts (not waiting identities); authorized device directory | Any calls, messages, attachments, or private notes outside rooms they joined |

::: tip Unpadded Lengths & Metadata Privacy
Chat and attachment records are not length-padded: the server can compute plaintext file size from ciphertext length `L` (`records = ceil(L / 262160)`, `plaintext = L - 16 × records`). **Content confidentiality is not metadata anonymity.**
:::

## “E2EE Ready” vs. “Fully Verified / Restricted”

Under `chirp-room-security-v1`, the UI separates two distinct assurances:

1. **E2EE Ready (Transport & Keys Active)**: Your device is `active`, its media permit is valid, and WebRTC is connected—voice, chat, and files are encrypted end-to-end via OpenMLS `0x0022` and per-frame voice trees, unreadable to Go and LiveKit.
2. **Room Security Level (“Fully Verified” Green vs. “Security Level Restricted” Amber)**: Answers whether **every device pair in the room has completed manual 3-group PQ-SAS verification**.
   - **TOFU & Default Mic-On Boundary**: Legitimate devices pin on first successful build (`seen`) and join with microphone ON by default so everyday friend calls work effortlessly. Until human PQ-SAS is completed, the room shows **Restricted**—protecting against passive eavesdropping, yet relying on humans to confirm who owns each newly seen device.
   - **Limits of the Downgrade Cue & `300 ms` Uplink Hold**: Dropping from Fully Verified to Restricted plays a bilingual warning chime and holds mic uplink up to `300 ms` until playback starts/fails/times out. If system audio is muted or disconnected, you still need to check the room banner and member list—the `300 ms` hold is a helpful safety cushion, not a substitute for human attention.
   - **Independent Demo / Review Site Exception**: Production sites always require admin approval for registration and recovery. Only an isolated site explicitly initialized with `chirp init-demo` and launched with `chirp serve --demo` enables auto-approved recovery exclusively for the three pre-signed demo root keys (see [Independent Demo & App Review Site](/en/hosting/app-review)). Never run production with `--demo`.

## Trust Anchors & Three Local Anti-Rollback Stores

Clients persist three monotonic histories inside non-syncing OS secure storage (Apple Keychain, Windows `RoomSecurityV1` DPAPI vault, Android `LocalStorage` / Keystore):

| Local Store | Attack Blocked | Honest Limitation |
| --- | --- | --- |
| **Site Pinning** (`sid`, root SHA-384, max online `generation` per `(host, port)`) | Site swap, root tampering, generation rollback | An offline device that never saw generation `G+1` could still accept an unexpired `G` delegation |
| **Authorization History & Read-Only Blacklist** (max `members.revision` & permanent bans/revocations) | Replaying stale status snapshots to resurrect revoked/banned hardware | Server could omit unqueried devices at the same revision; a nonce proves liveness only right now |
| **Trust Store Sync History** (max `account_sync.version` & accepted ciphertext SHA-384) | Rolling back the Trust Store or swapping ciphertext under the same version | A brand-new device with no local history could initially accept an older/empty table |

None of these three histories travel inside `.chirpkey` backups or device pairing. Always investigate mismatch alerts out-of-band instead of wiping local state blindly.

## Compromise Impact Matrix (Single Material Compromised)

### Site, Account & Backup Materials

| Compromised Material | Exact Impact & Limits |
| --- | --- |
| **Device Login Private Key (ML-KEM-1024)** | Impersonates that device’s login and self-deletion challenges; does not expose child signing, peer SAS/pqKK, or `sync_key` |
| **Device Peer Private Key (ML-KEM-1024)** | Impacts future PQ-SAS and room `pqKK` links; still bounded by login, authorization, and roster checks |
| **Device Signing Private Key (ML-DSA-87)** | Can sign child device certs or self-revocations; revoking this device **does not** cascade to already-registered children |
| **32B Trust Store Sync Key (`sync_key`)** | Exposes Trust Store (`root_hash`, states, account notes); writes remain gated by login and CAS version checks |
| **Decrypted `.chirpkey` Plaintext** | Exposes both 32B account root seed and 32B `sync_key`; **recovery alone does not rotate either secret** (though normal recovery still requires admin approval) |
| **Encrypted `.chirpkey` / `.chirproot`** | Enables offline Argon2id brute-force; if lost together with its password file, treat as plaintext compromise |
| **Site Online Private Key (`online.key`)** | Compromises tunnel identity and status signing for that generation; **forged permanent denials may stick locally on clients** |
| **Offline Site Root (`server-root.chirproot` + passphrase)** | Can mint arbitrary new delegations; rotating online keys cannot restore root trust—rebuild the site |
| **`livekit.keys`** | Can forge internal LiveKit tokens; **cannot log into Chirp or decrypt any voice or chat** |

### Room Session Materials

| Compromised Material | Exact Impact |
| --- | --- |
| **Single voice leaf key** | One round, one sender, one single frame index |
| **Voice subtree / tree root** | Unspent frames under that subtree or sender direction in that round |
| **Single message key / chat chain key** | That message (plus any embedded file key) or remaining messages by that sender in that round |
| **Pairwise chat MAC / audio / trust box key** | Affects authenticity/status of that direction only; **cannot decrypt chat or voice** |
| **Round OpenMLS private state** | Derives that round’s voice trees and chat roots, but lacks pairwise `pair(s, r)` secrets |
| **In-visit `pqKK` secret** | Affects `consent`/`ready`/box auth across rounds reusing that link; chat MAC & audio boxes still require each round’s group export |
| **Single file key** | Decrypts that file and thumbnail given its ciphertext; later rotations or revocations cannot retract an already-delivered key |

## Revocation Windows & Incident Response

- **Enforcement Windows**: Status refreshes every **20s** (60s TTL); media permits renew every **1s** (≤ 3s TTL); seamless rekeying runs every **60s** (120s hard cutoff); cross-round voice grace is **≤ 1s** on same-roster/add and **0 ms** on leave/revoke. **Note**: Routine 60s rekeying still includes any compromised device until it is revoked and removed from the roster.

| Incident | Immediate Action Order |
| --- | --- |
| **SAS mismatch or unexpected security-level drop** | Mute or leave the room, inspect the member list and unverified badges, verify out-of-band, and re-run in-room PQ-SAS |
| **Lost or mis-approved device** | Permanently self-revoke from another trusted device or ask an admin to ban it; audit any child devices it signed (revoked/banned devices appear in everyone’s read-only Blacklist) |
| **`.chirpkey` and 20-char recovery password both exposed** | Alert the admin to halt suspicious recoveries and audit registered devices; since recovery preserves root & sync keys, ban or delete the old account and register fresh |
| **Site root, online key, or DB history anomaly** | Isolate Nginx, stop `app`, and verify the [three site histories](/en/hosting/maintenance#three-histories) before deciding whether the site can safely continue |

---

**Source references**: [`internal/store/devices.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) · [`Client/apple/Shared/AuthorizationAuthority.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AuthorizationAuthority.swift) · [`Client/apple/Shared/RoomSecurity.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RoomSecurity.swift) · [`PRIVACY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md)
