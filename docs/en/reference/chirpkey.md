---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: "Chirp V6 backup Format v2 specification: deterministic CBOR encoding, Argon2id + AES-256-GCM parameters, auto-generated 20-char registration recovery password flow, .chirpkey vs. server-root.chirproot, and troubleshooting."
---

# Recovery & Root Backup Format (v2)

Chirp V6 unifies personal account recovery files (`.chirpkey`) and offline server root backups (`server-root.chirproot`) under **Format v2 deterministic CBOR** (shared byte-for-byte between Go and Rust). Legacy V5 backups and early 64-byte development formats cannot be read by V6.

<ChirpKeyLayoutDiagram />

## Format v2 Layout & Exact Cryptographic Parameters

The file is a single deterministic CBOR array (`version = 2`), where `kind` and `origin` are text strings and all other fields (except integer `2`) are byte strings:

```text
header = [2, kind, sid, origin, salt, nonce]
file   = C([2, kind, sid, origin, salt, nonce, ciphertext_with_tag])
```

| Field / Parameter | Specification |
| --- | --- |
| **`version`** | Fixed integer `2` |
| **`kind`** | `"chirpkey"` (personal account recovery) or `"chirproot"` (offline site root backup) |
| **`sid`** | 32-byte site instance ID (plaintext, prevents cross-site misuse; rebuilt sites have a new `sid`) |
| **`origin`** | Exact HTTPS origin at creation (plaintext; contains no site root fingerprint—pinning still happens independently) |
| **`salt`** | Fresh random 16-byte salt per file |
| **`nonce`** | Fresh random 12-byte AES-GCM nonce per file |
| **Passphrase** | **`16–1024` UTF-8 bytes** (spaces preserved, no visual normalization) |
| **KDF** | **[Argon2id (RFC 9106)](https://datatracker.ietf.org/doc/html/rfc9106)**: `65536 KiB` (64 MiB) memory, `3` iterations, `4` lanes → 32-byte key |
| **AEAD** | **AES-256-GCM** with `C(header)` as AAD and 16-byte authentication tag appended |
| **File Size Cap** | Clients accept non-empty regular `.chirpkey` files up to **`4096` bytes** |

### Auto-Generated 20-Char Recovery Password Flow (All Platforms)

To prevent weak or forgotten recovery passwords, registration across Apple, Android, and Windows now guides users through three unified steps:

1. **Auto-generated high-entropy password**: The client automatically generates a **20-character random recovery password** and seals your `.chirpkey` file with it.
2. **Separate storage**: Export both the `.chirpkey` file and its plaintext recovery password `.txt` separately—store them in two different secure locations (for example, a password manager and offline storage), never side by side in the same folder.
3. **Read-back verification + 5-second countdown**: Re-select the saved `.chirpkey` through the OS file picker for byte-level decryption verification, then wait out a **5-second confirmation countdown** before submitting the registration application.

### Payload Comparison

| Attribute | `.chirpkey` (`kind = "chirpkey"`) | `server-root.chirproot` (`kind = "chirproot"`) |
| --- | --- | --- |
| **Custodian** | Account holder | Server operator (offline storage) |
| **Plaintext (96B / 32B)** | `account_root_seed (32B) \|\| sync_key (32B) \|\| account_id (32B)` (+16B tag = **`112 B`**) | `server_root_seed (32B)` (+16B tag = **`48 B`**) |
| **Default Filename** | `<nickname>_<platform>_YYYY-MM-DD.chirpkey` (safe to rename) | `server-root.chirproot` |
| **Capability** | Signs a new device cert for `/recover` approval & decrypts synced Trust Store | Runs offline `chirp rotate-online-key` to mint the next online generation |
| **Prerequisites** | Active, non-banned, non-deleted account on the original site + **admin approval** (except the 3 demo accounts on `--demo`) | Continuous `chirp.db` (`schema 102`), `data/keys/`, and `livekit.keys` |
| **Never Contains** | Old device private keys, room keys, chat logs, audio, local anti-rollback stores | Online generation, DB state, LiveKit credentials, admin approval rights |

## Own-Device Pairing vs. `.chirpkey` Recovery

| Aspect | Own-Device Pairing (`chirp://pair`) | `.chirpkey` Recovery (`/recover`) |
| --- | --- | --- |
| **Old device online?** | Yes (scans new device’s QR & compares 3×4 digits) | No (use when all existing devices are lost/wiped) |
| **Admin approval required?** | **No** (old device signs child cert, depth ≤ 8) | **Yes** (admin verifies 64-hex request ID & 96-hex fingerprint) |
| **Transfers account root seed?** | **No** (delivers child cert + 32B `sync_key` only) | Temporarily unpacks root seed locally to sign cert; never uploaded |
| **Subsequent room calls** | Syncs Trust Store immediately; friends auto-admit your new device and can run in-room PQ-SAS anytime | Same, without local anti-rollback history from the old hardware |

::: warning Never Overwrite an Approved Backup
Daily device keychains **never store the account root seed**, so `.chirpkey` cannot be re-exported after registration. Restarting registration generates a brand-new account—never overwrite an existing approved account’s backup.
:::

## Troubleshooting

| Symptom | Cause & Resolution |
| --- | --- |
| **Cannot read file** | Ensure the file is fully downloaded from cloud storage and is a regular file ≤ `4096 B` |
| **File does not match this application** | Registration read-back requires selecting the exact file just exported—another backup from the same day will not match |
| **Cannot verify recovery file** | Confirm you connected to the original site (a fresh `schema 102` site has a different `sid`), the file isn’t corrupted, and the pasted password has no extra whitespace/newlines; renaming V5 files cannot convert them |
| **Approved registration cannot recover** | First-time registration requires activation before recovery works; return to the original device and choose **Unlock and Sign In** |
| **Both `.chirpkey` and password exposed** | Ask an admin to halt suspicious recoveries and audit registered devices; since recovery preserves root and sync keys, ban or delete the old account and register fresh |

---

**Source references**: [`internal/identity/recovery.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/recovery.go) · [`Client/apple/MLS/native/src/recovery.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/recovery.rs) · [`Client/apple/Shared/RecoveryFile.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RecoveryFile.swift) · [`scripts/identity-vectors/interop_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go)
