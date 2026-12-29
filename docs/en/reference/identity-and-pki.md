---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6 Site PKI offline root & online generations, COSE_Sign1 device certificate chains (≤8), two QR URI formats, bounded CBOR-seq authorization directory, Trust Store v1 (48B root_hash & account notes), in-room PQ-SAS, local Remove Trust, read-only Blacklist, and self-service account deletion.
---

# Site PKI, Device Trust & Sync

Chirp V6 anchors every site and member identity in an explicit post-quantum [public key infrastructure (PKI)](https://en.wikipedia.org/wiki/Public_key_infrastructure): each server has an offline root and rotatable 1-year online generations, while every member account owns an ML-DSA-87 account root and a [COSE_Sign1 (RFC 9052)](https://datatracker.ietf.org/doc/html/rfc9052) device certificate chain up to 8 levels deep. Under `chirp-room-security-v1`, legitimate devices establish initial trust on first successful room build ([TOFU](https://en.wikipedia.org/wiki/Trust_on_first_use)) and can upgrade to human-verified status anytime inside the room via 4-packet PQ-SAS.

## Two Post-Quantum PKI Hierarchies

<DeviceTrustTreeDiagram />

### 1. Site PKI (Offline Root → 1-Year Online Generations)

- **Offline Site Root (ML-DSA-87)**: Generated only during `chirp init` (or `chirp init-demo`). Its 32-byte seed is immediately sealed into offline `server-root.chirproot` using Argon2id + AES-256-GCM; the running server never holds the root private key.
- **Online Keys & Delegations (`generation = 1, 2, ...`)**: Initialization and `chirp rotate-online-key` issue a **1-calendar-year** `delegation.cose` (COSE_Sign1, protected header `{1: -50}`), matching `online.der` / `online.key`, and an online-signed `manifest.cose` binding `SHA-384(delegation.cose)`.
- **Monotonic Generation Anti-Rollback**: Clients persist `sid`, root SHA-384 fingerprint, and highest seen `generation` per normalized `(host, port)`. Routine online key rotation preserves `chirp://connect` verbatim; swapping a root, changing `sid`, or rolling back a generation is blocked immediately.

### 2. Account Root & Three-Role Device Certificate Chain (≤ 8 Levels)

Each account holds a random 32B `account_id`, an ML-DSA-87 **account root** (used only locally during registration/recovery and saved in `.chirpkey`, never kept in daily OS keychains), and a 32B **Trust Store sync key (`sync_key`)**.

Each device receives a COSE_Sign1 certificate signed by the account root (first/recovered device) or by an already registered parent device (pairing), up to **8 certificates deep**. A device’s fingerprint is the **SHA-384 of its exact leaf COSE certificate (96 hex chars)**. Every certificate binds three strictly segregated public keys (globally deduplicated across active and retired accounts):

| Device Key Pair | Algorithm | Exclusive Purpose |
| --- | --- | --- |
| **Signing Key (`Sign`)** | ML-DSA-87 | Issue child device certificates for your own hardware; sign permanent self-revocation statements (`revoke`) |
| **Login Key (`Login`)** | ML-KEM-1024 | Decapsulate server activation, login, and self-deletion challenges into TLS-bound HMAC-SHA384 replies |
| **Peer Key (`Peer`)** | ML-KEM-1024 | In-room friend PQ-SAS, own-device pairing PQ-SAS, and room pairwise `pqKK` handshakes |

## Two QR Code & URI Formats

`chirp-room-security-v1` **removed out-of-room friend verification QR codes (`chirp://verify`), friend search, and the standalone member directory**—friend verification now happens exclusively inside rooms. Only **two** QR URI formats remain (unpadded Base64URL for binary fields; 4,096 UTF-8 byte cap):

| URI Prefix | Purpose & Query Fields | Human Verification Required |
| --- | --- | --- |
| `chirp://connect` | Connect to a site: `v=6, origin, sid, root` (site root SHA-384) | Verify HTTPS origin and case-sensitive `root=` fingerprint out-of-band with the admin |
| `chirp://pair` | Pair your own new device: `sid, origin, session, hash` (relay ID & candidate SHA-384) | **Scan only hardware you physically control** and compare the 3×4-digit code before issuing a child cert |

::: tip Keep Three Displayed Values Distinct
- **Site Root Fingerprint**: Base64URL string checked against `root=` when connecting.
- **Full Device Cert Fingerprint**: 96 lowercase hex chars used in admin approval and device details (in-room 12-char tags are shortened prefixes).
- **Session PQ-SAS Code**: Three groups of 4 decimal digits (`0000`–`8191`, leading zeros significant) derived live per exchange.
:::

## In-Room 4-Packet PQ-SAS & Own-Device Pairing

<VerificationFlowDiagram />

### 1. In-Room-Only Friend PQ-SAS (`room_context`)

- Friend verification can only be started between two **formal admitted members in the same room** (via a member card or “Security Status”). When accepting via `/sas/join` (`512 B` body cap), the peer binds a 6-field `room_context` (`room, session, from_entry, to_entry, from_hash, to_hash`) verified by both server and endpoints.
- The 4-packet commit-then-reveal protocol runs three ML-KEM-1024 encapsulations so neither side can grind the short code, deriving 39 bits mapped to **three 4-digit groups (`0000`–`8191`)**.
- Each exchange expires after **10 minutes** and cancels automatically if either device leaves the room. A digit mismatch fails only that SAS attempt—**existing trust and the active call remain intact**.

### 2. Own-Device Pairing & 5-Minute Pickup

- The **new device** mints a device ID and three key pairs, opens `/sas/open`, and shows `chirp://pair` (binding `pair-candidate` SHA-384) for **5 minutes**.
- Your **signed-in old device** scans the code, compares the 3×4-digit code, unlocks via OS biometrics/passcode, signs a child certificate (depth ≤ 8), wraps the **32-byte `sync_key`** (never the account root seed), and submits `/pair`.
- The **new device** collects its bundle via `/pair/pickup` using a single-use claim digest and signs in. If interrupted, use “Check pairing and sign in” before starting over.

## Bounded CBOR-seq Directory & 60s Status Snapshots

To eliminate the ~97-account cap of single-response target lists, `POST /status/targets` now streams a **bounded finite CBOR-seq directory**:

- **Finite chunked stream**: Within a `12s` server timeout, Go emits `kind="account"` items (each holding the full 2,592B root key and `1–32` devices) followed by a single `kind="end"` item (matching `snapshot`, `accounts`, and `devices` totals) and clean EOF.
- **Hard caps & anti-truncation**: ≤ `4096 B` per item, ≤ `8 MiB` total, ≤ `2048` accounts, ≤ `8192` devices, ≤ `2304` parts (`413 DIRECTORY_LIMIT` if exceeded). Clients enforce sequential indices, matching snapshot IDs, exact counts, and clean EOF (`DIRECTORY_INVALID` on truncation).
- **60-Second Challenged Snapshots (`POST /status`)**: Clients poll every **20 seconds** with a fresh **32-byte nonce** for online-signed `device-status` COSE_Sign1 snapshots valid for 60s (refused in the final 60s of an online cert’s life).

## Trust Store v1, TOFU Pinning & Account Notes

The encrypted friend table has evolved into **Trust Store v1**, still AES-256-GCM encrypted under `sync_key` and synced with CAS concurrency via `/sync/get` and `/sync/put`:

- **~15.7× Capacity Increase**: Instead of duplicating raw 2,592B ML-DSA-87 root keys, Trust Store v1 stores each account’s **48-byte `root_hash`** (`SHA-384(root_pk)`) and raises the plaintext cap to **`262,080 B`**—expanding single-device capacity from ~96 to ~**1,506 accounts** (`TRUST_STORE_FULL` triggers a “Manage Unverified Devices” cleanup view).
- **TOFU on First Build**: Each peer device records `cert_hash`, `state` (`1 = seen`, `2 = verified`), and `platform` at last SAS. First-encounter identities are **never** pinned during browsing or waiting—only batched into local storage after local OpenMLS `BUILD` succeeds and before publishing Welcome / submitting `ready`.
- **Account-Level Shared Private Notes**: Private notes are now stored per account (`1–80` Unicode code points) and shared across all verified devices belonging to that account.
- **Equivocation & Rollback Defense**: Clients persist the highest accepted `account_sync.version` and its ciphertext SHA-384, rejecting both version rollbacks and same-version ciphertext swaps (`CLIENT_AUTHORIZATION_STALE`).

## Local “Remove Trust” vs. Read-Only “Blacklist”

| Feature | Scope & Sync Behavior | Effect on Live Calls & Future Joins |
| --- | --- | --- |
| **Remove Trust** | **Local device only** (no `/sync/put`, never sent to server) | Clears the local verification bit and hides the private note; in a live room, the next encrypted report lowers room status to Restricted **without dropping the call**, and you can re-verify anytime |
| **Device Blacklist** | **Read-only view** populated solely from server-signed permanent records | Lists server-confirmed banned accounts and revoked devices; remembered permanently on device so revoked/banned hardware cannot enter new rounds |

## Permanent Revocation, Admin Bans & Self-Service Account Deletion

- **Self-Revoking Another Device (`/revoke`)**: Another valid device on your account signs a `revoke` COSE statement (cannot revoke the currently active device). **Revoking a parent device never cascades to child devices it already issued**—check and revoke children individually if a parent is lost.
- **Admin Bans**: `/admin/ban-device` permanently disables one device; `/admin/ban-account` permanently bans the entire account (blocking `.chirpkey` recovery). Both are irreversible and cannot remove the site’s last usable admin device.
- **Self-Service Account Deletion (`POST /account/delete/challenge` + `POST /account/delete`)**: Available across **all four official platforms (macOS, iOS/iPadOS, Windows, and Android)** under *Account & Settings → Delete Account*. The signed-in device completes a fresh 60s TLS-bound ML-KEM-1024 challenge (`128 B` cap). If you are the last usable admin, Go rejects it with **`409 LAST_ADMIN`**; otherwise the `erase_member` trigger wipes profile, avatar, devices, applications, encrypted sync data, uploaded attachments, and recipient rows while freeing your nickname and retaining only unlinked 48B SHA-384 digests in `retired_identifiers` to block identifier/key reuse.
  - **Strict CBOR `null` Receipt**: To prevent a dropped connection or legacy gateway response from erasing local credentials before server deletion commits, `200 /account/delete` returns an exact 1-byte **CBOR `null` (`0xf6`)** receipt instead of an empty `{}` map. Whenever the client does not receive that exact `null` receipt (`CLIENT_ACCOUNT_DELETION_UNCERTAIN`), it preserves local identity and disables auto sign-in until the user verifies account state.

---

**Source references**: [`internal/identity/protocol.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go) · [`internal/httpapi/directory.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [`internal/store/devices.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) · [`internal/store/account_deletion.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go) · [`Client/apple/Shared/TrustBook.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/TrustBook.swift) · [`Client/apple/Shared/StatusDirectory.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/StatusDirectory.swift)
