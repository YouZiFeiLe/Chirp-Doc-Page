---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:06:39+08:00'
description: "Follow a file from the room to a recipient, try different file sizes and see when a transfer can resume or end early."
---

<script setup>
import AttachmentChunks from '../../.vitepress/theme/components/AttachmentChunks.vue'
</script>
# How a file reaches each device

Pip sees your photo in the chat but has to wait to open it. The **name, preview and key** can get there first. The encrypted original travels separately. That leaves room for your next message, “Look at the cat in the bottom left,” while the photo uploads.

Looking for a button? See [send a file](/en/guide/chat#send), [save a copy](/en/guide/chat#save) or [troubleshoot a transfer](/en/guide/chat#transfer). Save anything you want to keep before you leave or clear the cache.

## Who can get the file? {#audience}

When the site reserves space, it takes a snapshot of the **devices admitted to the room**. That includes members whose short codes you haven’t checked. People waiting to join are outside that group. Check the room before choosing a file.

<AttachmentLifecycleDiagram />

Each admission gets an entry ID. Even the same person on the same phone gets a new ID on rejoining. The site checks the original account, login and entry. A brief interruption can allow a transfer to resume if that entry survives.

| When the group changes | What happens |
| --- | --- |
| You’re choosing a file | A new arrival in the waiting area doesn’t change the group. If admitted members change, check the list and choose the file again when prompted |
| Space reserved, description still pending | The Apple client checks the list again. If it changed, the client tries to cancel before sharing the key with a different group |
| The description went out but the result is uncertain | Someone may already have the key. The Apple client tries to cancel the upload and won’t send the key again in a different round |
| The description is confirmed | Even if someone joins or the room [rotates keys](/en/reference/e2ee-v6#rotation), eligible recipients can resume the same transfer until it ends |

The site can stop serving bytes. **It can’t take a key back.** A recipient with both the description and the ciphertext can keep that copy even after leaving, a key change or expiry.

[Checks before sending](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RoomAttachmentController.swift) · [Reservation transaction](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/attachments.go) · [Test with a new arrival](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_content_test.go)

## From selection to receipt {#path}

1. **Prepare the file.** The sender creates a new file ID and random key for this send, encrypts the file locally and computes a digest of the ciphertext.
2. **Reserve space.** Inside the tunnel, `/files/reserve` checks the current round and roster. It returns a transfer ID, deadline and upload ticket for the next chunk. The first reservation gives you the ticket for chunk 0.
3. **Share the key in chat.** An encrypted chat message of type `1` carries the description. Recipients check the room, sender, roster and optional thumbnail, then try to reserve local space for the entire ciphertext.
4. **Upload and publish.** The sender uploads full chunks in order with `PUT`, then calls `/files/complete`. The site notifies recipients of a change in the file catalog.
5. **Download and acknowledge.** Recipients check the catalog, get tickets and fetch the file with `GET`. Apple clients try `/files/received` only after verifying and caching the file. A file may open locally even if the receipt never arrived.

### Does a broken connection mean starting over? {#resume}

Each request to the outer HTTPS path `/v6/transfers/{transfer_id}/chunks/{index}` needs a matching single-use ticket. **Use the file ID for tickets and the site’s transfer ID for chunk URLs.** After the ticket supplied by the reservation, request more through `/files/ticket`. A different method, chunk or byte range needs a new ticket. A match consumes the ticket.

For the same transfer, room entry, method and chunk index, [a new ticket invalidates the previous one](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/transfers.go), even if the byte range changes. For a single chunk, request and use one range ticket at a time.

On Apple devices, the client chooses where to resume.

- **Before publishing the description**, the client checks the roster, reserves again with the same file ID and then checks status. If the description went out but the result is uncertain, see [who can get the file](#audience).
- **After publication is confirmed**, the client checks `/files/state` for progress when resuming an upload or download. A single request retry can go straight to a fresh ticket.

The client checks the bytes already on the device before continuing.

- **Upload.** The client checks the original ciphertext and the digests of committed chunks, then resumes at the first uncommitted chunk. Retries send identical ciphertext. Choosing the file again starts a new transfer.
- **Download on Apple devices.** The client rechecks full chunks. It can keep a partial chunk up to a 64 KiB boundary. It still needs to verify the chunk digest, the whole ciphertext digest and each record’s tag. Those fragments are useful only for this entry.

**Missing the description?** The catalog can’t restore the key. Ask the sender to check who’s in the room before sharing another copy.

If the reservation reply is lost, [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/file_storage.go#L138) checks status first and can try the same ID again after a 404. [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/media/RoomAttachments.kt#L436) only checks status. After a 404, choose the file again.

[Control requests and tickets](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/transfers.go) · [Server reads and writes](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/attachments.go) · [Resume on Apple](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentTransport.swift)

## Why does 1 MiB take two chunks? {#chunks}

A device encrypts up to **256 KiB of plaintext** at a time. Each record adds a 16-byte tag. The network carries **1 MiB of ciphertext** per full chunk and can split a record. A file exactly 1 MiB long produces four records. The extra 64 bytes need another chunk. Try making the file 64 bytes smaller.

<AttachmentChunks />

| Stage | What gets checked |
| --- | --- |
| Encryption | AES-256-GCM authenticates each record independently. Even an empty file has one record |
| Network | Split the concatenated records into chunks. Compute SHA-384 for each chunk and for the full ciphertext |
| Apple downloads | Fetch up to 128 KiB per request, or 64 KiB when constrained. Check HTTP `206`, the returned range and its length |
| Go server | Read or write up to 64 KiB at a time. Recheck eligibility during upload and between reading and writing on download. Bytes already released or in flight can still arrive |

**The site knows the exact size.** There’s no padding. For `L` bytes of ciphertext, the record count is `ceil(L / 262160)` and the original size is `L − 16 × records`. The site also knows the participants, timing and receipt status. The name, type, thumbnail and key stay in the encrypted description. If the original includes location data, the people who receive it can see that too.

## Why can someone be skipped after upload? {#receipts}

**Upload and download share a 15-minute window** from the first reservation. Pausing, resuming or finishing the upload never extends it. Distribution can end sooner.

| Server state | Meaning |
| --- | --- |
| `reserved`, `uploading`, `paused` | Waiting, uploading or paused. About 30 seconds with no update can trigger a pause. An in-flight chunk may still commit |
| `completed` | All ciphertext has arrived. Recipients can still download if they kept their original room entry and haven’t been skipped. The sender can no longer recall the file by canceling or leaving |
| `delivered` | No recipients are pending. Some may have been skipped. Distribution ends |
| `cancelled`, `expired` | Cancelled or past the deadline. If the sender loses admission before upload finishes, the unfinished upload is cancelled |

A recipient who never connected to `/room/events` is marked `skipped` at reservation time. An interrupted stream usually has about six seconds to recover. Outstanding deliveries are skipped if it stays disconnected. Losing room admission can end that chance sooner. **Once skipped, a recipient can’t resume this transfer by reconnecting.** If there’s no usable local copy, ask the sender to [check the current roster and resend](/en/guide/chat#transfer). On cancellation or expiry, the summary also counts outstanding recipients as skipped. Only the sender’s original room entry can see the summary. The counts for received, pending and skipped exclude the sender.

**`received` is a device report.** The server checks eligibility, state and digest. It can’t tell from a receipt whether someone downloaded, decrypted or opened the file. A missing receipt doesn’t rule out delivery either. To find out whether Pip spotted the cat, ask.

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

**A failed preview can stop a send.** On Apple devices and Android, once the app recognizes an image that needs a preview, it must be able to generate one. Check that you can open the original. For pictures over 60 million pixels, try a lower-resolution copy.

**Calls come first.** Apple clients allow 8 MiB/s each way. If any subscribed, unmuted track has poor quality or jitter of at least 40 ms, both limits drop to 512 KiB/s. Retries count too. Transfers pause if quality is `lost` or the call isn’t `active`.

**The cache may look emptier than it is.** On Apple devices, check both actual usage and the size and count under “Reserved in this room” in the attachment cache. Pending downloads take up slots and space. A Mac with several rooms open may only show total usage. If there’s no room when a description arrives, the client reports a missed attachment and discards the key. Chat and voice can continue.

**Each side cleans up independently.** The server removes tickets and temporary ciphertext after distribution ends, deferring deletion for active reads and writes. Terminal records usually remain for five minutes. A restart ends old transfers. Apple stores ciphertext, partial chunks and encrypted thumbnails in the `ChirpRoomAttachments` cache, excluded from backups. The key lives in memory for this entry. Leaving clears those keys and attempts to delete the cache. Clearing it manually stops transfers in all rooms on this device. Copies you saved separately remain.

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

The thumbnail uses AES-256-GCM separately. HKDF-SHA384 derives a 32-byte subkey from the file key. The salt is the UTF-8 file ID and `info` is `chirp-v6-attachment-thumbnail`. Replace `i` in the associated data with the text `thumbnail`.

Record authentication omits the round number, so the original ciphertext remains verifiable across key rotations. Chat protects the name, type and full digest in the round that carried the description. All recipients of that description have the file key. The file and tags alone can’t prove authorship to a third party. See [deniability](/en/reference/deniability).

[Roster digest](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RoomIdentity.swift) · [Description and records](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/AttachmentCrypto.swift) · [Shared test vector](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/testdata/attachment.cbor)
