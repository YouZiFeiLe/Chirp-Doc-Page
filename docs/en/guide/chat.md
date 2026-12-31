---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Send messages and files in a room, see how content travels end to end, save attachments before leaving, and read the key rotation panel."
---

# Chat, files and photos

**Room chat goes to everyone currently in the room**, including devices you haven’t verified yet. People still waiting in the queue don’t receive messages, and anyone who joins later won’t see earlier history—so [check who’s in the room](/en/guide/rooms-and-friends#status) before typing anything private.

Want to keep a photo or file? [Save it from the attachment card](/en/guide/chat#save) before you hang up, because leaving clears this session’s chat, draft, and temporary files.

## How voice, chat, and files travel in a room {#relay}

Even inside the same call, voice, text, and files take different lanes—all encrypted on your device before the server ever relays them. Switch between the three tabs below to see how each one reaches your friends:

<RoomRelayDiagram />

## Open chat {#open}

- **iPhone and iPad** — Tap **Chat** in the call controls. On iPhone, tap Back or swipe from the left edge to return to the room; on wider screens, the same button hides the chat pane again. Your call keeps running and your draft stays right where you left it.
- **Mac and Windows** — Click the chat button along the bottom to show or hide chat (`⇧⌘M` toggles it on Mac). Press Enter to send and Shift + Enter for a new line.
- **Android** — Open **Chat** inside the room. On a phone, tap Back to check the member list; your mic status stays visible at the top of chat.

<ClientShot screen="mac-chat" alt="Mac call with six members in the center and a conversation about meeting up on the right" caption="On Mac you can see the room and chat side by side. Hover over a message and click ⓘ to see who was included at the time." />

**If someone joins or leaves while you’re typing**, take a quick second to re-check the room before hitting send. Opening a member’s profile only shows their details—it never switches the room into a private DM. Picture typing “Hide the cake until she gets here,” hitting send, and seeing **Review Room Members** pop up: if the birthday girl just walked in, head back and edit that draft before it’s too late.

Each text message holds up to 4,096 UTF-8 bytes, and your device keeps the latest 1,000 items from the current visit (attachment cards included). On iPhone, tap any text bubble to inspect the sending device and who was in the room when it went out.

### Did my message go through? {#send-status}

If you see “Send status unknown” or “Delivery is uncertain,” just ask the room—sometimes a connection hiccups right after delivery. If you do need to resend, stash any new draft you’ve started and clear the input box, then select **Restore to draft** (Apple) or **Restore draft** (Windows and Android) next to your message. That puts the text back in the composer without sending it automatically, giving you a chance to check who’s in the room first.

## Choosing a file sends it {#send}

Check the member list before tapping the paperclip. Sending files requires an active call with at least one other admitted member; during site maintenance, text keeps flowing, while new attachments have to wait until maintenance wraps up.

1. Give the original file a quick look—photos can carry location and date metadata, and documents often store an author name.
2. Once you pick a photo or file on your phone or confirm the desktop file picker, Chirp starts sending immediately **without another recipient prompt**.
3. If the admitted member list changes while you’re browsing files, review the updated roster when prompted and pick the file again. People who join after a transfer begins can’t download it, and leaving and rejoining also ends access to the original transfer.

::: warning Pasting an image can send it immediately on Windows
When you press `Ctrl+V` or `Shift+Insert` in chat, plain text wins if the clipboard has any. Otherwise, a single supported image file or bitmap goes straight into the send queue (Chirp converts bitmaps to PNG). Pasted images must be previewable and stay within both 20 MiB and 60 megapixels; if pasting fails, use the paperclip to send the original file instead.
:::

Each file can be up to **100 MiB**, and Android lets you pick up to 16 distinct files at once. If Android reports that the image preview is unavailable, that image wasn’t sent—make sure the original opens normally on your device, then check its format and size.

Some images travel as regular files instead of photo cards, in which case recipients can still save the original even without an inline preview.

<div class="shot-pair">
  <ClientShot screen="ios-chat" alt="iPhone chat with a paperclip to the left of the input field and an arrow to the right" caption="Tap the arrow to send text. Pick a photo with the paperclip and sending starts right away." />
  <ClientShot screen="ios-attachment" alt="Gulls and tides picture card with Retry Receipt, View image and Save to folder" caption="This phone has the picture. You can save it before the receipt is confirmed." />
</div>

## Save a copy on your device {#save}

Once a download finishes, use the save action right on the attachment card—and as always, only open files from people you trust.

| Device | Save a copy | Clear temporary files by hand |
| --- | --- | --- |
| iPhone and iPad | Save to folder | Me → Attachment cache |
| Mac | Save to… | Account Settings → Attachment cache |
| Windows | Save → Choose folder (for a file you sent, look under … if needed) | System settings → Attachment cache |
| Android | Save as… | Me → Storage & cache |

**Wait for Chirp to confirm the save before clearing the cache or leaving the room.** Clearing the cache stops active transfers and removes access to temporary copies in chat, while leaving anything you already saved untouched. Keep in mind that saved copies are no longer covered by room encryption, so be thoughtful about shared folders.

## Why do I see a preview before the file arrives? {#transfer}

The thumbnail and filename ride along with the chat message, while the full file uploads on a separate channel. The **15-minute window** starts the moment the server reserves space for the file, covering both the upload and everyone’s downloads—pausing, retrying, or finishing the upload never resets that clock.

| What you see | What to do |
| --- | --- |
| Waiting for upload or a slow transfer | Stay in the room and give it a moment; on a rocky connection, Chirp prioritizes voice and may throttle or pause file transfers |
| You paused a download | Select **Resume download** |
| You paused an upload on Windows | Select **Resume upload** |
| An upload failed | Check your connection, then choose **Retry upload** if it appears |
| A download stopped | Check your connection; if the card offers a retry, select **Resume download** on Apple devices, **Retry download** on Windows, or **Try again now** on Android |
| You missed a file because your cache was full | Save any other files you want to keep before clearing the cache, then ask the sender to check the current roster and resend |
| Receipt pending | Go ahead and save your local copy; **Retry Receipt** or **Resend receipt** only resends the acknowledgment |
| A skipped recipient | Ask if they still need the file—leaving, dropping offline, or timing out can mark someone skipped, and even a confirmed receipt only means the device acknowledged it, not that anyone opened it |
| Server copy expired | If the file still opens locally, save it right away; otherwise ask the sender to review the current members and share it again |

Canceling an upload can’t pull back a filename, preview, or key that’s already been delivered. For a closer look at why a transfer can close before 15 minutes are up, see [how file delivery works](/en/reference/attachments).

## What does Ready 1/2 mean in the key rotation panel? {#rotation}

**Can’t spot the key icon on a phone or tablet?** Dismiss the keyboard first if you’re typing.

- **Mac, iPhone and iPad** — Select the ring with a key to open **Encryption and key rotation** (to the right of the member heading on Mac, or at the top right of the call on iPhone and iPad).
- **Android** — Tap the key at the top right to open **Encryption status**.
- **Windows** — Click the padlock labeled **Call encryption details**.

While the room roster stays steady, the server normally rotates keys every 60 seconds in the background—no action needed on your part, and your chat stays right where it is.

<ClientShot screen="mac-rotation" alt="Mac key rotation panel showing round 2 on this device, one of two ready and zero confirmed" caption="One of two devices has reported ready. The server hasn’t received either final confirmation yet. This device is still on round 2." />

In this Mac view, **Ready** and **Confirmed** track how far along the *next* round of keys is, while **This device’s keys** at the top tells you which round is active right now. Whenever admitted membership changes, the counter resets to 1. To see which devices have verified each other, check the [security banner](/en/guide/rooms-and-friends#pairs) instead.

[Audio settings](/en/guide/audio-and-profile) · [How a call continues through a key change](/en/reference/e2ee-v6#rotation)
