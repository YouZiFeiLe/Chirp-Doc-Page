---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Send E2EE text, directly share photos and files up to 100 MiB across all four platforms, manage resumable transfers and caches, and read the streamlined 60-second key rotation panel.
---

# Chat, Files & Key Rotation

Room text and attachments in Chirp V6 are **ephemeral and scoped strictly to current formal room members**: there are no private DMs inside a room, late joiners never see prior messages, and leaving immediately wipes your local chat history, drafts, and attachment cache.

::: tip Check Room Security Level & Recipient Scope
Under `chirp-room-security-v1`, **all admitted formal members—including unverified devices in a Restricted room—receive messages and files**. When the banner shows amber “Security Level Restricted,” check the member list or run in-room PQ-SAS before sharing sensitive material.
:::

## 1. Room Text Chat

Open the **Chat** pane from your active call:

- **iPhone**: Tap **Chat** in the bottom call bar; tap Back or **swipe right from the left edge** to return to the voice screen with your call uninterrupted and draft intact (wide screens toggle side-by-side chat with the same button).
- **macOS**: Click **Hide Chat / Show Chat** in the call bar or press **`⇧⌘M`** anytime; drafts are preserved.
- **Windows / Android**: Wide windows show members and chat side by side; narrow layouts switch tabs while keeping drafts.

<div class="phone-gallery">
  <figure>
    <a href="/images/ios-chat.png"><img src="/images/ios-chat.png" loading="lazy" alt="iPhone room chat showing consecutive grouped message bubbles, blue outgoing bubbles, and top E2EE & Security Level Ready bar" /></a>
    <figcaption>iPhone Room Chat: consecutive messages merge cleanly into grouped bubbles under the E2EE status bar</figcaption>
  </figure>
  <figure>
    <a href="/images/ios-chat-attachment.png"><img src="/images/ios-chat-attachment.png" loading="lazy" alt="iPhone chat image attachment card displaying an encrypted seagull thumbnail, View Image, Save to Folder, and Retry Receipt controls" /></a>
    <figcaption>Image attachment card: encrypted thumbnail arrives first, with zoom preview, Save to Folder, and Retry Receipt</figcaption>
  </figure>
</div>

- **4,096 UTF-8 byte cap**: Rejects whitespace-only text and control chars other than LF and TAB. Oversized pastes stay in the draft box for editing.
- **Consecutive Bubble Grouping & Message Details**: Both iOS and macOS group consecutive messages by sender, identity, recipient scope, and time window. Tap a bubble on iPhone, hover or click `ⓘ` on Mac, or click `ⓘ` on Windows/Android to inspect the sender’s device fingerprint, verification state, and historical recipient scope.
- **1,000-message RAM cap & scroll lock**: Kept in memory for the current visit (preserved across rotations, wiped on leave). Desktop uses `Enter` to send and `Shift+Enter` for a newline (IME composition honored); scrolling up locks reading position until you tap the unread pill to jump to the latest message.
- **Why failed sends never auto-retry**: Text and file descriptors share a one-way symmetric chain (`chirp-v6-chat-step`). Sealing burns that key permanently; if the network drops (“Unable to confirm delivery”), peers may already have received it. Confirm verbally first, and use **Restore to Draft** only when you intentionally want to send again.

## 2. Direct Photo & File Sharing (Up to 100 MiB)

When your call is active with at least one other formal member, tap the paperclip button to pick photos or files (when alone in a room, tapping the paperclip shows a hint to wait for others instead of opening the picker):

- **Unified Direct Send Across All Four Platforms**: **macOS, iOS / iPadOS, Windows, and Android all send immediately once you select an item in the system picker** (the old intermediate recipient-confirmation sheet has been retired). Clicking **Send** (or double-clicking a file) in the Mac/Windows picker, or picking a photo/file on iOS/Android, immediately queues encryption and upload; canceling sends nothing.
- **Automatic Roster-Change Guard**: If the room or formal member list changes while the system picker is open, sending stops automatically and asks you to review the updated roster and re-select. Queued uploads can still be canceled before chat-descriptor sealing.

<figure class="product-figure">
  <a href="/images/mac-chat-files.png" aria-label="Open full macOS chat and file transfer screenshot"><img src="/images/mac-chat-files.png" loading="lazy" alt="Chirp V6 macOS split call and chat view showing outgoing blue bubble and a file transfer card waiting for upload" /></a>
  <figcaption>macOS split call and chat view: picked files queue and encrypt directly into the room timeline with live transfer status.</figcaption>
</figure>

