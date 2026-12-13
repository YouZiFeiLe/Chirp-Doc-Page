---
description: "Chirp V6 Format v2 specification for personal .chirpkey account backups and server-root.chirproot offline site roots: deterministic CBOR, Argon2id + AES-256-GCM parameters, pairing vs recovery, and troubleshooting."
---

# `.chirpkey` & `.chirproot` (Format v2)

Chirp V6 unifies personal account recovery files (`.chirpkey`) and offline site root backups (`server-root.chirproot`) under **Format v2 deterministic CBOR** shared identically between Go and Rust (verified by cross-language test vectors). Legacy V5 backups and early 64-byte development backups are rejected.

<ChirpKeyLayoutDiagram />

## Format v2 Binary Layout & Cryptographic Parameters

The entire file is a single deterministic CBOR array (`version = 2`), where `kind` and `origin` are text strings and all remaining elements other than integer `2` are raw byte strings:

```text
header = [2, kind, sid, origin, salt, nonce]
file   = C([2, kind, sid, origin, salt, nonce, ciphertext_with_tag])
```

| Field / Parameter | Specification |
| --- | --- |
| **`version`** | Integer `2` |
| **`kind`** | `"chirpkey"` (personal account recovery) or `"chirproot"` (offline site root) |
| **`sid`** | 32-byte site instance ID (plaintext header prevents cross-site misuse) |
| **`origin`** | Verbatim HTTPS origin string used at issuance (plaintext; carries no site root fingerprint) |
| **`salt`** | Fresh 16-byte random salt per file |
| **`nonce`** | Fresh 12-byte random AES-GCM nonce per file |
| **Password** | **`16–1024` UTF-8 bytes** (spaces included; no Unicode normalization) |
| **KDF** | **Argon2id**: `65536 KiB` (64 MiB), `3` iterations, parallelism `4` → 32-byte key |
| **AEAD** | **AES-256-GCM** with `C(header)` as AAD and 16-byte authentication tag |
| **Max Read Size** | Apple clients accept non-empty regular `.chirpkey` files up to **`4096` bytes** |

### Payload Comparison

| Aspect | `.chirpkey` (`kind = "chirpkey"`) | `server-root.chirproot` (`kind = "chirproot"`) |
| --- | --- | --- |
| **Custodian** | Account owner | Site operator (offline media) |
| **Plaintext (96B / 32B)** | `account_root_seed (32B) \|\| sync_key (32B) \|\| account_id (32B)` (**`112 B`** sealed) | `server_root_seed (32B)` (**`48 B`** sealed) |
| **Default Filename** | `<nickname>_<platform>_YYYY-MM-DD.chirpkey` (rename freely) | `server-root.chirproot` |
| **Capability** | Locally sign a new device cert for `/recover` + decrypt friend table | Run `chirp rotate-online-key` offline to sign generation `G+1` |
| **Still Requires** | Active unbanned account on original site + **admin approval** | Continuous-history `chirp.db`, `data/keys/`, and `livekit.keys` |
| **Never Contains** | Device private keys, room keys, chat/voice history, anti-rollback floors | Key generation, SQLite DB, LiveKit keys, admin approval rights |

## Own-Device Pairing vs `.chirpkey` Recovery

| Aspect | Own-Device Pairing (`chirp://pair`) | `.chirpkey` Recovery (`/recover`) |
| --- | --- | --- |
| **Old device online?** | Yes (scans new device QR + compares 3×4 digits) | No (used when all active devices are lost) |
| **Admin approval needed?** | **No** (old device signs child cert, chain ≤ 8) | **Yes** (admin verifies 64-hex request ID + 96-hex fingerprint) |
| **Transfers account root?** | **No** (delivers child cert + 32B friend sync key only) | Unseals root seed locally to sign new device cert; never uploaded |
| **Friends re-verify?** | Yes — friends must PQ-SAS verify the new device | Yes — plus new device starts without local anti-rollback history |

::: warning Mandatory Read-Back During Registration
Daily device keychains **never store the account root seed**, so `.chirpkey` cannot be re-exported after registration. Clients enforce saving the file, re-selecting it via the OS picker, and verifying byte-for-byte decryption before submitting registration. Starting a new registration generates a brand-new account — never overwrite the backup belonging to an approved account.
:::

## Troubleshooting

| Symptom | Cause & Resolution |
| --- | --- |
| **Cannot read file** | Confirm file is fully downloaded locally and is a regular file `≤ 4096 B` |
| **File does not match this request** | Registration read-back requires the exact newly exported file |
| **Cannot verify recovery file** | Verify target site (`sid` differs on rebuilt servers), file integrity, and exact password bytes; renaming legacy V5 files does not convert them |
| **Approved registration cannot recover** | First activation must finish on the original applicant device before `/recover` is allowed |
| **File and password exposed together** | Ask admin to block suspicious recovery requests; since recovery does **not** rotate account root or sync key, ban the old account and register fresh if compromise is confirmed |

---

**Source references**: [`internal/identity/recovery.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/recovery.go) · [`Client/apple/MLS/native/src/recovery.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/recovery.rs) · [`Client/apple/Shared/RecoveryFile.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RecoveryFile.swift) · [`scripts/identity-vectors/interop_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go)
