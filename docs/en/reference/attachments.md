---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: "Chirp V6 room attachment transfer specification: dual-path delivery, roster-bound CBOR descriptors & AAD formulas, 256 KiB encrypted records vs. 1 MiB outer chunks, quotas, voice-first throttling, and 15-minute lifecycle."
---

# Room Attachment Specification

Chirp V6 sends room files and images strictly to **the formal member roster present at reservation time** across **two separated paths**: decryption keys, filename, MIME, full ciphertext digest, and optional thumbnail travel inside **encrypted room chat (type `1`)**, while ciphertext payloads move in `1 MiB` chunks over **outer HTTPS with single-use HMAC tickets**. Having only the chat card or only the ciphertext chunks never recovers the original file.

Under `chirp-room-security-v1`, **all admitted formal members—including devices not yet manually verified via PQ-SAS—are included in the reservation roster**. If a room currently shows “Security Level Restricted,” review the member list or run in-room PQ-SAS before sharing sensitive files.

<AttachmentLifecycleDiagram />

## Keyed Descriptors, Thumbnails & Record AAD Formulas

Each file generates a fresh random 32-byte `key` and a 32-char lowercase hex UUID `file_id`. Letting `C(x)` denote deterministic CBOR and `++` array concatenation, for zero-based record index `i`:

```text
roster     = SHA-384(C([[entry_id, account_id, device_id], ...]))  // includes sender, sorted by entry_id ascending
prefix     = [6, sid(32B), session(32B), room_id, sender(64-hex), roster(48B), file_id(32-hex)]
descriptor = C(prefix ++ [name, mime, plaintext_size, ciphertext_sha384(48B), key(32B), thumbnail])
aad(i)     = C(prefix ++ [plaintext_size, i])
nonce(i)   = 0x00000000 || uint64_be(i)
```

- **Optional Encrypted Thumbnail**: Derives an independent 32B subkey via `HKDF-SHA384(salt=UTF8(file_id), ikm=key, info="chirp-v6-attachment-thumbnail", len=32)` and encrypts with AES-256-GCM using a random 12B nonce and AAD replacing `i` with `"thumbnail"` (`nonce || ct || tag` ≤ `6 KiB`, riding in the ≤ `16 KiB` type-`1` chat packet; `null` if omitted).
- **Survives Seamless Rotation**: Record AAD binds site, session, room, sender entry, original roster digest, `file_id`, plaintext size, and index—**not round ID**. In-flight large transfers survive 60s rotations without re-encrypting, while latecomers never receive the original key or download permission.
- **Unpadded Lengths & EXIF**: Lengths are unpadded (`records = ceil(L / 262160)`, `plaintext = L - 16 × records`), and original photos keep any embedded EXIF metadata unless stripped before sending.

## Dual Chunking: 256 KiB Records vs. 1 MiB Outer Chunks

| Layer | Unit Size | Integrity & Verification |
| --- | --- | --- |
| **Encrypted Records** | Up to **`256 KiB` (262,144 B) plaintext** (0B empty file still yields one 16B tag record) | AES-256-GCM + 16B tag (max 262,160 B ciphertext per record) |
| **Outer HTTPS Chunks** | Concatenated records split into **`1 MiB` (1,048,576 B) chunks** | Per-chunk SHA-384 plus full-ciphertext SHA-384 |
| **Client Range Reads** | Apple requests **`128 KiB`** normally, dropping to **`64 KiB`** when voice is stressed | Verifies HTTP `206` range; checks chunk SHA-384 once complete, then every record GCM tag |
| **Server Mid-Stream Recheck** | Go re-checks admission, recipient eligibility, and online state every **`64 KiB`** | Aborts promptly if a device leaves, deletes its account, or is revoked |

### Example Size Conversions

| Plaintext Size | 256 KiB Records | GCM Tags | Total Ciphertext | 1 MiB Outer Chunks |
| --- | ---: | ---: | ---: | ---: |
| `0 B` (empty) | `1` | `16 B` | `16 B` | `1` chunk (16 B) |
| `1 MiB` (1,048,576 B) | `4` | `64 B` | `1,048,640 B` | **`2` chunks** (1 MiB + 64 B) |
| `100 MiB` (cap) | `400` | `6,400 B` | `104,864,000 B` | **`101` chunks** |

## Quotas & Voice-First Bandwidth Controls

| Dimension | Locked V6 Limit |
| --- | --- |
| **Single File** | `0–100 MiB`; filename `1–255` UTF-8 bytes (no `.`, `..`, slashes, or newlines); MIME ≤ `100` UTF-8 bytes |
| **Image Preview** | JPEG / PNG / HEIC / HEIF / WebP / GIF, ≤ `20 MiB` and ≤ `60 MP` (larger images up to 100 MiB transfer as regular files; animated previews decode frame 0 only) |
| **Client Local Cache** | Per-visit cap of **`512 MiB` / `1,000` items** by ciphertext size; exceeding cap drops the file key without breaking chat sequence or voice |
| **Client Concurrency** | Max `1` active upload (`16` queued); max `2` concurrent downloads (`1` auto-download slot) |
| **Send UX** | **Unified across all four platforms (macOS, iOS/iPadOS, Windows, Android)**: selecting a photo or file in the system picker immediately starts encrypted upload without an extra recipient-review sheet; if the formal roster changes mid-pick, the send stops and asks you to pick again |
| **Server Quotas** | Active ciphertext ≤ **`512 MiB`/room**, ≤ **`4 GiB`/site**; metadata ≤ `256`/room, ≤ `4,096`/site; max `16` concurrent chunk transfers and `4,096` in-memory tickets |
| **Voice-First Throttling (Apple)** | Normally `8 MiB/s` up & down; throttles to **`512 KiB/s`** when any unmuted subscribed track shows poor quality or jitter `≥ 40 ms`; pauses automatically on `lost` quality or non-`active` calls |

## Single-Use Tickets, 15-Minute TTL & Cleanup

- **Single-Use HMAC Tickets**: Every `PUT` or `GET` to `/v6/transfers/{transfer_id}/chunks/{index}` requires a fresh ticket from `/files/ticket`; retries check `/files/state` and request a new ticket.
- **Fixed 15-Minute TTL**: Starts at initial `/files/reserve` and never extends on pause, resume, or completion.
- **Lifecycle**: `reserved` → `uploading` / `paused` (~30s idle) → `completed` (irrevocable once uploaded, even if sender leaves) → `delivered` (zero `pending` recipients) or `cancelled` / `expired`. Offline recipients past the ~6s stream grace are marked `skipped`.
- **Independent Cleanup**: Go removes tickets and chunks once terminal with zero in-flight I/O (retaining terminal metadata ~5m), cleans up uploads/recipient rows on self-service account deletion, and terminates in-flight transfers on restart. Apple stores cache in backup-excluded `ChirpRoomAttachments` and wipes keys/cache on room exit—always export files you want to keep before leaving.

---

**Source references**: [`internal/store/attachments.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/attachments.go) · [`internal/httpapi/attachments.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/attachments.go) · [`internal/httpapi/transfers.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/transfers.go) · [`Client/apple/Shared/AttachmentCrypto.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentCrypto.swift) · [`Client/apple/Shared/AttachmentBandwidth.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentBandwidth.swift)
