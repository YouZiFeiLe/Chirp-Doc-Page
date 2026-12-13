---
description: Send E2EE room chat messages and attachments up to 100 MiB, manage resumable transfers and local saves, and read the 60-second Key Rotation Details view.
---

# Chat, Files & Rotation Details

Room text messages and files in Chirp V6 are **ephemeral and scoped strictly to the currently admitted roster**: there are no private 1-on-1 DMs inside a room, waiting or late-joining members never see earlier messages, and leaving a room wipes local chat history, drafts, and attachment cache.

## 1. Sending Text Messages

Open the room **Chat** panel. Before sending, tap the **recipient bar above the composer** to inspect every admitted device and its full fingerprint.

<div class="phone-gallery">
  <figure>
    <a href="/images/ios-chat.png"><img src="/images/ios-chat.png" loading="lazy" alt="iOS room chat view showing Send to 2 devices above the composer, E2EE ready indicator, and amber waiting banner" /></a>
    <figcaption>iOS Room Chat: live recipient count locked directly above the message box</figcaption>
  </figure>
</div>

### Rules & Composer Behavior

- **4096 UTF-8 Byte Limit**: Messages must contain non-whitespace UTF-8 text; only LF and TAB control characters are allowed. Pasting text over the limit preserves your previous draft so you can trim it safely.
- **1000-Message In-Memory Buffer**: Each room visit keeps up to 1000 recent messages (including file cards) in RAM. Routine 60s key rotations do not clear displayed chat; leaving the room clears everything.
- **Reading Position & Draft Safety**: Scrolling up preserves your reading position until you tap **Jump to Latest**. During brief key-rotation transitions, drafts stay in the composer and are never auto-sent without your explicit action.
- **Why Failed Messages Are Never Auto-Resent**:
  - Text messages and file descriptors share a single per-sender forward symmetric chain (`chirp-v6-chat-step`). Sealing a message advances the chain; if a network drop leaves the result uncertain (“Could not confirm sending”), **some peers may already have received it**.
  - Clients never rewind chain keys or auto-retry. Confirm the current recipient list and whether peers saw it; if you choose to resend and the composer is empty, tap **Restore to Draft** on the failed message.

## 2. Sending Photos & Attachments (Up to 100 MiB)

Once the call is active and at least one other admitted peer is present, tap `+` (or the paperclip button on Mac/Windows) to pick a photo or file:

<figure class="compact-figure">
  <a href="/images/mac-file-review.png" aria-label="Open full-size macOS attachment confirmation screenshot"><img src="/images/mac-file-review.png" loading="lazy" alt="Chirp V6 macOS attachment confirmation dialog listing filename, individual recipient devices with short fingerprints, and Send to 2 Devices button" /></a>
  <figcaption>Attachment confirmation sheet: reviews exact recipient devices and short fingerprints; if the admitted roster changes before sending, Chirp halts and asks you to re-confirm.</figcaption>
</figure>

### Limits & Previews

| Item | Limit / Behavior |
| --- | --- |
| **File Size** | `0` to **100 MiB** (empty files still produce one 16-byte authenticated record) |
| **Image Previews & Thumbnails** | JPEG, PNG, HEIC, HEIF, WebP, GIF up to **20 MiB** and ≤ 60 MP generate an encrypted thumbnail (≤ **6 KiB**) delivered inside the type-1 chat descriptor; larger images transfer as regular files up to 100 MiB |
| **Local Cache Quota** | Combined sent & received ciphertext reserved up to **512 MiB** or **1000 items** per room visit |
| **15-Minute Server TTL** | Single **15-minute** deadline counted from initial `/files/reserve` (covers upload, pauses, and downloads; completing upload does not extend it) |
| **Roster Lock** | Delivered only to devices admitted at reservation time; newcomers who join mid-upload or members who leave and rejoin (new `entry_id`) cannot fetch earlier files |

::: tip Why can recipients see a thumbnail before the file finishes uploading?
The encrypted thumbnail (derived via HKDF-SHA384 from the file key) rides inside the chat descriptor first, while full encrypted chunks upload over outer HTTPS. Cancelling an upload later cannot retract an already-delivered filename, thumbnail, or file key. Also check photos for EXIF location/author metadata before sharing.
:::

### Downloading, Resuming, Saving & Cache Clearing

1. **Voice-First Throttling**: Eligible receivers typically auto-download once upload completes (up to 2 concurrent downloads on Apple, 1 auto slot). If any unmuted audio track reports poor quality or jitter ≥ 40 ms, attachment throughput throttles from `8 MiB/s` down to `512 KiB/s` (and pauses on lost audio) to protect live voice.
2. **Pause & Resume**: Pause, resume, or retry within the 15-minute window. Manually paused downloads never auto-resume. Resumed transfers verify every chunk’s SHA-384 and every 256 KiB record’s AES-256-GCM tag.
3. **Delivery Counts (`Confirmed / Pending / Skipped`)**: Receivers send `/files/received` after verifying and caching locally; leaving, >6s disconnect, cancellation, or expiration count as `skipped`. These counts are client reports—**not cryptographic proof that someone viewed the file**.
4. **Save to Folder Before Leaving**:
   - Select **Save to Folder** to export verified plaintext to permanent storage (never overwrites an existing file of the same name—choose another folder on collision).
   - “Server copy expired; local copy still available” means your in-room cache is intact and can still be previewed or exported until you leave.
   - Leaving wipes in-room keys and cache; you can also clear cache manually under **Account & Settings → Attachment Cache** without affecting your call, text messages, or previously exported files.

## 3. Reading Key Rotation Details

During a call, open **Room Details** (top-right info icon on iOS; **Encryption & Key Rotation** toolbar button on Mac) to inspect live V6 rotation progress:

<figure class="compact-figure">
  <a href="/images/mac-rotation.png" aria-label="Open full-size Key Rotation Details screenshot"><img src="/images/mac-rotation.png" loading="lazy" alt="Chirp V6 Key Rotation Details panel showing Round 2, 60-second schedule, Ready 3/3, Confirmed 2/3, and Chirp V6 MLS scope notice" /></a>
  <figcaption>Key Rotation Details sheet: live local round number, server-collected ready/confirm progress bars, timeline timestamps, and E2EE scope notice.</figcaption>
</figure>

| Field | What It Means |
| --- | --- |
| **Current Local Key (Round N)** | Counts consecutive rounds for the current roster, resetting to **Round 1** whenever membership changes (separate from the internal OpenMLS epoch). |
| **Next Rotation (~60s Schedule)** | Same-roster rekey starts preparing at ~48s and targets ~60s; member joins or recovery can happen earlier, while slow confirmations can extend it. |
| **Ready / Confirmed Reports** | Counts how many target devices reported `ready` and final `accept` to the server. Receiving full counts slightly precedes each device’s local `switch`. |
| **Waiting to Switch / Rotating** | Target time reached; waiting for the ordered `switch` event and a fresh 3-second media permit before updating the counter. |
| **Restoring Voice** | Shown if waiting for a new permit after switch reaches ~1 second; preserves your mute/deafen choices once granted. |

::: info Why does the sheet note that speaking indicators alone cannot prove speaker identity?
Voice frames use a per-sender binary key tree shared among all members of the round (without per-recipient tags), whereas text messages carry per-recipient symmetric HMAC-SHA384 tags. Read [V6 Post-Quantum E2EE](/en/reference/e2ee-v6) and [Cryptographic Deniability](/en/reference/deniability) for the complete analysis.
:::
