---
description: "Chirp V6 room attachment specification: dual-path delivery, roster-bound CBOR descriptor and AAD formulas, 256 KiB AES-256-GCM records vs 1 MiB outer HTTPS chunks, quotas, voice-first pacing, and 15-minute TTL."
---

# Attachment Transport Spec

Chirp V6 delivers room files and photos strictly to the **admitted device roster pinned at send time** across two separated paths: the file key, filename, MIME, full ciphertext digest, and optional encrypted thumbnail travel inside **type `1` E2EE room chat**, while raw ciphertext transfers in `1 MiB` blocks over **ticketed outer HTTPS**. Neither path alone can reconstruct the file.

<AttachmentLifecycleDiagram />

## Descriptor, Thumbnail & Record AAD Formulas

Each file generates a fresh 32-byte random `key` and 32-hex lowercase UUID `file_id`. With deterministic CBOR `C(x)`, array concatenation `++`, and 0-based record index `i`:

```text
roster     = SHA-384(C([[entry_id, account_id, device_id], ...]))  // includes sender, ascending entry_id bytes
prefix     = [6, sid(32B), session(32B), room_id, sender(64-hex), roster(48B), file_id(32-hex)]
descriptor = C(prefix ++ [name, mime, plaintext_size, ciphertext_sha384(48B), key(32B), thumbnail])
aad(i)     = C(prefix ++ [plaintext_size, i])
nonce(i)   = 0x00000000 || uint64_be(i)
```

- **Optional Encrypted Thumbnail**: Derives a separate 32B subkey via `HKDF-SHA384(salt=UTF8(file_id), ikm=key, info="chirp-v6-attachment-thumbnail", len=32)`, encrypts with AES-256-GCM + random 12B nonce using `"thumbnail"` instead of `i` in AAD (`nonce || ct || tag ≤ 6 KiB`; entire chat packet ≤ `16 KiB`). `null` when absent.
- **Survives Routine 60s Rotation**: Record AAD omits the round ID so active transfers finish across routine rekeying without re-encryption, while newcomers joining later are excluded from both `roster` and server delivery scope.
- **Unpadded Lengths & File Metadata**: Ciphertext is unpadded (`records = ceil(L / 262160)`, `plaintext = L - 16 × records`), and original EXIF metadata inside photos is preserved unless stripped before sending.

## Two-Layer Framing: 256 KiB Records vs 1 MiB Chunks

| Layer | Unit Size | Integrity Verification |
| --- | --- | --- |
| **E2EE Record** | Up to **`256 KiB` (262,144 B) plaintext** (empty file still yields 1 record of 16B tag) | AES-256-GCM + 16B tag (max 262,160 B ciphertext/record) |
| **Outer HTTPS Chunk** | Concatenated records split at **`1 MiB` (1,048,576 B) ciphertext** | Per-chunk SHA-384 + full-ciphertext SHA-384 |
| **Client Range Fetch** | Apple fetches **`128 KiB`** (`64 KiB` when voice-constrained) per request | Verifies HTTP `206`, range, chunk SHA-384 once full, then every record GCM tag |
| **Server Streaming Check** | Go re-verifies admission, delivery scope & online state every **`64 KiB`** | Cuts off revoked or departed clients mid-transfer |

### Worked Size Examples

| Plaintext Size | 256 KiB Records | GCM Tag Overhead | Total Ciphertext | 1 MiB Network Chunks |
| --- | ---: | ---: | ---: | ---: |
| `0 B` (empty) | `1` | `16 B` | `16 B` | `1` chunk (16 B) |
| `1 MiB` (1,048,576 B) | `4` | `64 B` | `1,048,640 B` | **`2` chunks** (1 MiB + 64 B) |
| `100 MiB` (max) | `400` | `6,400 B` | `104,864,000 B` | **`101` chunks** |

## Quotas & Voice-Priority Bandwidth Pacing

| Limit | V6 Enforcement |
| --- | --- |
| **Single File** | `0–100 MiB`; filename `1–255` UTF-8 bytes (no `.`, `..`, path separators, newlines); MIME `≤ 100` bytes |
| **Image Preview** | JPEG/PNG/HEIC/HEIF/WebP/GIF `≤ 20 MiB` & `≤ 60 MP` (larger images send as binary up to 100 MiB; preview decodes frame 1 only) |
| **Local Room Cache** | `≤ 512 MiB` & `≤ 1000` items per visit (reserved by full ciphertext size); misses drop key cleanly without breaking chat sequence |
| **Client Concurrency** | `1` active upload (`16` queued max); `2` concurrent downloads (`1` auto-download max) |
| **Server Capacity** | Active ciphertext `≤ 512 MiB`/room, `≤ 4 GiB`/site; metadata `≤ 256`/room, `≤ 4096`/site; `16` concurrent chunk transfers & `4096` tickets per Go process |
| **Voice-First Pacing (Apple)** | `8 MiB/s` per direction normally; drops to **`512 KiB/s`** if any unmuted subscribed track shows poor quality or `≥ 40 ms` jitter; pauses when track quality is `lost` or call isn't `active` |

## Single-Use Tickets, Resume, 15-Minute TTL & Cleanup

- Every `PUT`/`GET` on `/v6/transfers/{transfer_id}/chunks/{index}` consumes a **single-use HMAC Bearer ticket** obtained from `/files/ticket`; retries check progress and request a new ticket.
- Server TTL is a **fixed 15 minutes from initial `/files/reserve`** (never extended by pause, resume, or upload completion).
- Server states transition `reserved` → `uploading` / `paused` (`~30s` idle) → `completed` (irrevocable even if sender leaves) → `delivered` / `cancelled` / `expired`. Peers missing `/room/events` beyond the `~6s` disconnect grace are marked `skipped`; `/files/received` is self-reported after local verification and is not proof of human reading.
- Go sweeps ciphertexts once terminal + idle and prunes terminal rows after `~5m` (restarts terminate all active transfers). Clients store encrypted chunks in backup-excluded caches and wipe keys/cache on room leave — save files before leaving.

---

**Source references**: [`internal/store/attachments.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/attachments.go) · [`internal/httpapi/attachments.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/attachments.go) · [`internal/httpapi/transfers.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/transfers.go) · [`Client/apple/Shared/AttachmentCrypto.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentCrypto.swift) · [`Client/apple/Shared/AttachmentBandwidth.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentBandwidth.swift)
