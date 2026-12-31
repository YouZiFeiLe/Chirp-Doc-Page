---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Inside Chirp V6's encrypted attachment pipeline: dual-layer chunking (256 KiB AEAD records in 1 MiB ciphertext chunks), control/data separation, single-use resume tickets and voice-first throttling."
---

<script setup>
import AttachmentChunks from '../../.vitepress/theme/components/AttachmentChunks.vue'
</script>
# How a file reaches each device

Pip already sees your photo thumbnail in chat, yet opening the full-resolution original takes a moment longer. Shoving a 100 MiB photo straight down the messaging lane would gridlock traffic like a semi-truck on a two-lane bridge; instead, Chirp sends the **filename, thumbnail and random key** ahead in the fast lane of encrypted chat, while slicing the original into 256 KiB encrypted records packed inside 1 MiB ciphertext chunks on a dedicated HTTPS freight lane—and whenever live audio hits jitter, file traffic automatically pulls onto the shoulder and yields. That is why your follow-up text, “Look at the cat in the bottom left,” lands instantly while the photo is still uploading.

Looking for UI steps? See [send a file](/en/guide/chat#send), [save a copy](/en/guide/chat#save) or [troubleshoot a transfer](/en/guide/chat#transfer). Save anything you want to keep before leaving the room or clearing the cache.

## Who can get the file? {#audience}

When the server reserves space for a transfer, it snapshots the **devices formally admitted to the room** at that instant. Unverified admitted members are included; people still waiting in queue are strictly excluded. Always glance at the live roster before picking a sensitive file.

<AttachmentLifecycleDiagram />

Every formal admission mints a fresh `entry_id`. Even the same person on the same phone receives a new ID upon leaving and rejoining. Because the server validates account, active login and original entry ID together, only a brief blip that preserves your original entry can resume an existing transfer.

| When the group changes | What happens |
| --- | --- |
| You’re choosing a file | A new arrival in the waiting area doesn’t change the group. If admitted members change, check the list and choose the file again when prompted |
| Space reserved, description still pending | The Apple client checks the list again. If it changed, the client tries to cancel before sharing the key with a different group |
| The description went out but the result is uncertain | Someone may already have the key. The Apple client tries to cancel the upload and won’t send the key again in a different round |
| The description is confirmed | Even if someone joins or the room [rotates keys](/en/reference/e2ee-v6#rotation), eligible recipients can resume the same transfer until it ends |

The site can halt ciphertext downloads at any time, **but it can never pull back a key already sent in chat.** Any recipient holding both the descriptor and the ciphertext retains a decryptable copy regardless of departure, key rotation or server expiry.

[Checks before sending](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RoomAttachmentController.swift) · [Reservation transaction](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/attachments.go) · [Test with a new arrival](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_content_test.go)

## From selection to receipt {#path}

1. **Seal locally.** The sender generates a fresh `file_id` and 32-byte random file key, encrypts the payload locally into AEAD records and computes the SHA-384 digest of the entire ciphertext.
2. **Reserve inside the tunnel.** Calling `/files/reserve` checks the active round and roster, returning a server-assigned `transfer_id`, a 15-minute deadline and the first upload ticket for chunk 0.
3. **Deliver the key via chat.** An encrypted type `1` chat message carries the file descriptor. Recipients validate room context, sender, roster digest and optional thumbnail, then reserve local cache space for the full ciphertext.
4. **Upload chunks and publish.** The sender pushes full ciphertext chunks in order via `PUT` over outer HTTPS, then commits with `/files/complete`, prompting the server to broadcast a catalog update.
5. **Fetch and acknowledge.** Recipients poll the catalog, request single-use tickets and pull chunks via `GET`. Apple clients emit `/files/received` only after verifying and caching the entire file—so a lost receipt does not stop the file from opening locally.

### Does a broken connection mean starting over? {#resume}

Every request against the outer HTTPS endpoint `/v6/transfers/{transfer_id}/chunks/{index}` requires a matching single-use ticket. **Pass your device-generated `file_id` when minting tickets, and the server’s `transfer_id` in chunk URLs.** After the initial ticket returned at reservation, request subsequent tickets via `/files/ticket`; changing the HTTP method, chunk index or byte range requires a fresh ticket, and every match burns the ticket on use.

Note one strict invalidation rule: for the same transfer, room entry, HTTP method and chunk index, [requesting a new ticket immediately invalidates the prior one](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/transfers.go)—even for a disjoint byte range. When fetching a single chunk in ranges, consume one range ticket before minting the next.

On Apple devices, the transport layer chooses the resume point based on where interruption struck:

- **Before publishing the descriptor**, the client rechecks the roster, re-reserves with the original `file_id` and queries state; if publication went out with an uncertain outcome, it follows the [roster-change safeguards](#audience) above.
- **After publication is confirmed**, resuming an upload or download queries `/files/state` to sync progress, whereas retrying a single failed chunk request can mint a fresh ticket directly.

Before putting bytes back on the wire, clients verify local state:

- **Uploads** recheck local ciphertext and committed chunk digests, resuming at the first uncommitted chunk with byte-identical ciphertext; picking the file again creates an entirely new transfer.
- **Apple downloads** reverify complete chunks and may keep an incomplete chunk aligned to the last 64 KiB boundary, still requiring full chunk SHA-384, whole-ciphertext SHA-384 and per-record AEAD tag verification. Those partial fragments stay strictly bound to this room entry.

**The file catalog alone cannot reconstruct a missing chat descriptor.** Without the file key, ask the sender to inspect the live roster and resend.

If the reservation response disappears in transit, [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/file_storage.go#L138) checks state first and can retry with the same `file_id` after a 404, whereas [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/RoomAttachments.kt#L436) checks state and asks you to reselect the file after a 404.

[Control requests and tickets](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/transfers.go) · [Server reads and writes](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/attachments.go) · [Resume on Apple](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentTransport.swift)

## Why does 1 MiB take two chunks? {#chunks}

Chirp decouples **cryptographic records from network transfer chunks**: each AEAD record seals up to **256 KiB of plaintext** plus a 16-byte GCM tag, while each full network chunk carries **1 MiB of ciphertext** and may slice right across record boundaries. An exact 1 MiB file splits into four records whose `4 × 16 = 64` bytes of authentication tags spill into a second chunk—try trimming 64 bytes off the input below and watch the chunk count drop back to one.

<AttachmentChunks />

| Stage | What gets checked |
| --- | --- |
| Encryption | AES-256-GCM authenticates each record independently. Even an empty file has one record |
| Network | Split the concatenated records into chunks. Compute SHA-384 for each chunk and for the full ciphertext |
| Apple downloads | Fetch up to 128 KiB per request, or 64 KiB when constrained. Check HTTP `206`, the returned range and its length |
| Go server | Read or write up to 64 KiB at a time. Recheck eligibility during upload and between reading and writing on download. Bytes already released or in flight can still arrive |

**Be clear on metadata visibility: the server knows exact file size.** Ciphertext carries no padding; given `L` ciphertext bytes, the record count is `ceil(L / 262160)` and plaintext length is `L − 16 × records`. The server also observes recipient scope, timing and receipt state, while filename, MIME type, thumbnail and key remain inside the encrypted descriptor. If an original photo contains GPS metadata, recipients of the original will see it too.

## Why can someone be skipped after upload? {#receipts}

**Upload and all downloads share a single 15-minute window** measured from initial reservation. Pausing, resuming or finishing upload early never extends that clock, and distribution may close sooner.

| Server state | Meaning |
| --- | --- |
| `reserved`, `uploading`, `paused` | Waiting, uploading or paused. About 30 seconds with no update can trigger a pause. An in-flight chunk may still commit |
| `completed` | All ciphertext has arrived. Recipients can still download if they kept their original room entry and haven’t been skipped. The sender can no longer recall the file by canceling or leaving |
| `delivered` | No recipients are pending. Some may have been skipped. Distribution ends |
| `cancelled`, `expired` | Cancelled or past the deadline. If the sender loses admission before upload finishes, the unfinished upload is cancelled |

A recipient who never opened `/room/events` is marked `skipped` immediately at reservation. A connected stream that drops gets roughly six seconds to reconnect before pending items flip to skipped, and losing room admission cuts that window short sooner. **Once skipped, reconnecting cannot revive that transfer**; without a valid local copy, ask the sender to [check the current roster and resend](/en/guide/chat#transfer). Cancellation or expiry also folds remaining pending peers into the skipped count. Only the sender’s original room entry can read the delivery summary, which tallies received, pending and skipped recipients excluding the sender.

**`received` is strictly a device-level receipt.** The server validates eligibility, state and digest, but cannot verify whether a human actually decrypted or opened the file—nor does a missing receipt rule out delivery. To confirm Pip saw the cat in the corner, ask.

[Stream interruptions](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/attachment_state.go) · [State and cleanup](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/attachment_state.go)

## Space, voice priority and cleanup {#limits}

| Item | Limit |
| --- | --- |
| Original | 0 to 100 MiB. Names take 1–255 UTF-8 bytes and exclude `.`, `..`, path separators and line breaks, among others. MIME types take up to 100 UTF-8 bytes |
| Images | JPEG, PNG, HEIC, HEIF, WebP and GIF. Previews allow up to 20 MiB and 60 million pixels. For images over 20 MiB and up to 100 MiB, use the file picker to send them as regular files. Pasting an image on Windows has no such fallback |
| Encrypted thumbnail | Optional in the file description, up to 6 KiB. The entire chat packet can take up to 16 KiB |
| Apple cache | 512 MiB and 1,000 items per entry, sends and downloads combined. Pending downloads reserve space for the entire ciphertext |
| Apple transfers | One active send, up to 16 pending send records. Up to two concurrent downloads, only one of them automatic |
| Site capacity | Active ciphertext up to 512 MiB per room and 4 GiB per site. Up to 256 metadata rows per room and 4,096 per site including terminal rows awaiting cleanup. Actual storage may run out sooner |
| Go process | Up to 16 simultaneous chunk transfers and 4,096 tickets in memory |

**Omitting a thumbnail and failing to generate one are distinct outcomes.** Once Apple or Android classifies a file as an image requiring a preview, preview failure aborts the send—verify the original opens cleanly, or save a lower-resolution copy if it exceeds 60 million pixels.

**Voice always has right of way.** Apple clients cap normal uploads and downloads at 8 MiB/s each way. The moment any subscribed, unmuted remote track reports poor quality or jitter at or above 40 ms, both caps throttle down to 512 KiB/s (including retries); if track quality drops to `lost` or the call leaves `active`, transfers pause completely.

**Cache can fill up before disk usage looks high.** On Apple devices, check both actual bytes on disk and “Reserved in this room” count and size, since queued downloads reserve full ciphertext capacity up front (and a Mac with multiple rooms open may display only the aggregate total). If space runs out when a descriptor arrives, the client logs a missed attachment and discards the key while chat and audio keep running.

**Both ends clean up independently.** Once distribution finishes, the server deletes tickets and staged ciphertext (deferring removal for active reads/writes), retains terminal metadata for about five minutes, and wipes stale transfers on restart. Apple stores ciphertext, partial chunks and encrypted thumbnails in the backup-excluded `ChirpRoomAttachments` cache while holding file keys strictly in memory for the active entry: leaving wipes keys and attempts cache cleanup, and clearing the cache manually halts transfers across all rooms without touching files you saved separately.

[Bandwidth policy](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentBandwidth.swift) · [Local cache](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentCache.swift) · [Image checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentImages.swift)

## Implementation notes on the file description {#format}

`C` means [deterministic CBOR](https://www.rfc-editor.org/rfc/rfc8949.html#section-4.2), `++` joins arrays and `||` joins bytes. Record index `i` starts at 0.

```text
prefix     = [6, sid, session, room_id,
              sender, roster, file_id]
descriptor = C(prefix ++ [name, mime, size,
                          digest, key, thumbnail])
aad(i)     = C(prefix ++ [size, i])
nonce(i)   = 0x00000000 || uint64_be(i)
```

| Field | Contents |
| --- | --- |
| `sid`, `session` | Site and room session, 32 bytes each |
| `room_id`, `sender`, `file_id` | Text. The sender entry and file ID are 64 and 32 lowercase hexadecimal characters respectively |
| `roster` | Sort all admitted members, including the sender, by raw entry ID in ascending order. Take SHA-384 of `C([[entry, account, device], …])`, with all three IDs encoded as byte strings |
| `name`, `mime` | File name and MIME type as text |
| `size`, `digest` | Plaintext byte count and the 48-byte digest of the full ciphertext. The control API separately carries ciphertext size and a hexadecimal digest |
| `key`, `thumbnail` | A 32-byte file key. Without a thumbnail, use `null` for the latter. Otherwise concatenate a random 12-byte nonce, ciphertext and tag |

Thumbnails use a separate AES-256-GCM encryption: HKDF-SHA384 derives a 32-byte subkey from the file key using the UTF-8 `file_id` as salt and `chirp-v6-attachment-thumbnail` as `info`, with `aad(i)` replacing index `i` with the text string `thumbnail`.

Record AAD deliberately omits the room round number so original recipients can verify the same ciphertext across 60-second key rotations, while filename, MIME type and full digest stay protected by the chat round that carried the descriptor. Because every recipient of that descriptor shares the same symmetric file key, the file and its tags alone cannot prove authorship to an outsider—see [deniability](/en/reference/deniability).

[Roster digest](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RoomIdentity.swift) · [Description and records](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentCrypto.swift) · [Shared test vector](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/testdata/attachment.cbor)
