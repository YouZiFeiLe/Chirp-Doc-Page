---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: Send E2EE text, images, and files up to 100 MiB in Chirp V6 rooms, manage resumable transfers and caches, and read the seamless 60-second key rotation panel.
---

# Chat, Files & Key Rotation

Room text and attachments in Chirp V6 are **ephemeral and scoped strictly to current formal room members**: there are no private DMs inside a room, late joiners never see prior messages, and leaving immediately wipes your local chat history, drafts, and attachment cache.

::: tip Check Room Security Level & Recipient Scope
Under `chirp-room-security-v1`, **all admitted formal members—including unverified devices in a Restricted room—receive messages and files**. When the banner shows amber “Security Level Restricted,” check the recipient scope above the input bar or run in-room PQ-SAS before sharing sensitive material.
:::

## 1. Room Text Chat

Open the **Chat** pane and tap the recipient-count indicator above the input field anytime to inspect each recipient device’s note and short fingerprint.

<div class="phone-gallery">
  <figure>
    <a href="/images/ios-chat.png"><img src="/images/ios-chat.png" loading="lazy" alt="iOS room chat showing locked recipient device count above the input bar and E2EE status banner" /></a>
    <figcaption>iOS Room Chat: locked recipient count and E2EE banner above the composer</figcaption>
  </figure>
</div>

- **4,096 UTF-8 byte cap**: Rejects whitespace-only text and control chars other than LF and TAB. Oversized pastes stay in the draft box for editing.
- **1,000-message RAM cap**: Kept in memory for the current visit (preserved across rotations, wiped on leave).
- **Desktop input & scroll lock**: `Enter` sends, `Shift+Enter` inserts a newline (IME composition honored); scrolling up locks reading position until you tap “Jump to Latest”.
- **Why failed sends never auto-retry**: Text and file descriptors share a one-way symmetric chain (`chirp-v6-chat-step`). Sealing burns that key permanently; if the network drops (“Unable to confirm delivery”), peers may already have received it. Confirm verbally first, and use **Restore to Draft** only when you intentionally want to send again.

## 2. Images & Files (Up to 100 MiB)

When your call is active with at least one other formal member, tap **+** (paperclip on Mac) to pick photos or files:

- **macOS Direct Send vs. iOS Confirmation Sheet**: On **macOS**, confirming in the system file picker starts encrypting and uploading immediately. On **iOS / iPadOS**, a confirmation sheet lists every recipient device and short fingerprint first.

<figure class="compact-figure">
  <a href="/images/mac-file-review.png" aria-label="Open full file confirmation screenshot"><img src="/images/mac-file-review.png" loading="lazy" alt="Chirp V6 attachment confirmation sheet listing filename, recipient devices with short fingerprints, and send button" /></a>
  <figcaption>Attachment review sheet example: lists every locked recipient device; any roster change before send blocks submission for re-review.</figcaption>
</figure>

| Limit | Specification |
| --- | --- |
| **Single file** | `0`–**100 MiB** (empty files still produce one 16B-tag record) |
| **Image preview & thumbnail** | JPEG, PNG, HEIC, HEIF, WebP, GIF; ≤ **20 MiB** & ≤ 60 MP generate an encrypted thumbnail (≤ **6 KiB**) delivered inside type-`1` chat; larger images up to 100 MiB send as regular files |
| **Local cache budget** | Up to **512 MiB** / **1,000 items** per visit by ciphertext size |
| **Fixed 15-minute server TTL** | Starts at initial `/files/reserve` (covers upload, pauses, and all downloads; never extends) |
| **Locked recipient roster** | Only formal devices present at reservation; late joiners and rejoining peers (new `entry_id`) cannot download |

### Downloads, Voice-First Throttling & Saving

1. **Auto-download & voice priority**: Completed uploads auto-download on eligible receivers (up to 2 concurrent downloads on Apple, 1 auto slot). Poor track quality or jitter ≥ 40 ms throttles attachment I/O from `8 MiB/s` down to `512 KiB/s`, pausing completely if voice drops.
2. **Pause & resume**: Resume anytime within the 15-minute TTL; every chunk verifies SHA-384 and every 256 KiB record verifies AES-256-GCM.
3. **Delivery counts**: Shows **Confirmed / Waiting / Skipped** (`/files/received` is device self-reported and never proves human viewing).
4. **Save before leaving**: Tap **Save to Folder** to export plaintext files you wish to keep (never overwrites existing files). Leaving the room wipes keys and cache automatically; you can also clear cache manually under **Account & Settings → Attachment Cache**.

## 3. Reading the Key Rotation Details Panel

Open **Room Details** (toolbar **Encryption & Key Rotation** on Mac) to inspect live post-quantum rotation status:

<figure class="compact-figure">
  <a href="/images/mac-rotation.png" aria-label="Open full key rotation details screenshot"><img src="/images/mac-rotation.png" loading="lazy" alt="Chirp V6 Encryption & Key Rotation panel showing local round number, 60-second schedule, ready/accept progress, and security boundary note" /></a>
  <figcaption>Encryption & Key Rotation panel showing local round counter, progress, and candid protocol boundaries.</figcaption>
</figure>

Under **`chirp-voice-tree-v2`**, **routine 60-second same-roster rotations happen seamlessly**: the next OpenMLS `0x0022` group stages around 48s, exchanges random challenges and 35-byte encrypted boxes at 60s, and delivers the initial media permit atomically inside `switch`—keeping audio capture, playback, green security banners, and mic icons steady.

| Field | Exact Meaning |
| --- | --- |
| **Current Key (Round N)** | Round counter for the current formal roster (resets to Round 1 whenever membership changes) |
| **Next Rotation (~60s)** | Pre-stages around 48s and switches seamlessly around 60s; roster changes or recovery trigger immediately |
| **Ready / Key Confirmation** | Server tally of `ready` reports and final `accept` confirmations out of target devices |
| **Waiting / Restoring Voice** | Normal same-roster handovers complete imperceptibly; restoring indicators appear only during network stalls or recovery rounds (`grant = null`) |

::: info Why Does the Panel State “Speaking Indicators Alone Do Not Prove Who Spoke”?
Voice frames use a per-round sender-direction symmetric key tree without per-peer signatures or per-peer MACs, whereas room chat uses per-recipient HMAC-SHA384. See [V6 Post-Quantum E2EE](/en/reference/e2ee-v6) and [Cryptographic Deniability](/en/reference/deniability).
:::
