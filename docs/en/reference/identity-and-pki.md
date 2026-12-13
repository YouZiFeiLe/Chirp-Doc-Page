---
description: Chirp V6 Site PKI offline root and online generations, COSE_Sign1 account device chains (<=8), three QR URIs, 4-packet commitment PQ-SAS, device pairing, 60s challenged status snapshots, and encrypted friend sync.
---

# Site PKI, Devices & Friend Sync

Chirp V6 replaces V5 Passkeys / WebAuthn with **explicit post-quantum cryptographic trust chains**: sites anchor on an offline ML-DSA-87 root issuing annual online delegations, accounts anchor on an ML-DSA-87 account root issuing device chains up to depth 8, and every room E2EE round pins concrete device certificate fingerprints.

## Two Post-Quantum PKI Hierarchies

<DeviceTrustTreeDiagram />

### 1. Site PKI (Offline Root → Annual Online Generations)

- **Offline Site Root (ML-DSA-87)**: Generated once during `chirp init`; its 32B seed is immediately sealed into `server-root.chirproot` (Format v2) and never held by `chirp serve`.
- **Online Generation (`1, 2, ...`)**: Each `init` or `rotate-online-key` issues a **1-calendar-year** `delegation.cose` (COSE_Sign1, `{1: -50}`), `online.der`, `online.key`, and online-signed `manifest.cose` pinning `SHA-384(delegation.cose)`.
- **Generation Anti-Rollback**: Clients pin `(sid, root_fingerprint, max_generation)` per normalized `(host, port)`. Rotating the online certificate keeps `chirp://connect` verbatim identical, while root swaps or generation rollbacks fail closed.

### 2. Account Root & 3-Role Device Chains (Depth ≤ 8)

Each account holds a 32B `account_id`, an ML-DSA-87 **Account Root** (used only locally during registration/recovery and stored in `.chirpkey` — never in daily device keychains), and a 32B **Friend Sync Key**.

Each device receives a COSE_Sign1 device certificate signed by the account root or an existing valid parent device (ordered root→leaf, max depth `8`), fingerprinted by the **SHA-384 of the complete leaf COSE bytes (96 lowercase hex chars)**. Every certificate binds three strictly segregated public keys (deduplicated globally by the server):

| Device Keypair | Algorithm | Exclusive Purpose |
| --- | --- | --- |
| **Signing Key (Sign)** | ML-DSA-87 | Sign child device certs during pairing; sign permanent self-revocations (`revoke`) |
| **Login Key (Login)** | ML-KEM-1024 | Decapsulate activation & login challenges bound to the 48B TLS channel exporter |
| **Peer Key (Peer)** | ML-KEM-1024 | 4-packet commitment PQ-SAS verification/pairing and in-room pairwise `pqKK` |

## Three QR / URI Schemes

All three URIs encode binary parameters in unpadded Base64URL query strings (max `4096` UTF-8 bytes on Apple):

| URI Scheme | Query Fields | Human Verification Required |
| --- | --- | --- |
| `chirp://connect` | `v=6, origin, sid, root` (SHA-384 of site root PK) | Verify origin and case-sensitive `root=` out-of-band |
| `chirp://verify` | `sid, origin, account, device, fingerprint` | Confirm friend identity and **still compare all 3×4 PQ-SAS digits** after scanning |
| `chirp://pair` | `sid, origin, session, hash` (candidate SHA-384) | **Scan only your own new hardware**, compare 3×4 digits before signing a child cert |

## 4-Packet Commitment PQ-SAS & Own-Device Pairing

<VerificationFlowDiagram />

- **Friend Verification (10-minute window)**: Relays 4 commitment packets (`/sas/open` → `/sas/join` → `/sas/send` / `/sas/next`) so neither peer can bias the output after seeing the other's entropy, deriving 39 bits formatted as **three 4-digit groups (`0000`–`8191`, preserving leading zeros)** plus role confirmation MACs. Both sides then save a single-line private note (≤ 64 UTF-8 bytes) to their encrypted friend table.
- **Own-Device Pairing (5-minute window)**: The new device generates a fresh device ID + 3 keypairs and shows `chirp://pair`. A signed-in sibling device verifies the 3×4 digits, unlocks locally, signs a child certificate (chain ≤ 8), wraps the **32B Friend Sync Key** (never the account root seed), and registers via `/pair`; the new device retrieves its bundle via `/pair/pickup`.

## 60-Second Challenged `/status` Snapshots & Permanent Revocation

Clients poll `/status` every **20 seconds** with a fresh **32-byte challenge**. The server returns an online-signed COSE_Sign1 `device-status` snapshot valid for **60 seconds** (refused inside the final 60 seconds of the online certificate) containing `generation`, `challenge`, `members.revision`, `cert_chain`, `banned`, `revoked`, and optional self-revocation proof `[revoke.cose, issuer_chain]`.

- **Self-revocation** requires a signed `revoke` statement from another active device on the same account; **revoking a parent device does not cascade to previously registered child devices**.
- **Admin bans** (`/admin/ban-device`, `/admin/ban-account`) are permanent and guarded against removing the last usable admin device.
- Clients permanently record observed bans and revocations in local history so replayed snapshots cannot restore trust.

## Encrypted Friend Table Sync (`/sync/get` & `/sync/put`)

- Verified friend records (account ID, device ID, leaf cert SHA-384, private note) are encrypted locally with the 32B `sync_key` (AES-256-GCM) and synced across devices of the same account via CAS versioning (`account_sync.version`).
- Clients reject version rollbacks and **same-version different-ciphertext** conflicts (raising `CLIENT_AUTHORIZATION_STALE`).
- Newly paired or recovered devices immediately decrypt their own friend list to recognize friends, while **friends must still verify the new device once via PQ-SAS**.

---

**Source references**: [`internal/identity/protocol.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go) · [`internal/store/devices.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) · [`Client/apple/MLS/native/src/identity.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/identity.rs) · [`Client/apple/Shared/SocialIdentity.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/SocialIdentity.swift) · [`Client/apple/Shared/AuthorizationAuthority.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AuthorizationAuthority.swift)