| Limit | Specification |
| --- | --- |
| **Single file** | `0`–**100 MiB** (empty files still produce one 16B-tag record) |
| **Image preview & thumbnail** | JPEG, PNG, HEIC, HEIF, WebP, GIF; ≤ **20 MiB** & ≤ 60 MP generate an encrypted thumbnail (≤ **6 KiB**) delivered inside type-`1` chat; larger or non-thumbnail images up to 100 MiB send as regular files |
| **Local cache budget** | Up to **512 MiB** / **1,000 items** per visit by ciphertext size |
| **Fixed 15-minute server TTL** | Starts at initial `/files/reserve` (covers upload, pauses, and all downloads; never extends) |
| **Locked recipient roster** | Only formal devices present at reservation; late joiners and rejoining peers (new `entry_id`) cannot download |

### Downloads, Voice-First Throttling & Saving

1. **Auto-download & voice priority**: Completed uploads auto-download on eligible receivers (up to 2 concurrent downloads, 1 auto slot). Poor track quality or jitter ≥ 40 ms throttles attachment I/O from `8 MiB/s` down to `512 KiB/s`, pausing completely if voice drops.
2. **Pause & resume**: Resume anytime within the 15-minute TTL; every chunk verifies SHA-384 and every 256 KiB record verifies AES-256-GCM.
3. **Delivery counts & retry receipt**: Shows **Confirmed / Waiting / Skipped**. If a received file shows an unconfirmed receipt, you can still open or save it and tap **Retry Receipt** (`/files/received` is device self-reported and never proves human viewing).
4. **Save before leaving**: Tap **Save to Folder** to export plaintext files you wish to keep (never overwrites existing files). Leaving the room wipes keys and cache automatically; clear cache manually in Apple account settings, Windows **System settings → Attachment cache**, or Android **My account → Storage & cache**.

## 3. Reading the Key Rotation Details Panel

Inspect live post-quantum rotation status anytime during a call:
- **macOS**: Click the **key-ring button** at the top-right of the member header to open the compact rotation popover.
- **iPhone / iPad**: Tap the **key icon** at the top-right; portrait mode opens a compact **half-sheet** by default (drag up for full height).
- **Windows / Android**: Click the rotation ring or key icon at the top-right.

<figure class="product-figure">
  <a href="/images/mac-rotation.png" aria-label="Open full macOS key rotation popover screenshot"><img src="/images/mac-rotation.png" loading="lazy" alt="Chirp V6 macOS compact key rotation popover showing Round 2, Next Rotation Waiting to Switch, Ready Reports 1/2, Key Confirmation 0/2, Last Rotation, and Secure Connection time" /></a>
  <figcaption>macOS compact rotation popover: focuses on current round, ready/accept progress, and key timestamps.</figcaption>
</figure>

<div class="phone-gallery">
  <figure>
    <a href="/images/ios-rotation.png"><img src="/images/ios-rotation.png" loading="lazy" alt="iPhone half-sheet Encryption & Key Rotation panel showing Round 2, Waiting to Switch, and Ready/Accept progress bars" /></a>
    <figcaption>iPhone half-sheet rotation panel: inspect live 60s rotation progress without hiding call status</figcaption>
  </figure>
</div>

Under **`chirp-voice-tree-v2`**, **routine 60-second same-roster rotations happen seamlessly**: the next OpenMLS `0x0022` group stages around 48s, exchanges random challenges and 35-byte encrypted boxes at 60s, and delivers the initial media permit atomically inside `switch`—keeping audio capture, playback, green security banners, and mic icons steady.

| Field | Exact Meaning |
| --- | --- |
| **Current Key (Round N)** | Round counter for the current formal roster (resets to Round 1 whenever membership changes) |
| **Next Rotation (~60s)** | Pre-stages around 48s and switches seamlessly around 60s; roster changes or recovery trigger immediately |
| **Ready / Key Confirmation** | Server tally of `ready` reports and final `accept` confirmations out of target devices (devices may not have switched yet) |
| **Waiting / Restoring Voice** | Normal same-roster handovers complete imperceptibly; restoring indicators appear only during network stalls or recovery rounds (`grant = null`) |

::: info Security Boundary: Speaking Indicators & Voice Authentication
Voice frames use a per-round sender-direction symmetric key tree without per-peer signatures or per-peer MACs, whereas room chat uses per-recipient HMAC-SHA384. Speaking rings and status icons therefore cannot serve as standalone cryptographic proof of authorship to third parties. See [V6 Post-Quantum E2EE](/en/reference/e2ee-v6) and [Cryptographic Deniability](/en/reference/deniability).
:::
