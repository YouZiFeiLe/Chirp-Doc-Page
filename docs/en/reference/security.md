---
description: "Chirp V6 security boundaries and compromise impact: visibility across network, proxy, Go, LiveKit, admins, and members; what \"E2EE Ready\" proves; three anti-rollback stores; compromise matrix; and incident response."
---

# Security Boundaries & Compromise Impact

Chirp V6 encrypts **voice payloads, chat text, file contents, thumbnails, and pairwise audio status boxes** end-to-end between verified member devices. Equally important is clarity on what E2EE does **not** hide: **the server sees who signs in, who joins which room, timing, and approximate ciphertext lengths**; voice frames keep the Opus TOC byte readable; and legitimate recipients can save files, screenshot, or record audio.

## Visibility Matrix Across Roles

| Role | Visible During Normal Operation | Not Visible |
| --- | --- | --- |
| **Transit Network / ISP** | Outer TLS endpoints, packet sizes, timing, UDP `7882` pacing | Inner HTTP/2 paths, accounts, rooms, or any E2EE room content |
| **Outer Reverse Proxy (Nginx)** | Public home page, discovery manifest, `/v6/tunnel` upgrades, attachment chunk URLs, single-use Bearer tickets, `Range`, ciphertext sizes | Inner PQ TLS 1.3 requests (`/login`, `/admin`, `/room/signal`) and all E2EE content |
| **Go Server** | Accounts, device chains, nicknames/avatars, approvals, auth queries, SAS relay endpoints, admitted/waiting membership, room password (stored as salted Argon2id), chat kind/seq/size, file recipients & ciphertext SHA-384, and in-memory waiting-room trust reports (cleared on completion) | Voice, chat text, filenames/MIME/thumbnails, file plaintext & keys, friend tables & private notes, PQ-SAS digits |
| **LiveKit SFU** | Room IDs, random media aliases, internal signaling, IPs, tracks, Opus `TOC`, frame indices, random nonces, lengths & timing | Voice plaintext and account identity mapping (alias→entry lives only in Go) |
| **In-App Administrator** | Space Management approvals, rooms, members/devices, and maintenance controls (host root also sees disk/network/processes) | **Zero access** to E2EE room keys; admins must still mutually verify devices to join calls |
| **Other Signed-In Members** | Lobby room names, descriptions, password flags, admitted members & waiting counts (not waiting identities); auth directory of active devices | Content of any room they are not admitted to, plus other users' private notes |

::: tip Unpadded Lengths & Non-Anonymity
Chat and attachment records are not padded; knowing total attachment ciphertext length `L` reveals record count `ceil(L / 262160)` and exact plaintext size `L - 16 × records`. **Confidentiality is not metadata anonymity.**
:::

## What "E2EE Ready" Actually Proves

Clients display **E2EE Ready** when the local call state is `active`, a local media permit is valid, and WebRTC media is connected:
1. **Candidate keys ≠ active traffic**: Selected newcomers may derive candidate group material before switching, but compliant clients never send or deliver traffic until receiving and verifying `switch` on `/room/events`.
2. **Per-peer verification**: Each device checks inbound `consent`/`ready` MACs and relies on Go to collect matching `accept` votes before issuing `switch`.
3. **Malicious server limits**: A rogue server can hide revocations, delay events, or partition members into split rooms, yet **cannot** add a verified friend to your local table or forge a device certificate under an existing account root. High-assurance calls should confirm complete attendance out-of-band.

## Three Independent Local Anti-Rollback Stores

Clients persist three monotonic histories in local non-synced secure storage (Apple Keychain `cn.youzifeile.chirp.identity.v6`, Windows DPAPI vault, Android `IdentityVault`):

| Local Record | Attack Caught | Inherent Limit |
| --- | --- | --- |
| **Site Pin** (normalized host+port → `sid`, root fingerprint, max `generation`) | Site swap, root tampering, online generation downgrade | Offline devices that never saw a new generation may still accept an unexpired older delegation |
| **Auth History** (site + target account → max `members.revision` & known permanent bans/revocations) | Replaying stale snapshots or "unbanning" a known revoked device/account | Same revision may omit unqueried devices |
| **Friend Sync History** (site + own account → max `account_sync.version` & accepted ciphertext SHA-384) | Friend table rollback or same-version ciphertext substitution | A fresh recovered device without local history may accept an older or empty table |

None of these three histories travel inside `.chirpkey` or pairing. Never wipe local identities to bypass a conflict warning without out-of-band verification.

## Material Compromise Impact Matrix

Assuming **only the listed item** is exposed (a fully compromised host OS exposes live memory and on-screen plaintext simultaneously):

| Compromised Artifact | Impact & Containment |
| --- | --- |
| **Device Login Private Key (ML-KEM-1024)** | Impersonates that device's login/account session; does not expose signing, peer, or friend sync keys |
| **Device Peer Private Key (ML-KEM-1024)** | Affects future PQ-SAS and `pqKK` handshakes; still gated by login, auth, and room roster |
| **Device Signing Private Key (ML-DSA-87)** | Can sign child device certs or self-revocations; revoking it **does not** auto-revoke already registered child devices |
| **32B Friend Sync Key** | Exposes friend table & private notes; writes still require login + monotonic version |
| **Decrypted `.chirpkey` Plaintext** | Exposes both 32B account root seed and 32B sync key — **recovering does not rotate them** (though normal recovery still requires admin approval) |
| **Encrypted `.chirpkey` / `.chirproot`** | Enables offline Argon2id password guessing; if password also leaks, treat as plaintext compromise |
| **Site Online Private Key (`online.key`)** | Compromises site tunnel identity and device-status signing during that delegation; **forged permanent bans may stick in client caches** |
| **Offline Site Root (`.chirproot` + password)** | Compromises future site delegations; rotating online keys alone cannot restore root trust — deploy a fresh site |
| **`livekit.keys`** | Grants LiveKit token/routing control; **cannot log into Chirp accounts or decrypt any voice or chat** |
| **Voice leaf / subtree / chat `msgKey` / `chain_i` / file key** | Scoped strictly to that frame, range, message, remaining current round (≤ 60–120s), or single file; already-delivered file keys cannot be recalled |

## Revocation Windows & Incident Response

Authorization refreshes every **20s** (`60s` snapshot TTL); media permits renew every **1s** (max `3s` TTL); routine rotation runs at **60s** (`120s` hard cutoff); leave/revoke cuts off voice with **0ms** grace. Because routine rotation still delivers new rounds to any device remaining in the roster, **revoke compromised devices first and verify roster removal**.

| Incident | Immediate Playbook |
| --- | --- |
| **SAS digits, fingerprint, or roster mismatch** | Cancel immediately, stop speaking/sending, leave the room, and verify out-of-band |
| **Lost or mis-approved device** | Permanently revoke from another trusted device or ask admin to permanently ban; audit child devices and notify friends to untrust |
| **`.chirpkey` + password suspected exposed** | Ask admin to block suspicious recovery requests; because recovery preserves root & sync keys, ban the old account and re-register fresh if confirmed |
| **Site root, `online.key`, or DB history suspect** | Isolate Nginx ingress, stop `app`, pause deploys, and run the [Three-History Audit](/en/hosting/maintenance#three-histories) before deciding whether to reuse or rebuild |

---

**Source references**: [`internal/store/devices.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) · [`Client/apple/Shared/AuthorizationAuthority.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AuthorizationAuthority.swift) · [`Client/apple/Shared/DeviceIdentityStore.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/DeviceIdentityStore.swift) · [`.github/SECURITY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md)
