---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T01:28:16+08:00'
description: "Open chat, check who’s included, send or save pictures, handle pending receipts and read the key rotation panel."
---

# Chat, files and photos

**Everyone in the room is a recipient**, including devices you haven’t verified. People who are still waiting don’t get your messages. People who join later won’t see earlier messages. [Check who’s in the room](/en/guide/rooms-and-friends#status) before sharing anything private.

Want to keep a photo? [Save it from the attachment card](/en/guide/chat#save) before you leave. Leaving clears this session’s chat, draft and temporary files.

## Open chat {#open}

- **iPhone and iPad** — Tap **Chat** in the call controls. On iPhone, go back or swipe from the left edge. On wider screens you can hide the chat pane with the same button. The call continues and you keep your draft.
- **Mac and Windows** — Use the chat button at the bottom to show or hide chat. On Mac, `⇧⌘M` also toggles chat. Press Enter to send or Shift + Enter for a new line.
- **Android** — Open **Chat** in the room. On a phone, tap Back to see the other members. Your mic status is at the top of chat.

<ClientShot screen="mac-chat" alt="Mac call with six members in the center and a conversation about meeting up on the right" caption="On Mac you can see the room and chat side by side. Hover over a message and click ⓘ to see who was included at the time." />

**If someone joins or leaves while you type**, check the recipients again. Opening a profile shows details. It doesn’t turn the conversation into a private chat. Say you’ve just typed “Hide the cake until she gets here”. You tap Send and see **Review Room Members**. If you spot the birthday girl on the list, go back and edit that draft.

A message can contain up to 4,096 UTF-8 bytes. Your device keeps the latest 1,000 messages from this visit, including file cards. On iPhone, tap a text bubble to see the sending device and the original recipients.

### Did my message go through? {#send-status}

If you see “Send status unknown” or “Delivery is uncertain”, ask the others if they got the message. A connection can drop just after delivery. To try again, save your current draft and clear the message field. Next to your own message, choose **Restore to draft** on Apple devices or **Restore draft** on Windows and Android. That won’t send it. Check who’s in the room before you do.

## Choosing a file sends it {#send}

Check who’s with you before you tap the paperclip. You need a working call with at least one other member who has finished joining. During maintenance you can still send text. Wait for maintenance to end before sending a new attachment.

1. Inspect the original. Photos may contain a location and date. Documents can include an author’s name.
2. Select a photo or file on your phone or confirm your choice in the desktop file picker. Sending starts **without another recipient prompt**.
3. If the membership changes while you’re choosing, check the new list and select the file again when prompted. People who join after the transfer starts can’t collect it. Leaving and coming back also ends access to the original transfer.

::: warning Pasting an image can send it immediately on Windows
When you press `Ctrl+V` or `Shift+Insert` in chat, text takes priority. Without text, a single supported image file or bitmap goes straight to the send queue. Chirp converts bitmaps to PNG. Pasted images must be previewable and fit within both 20 MiB and 60 megapixels. If pasting fails, use the paperclip to send the original file.
:::

The limit is **100 MiB per file**. On Android, select up to 16 distinct files at a time. If Android reports that the image preview is unavailable, sending that image stops. Check that the original opens locally, then check its format and size.

Some pictures go through as regular files. In that case the recipient can save the original even without a preview.

<div class="shot-pair">
  <ClientShot screen="ios-chat" alt="iPhone chat with a paperclip to the left of the input field and an arrow to the right" caption="Tap the arrow to send text. Pick a photo with the paperclip and sending starts right away." />
  <ClientShot screen="ios-attachment" alt="Gulls and tides picture card with Retry Receipt, View image and Save to folder" caption="This phone has the picture. You can save it before the receipt is confirmed." />
</div>

## Save a copy on your device {#save}

Wait for the download to finish and use the controls on the attachment card. Only open files you trust.

| Device | Save a copy | Clear temporary files by hand |
| --- | --- | --- |
| iPhone and iPad | Save to folder | Me → Attachment cache |
| Mac | Save to… | Account Settings → Attachment cache |
| Windows | Save → Choose folder. For a file you sent, look under … if needed | System settings → Attachment cache |
| Android | Save as… | Me → Storage & cache |

**Wait for Chirp to confirm the save before you clear the cache or leave.** Clearing the cache stops transfers and removes access to the temporary files in those messages. It leaves saved copies alone. Room encryption no longer protects those copies. Consider who can access the folder you choose.

## Why do I see a preview before the file arrives? {#transfer}

The preview and name arrive with the message. The original uploads separately. The **15-minute window** starts when the server reserves space for the file. It includes the upload and everyone’s downloads. Pausing, retrying or completing the upload doesn’t restart the clock.

| What you see | What to do |
| --- | --- |
| Waiting for upload or a slow transfer | Stay in the room. On a poor connection, Chirp may slow or pause files to give voice priority |
| You paused a download | Select **Resume download** |
| You paused an upload on Windows | Select **Resume upload** |
| An upload failed | Check your connection. Select **Retry upload** if it’s available |
| A download stopped | Check your connection. If the file card offers a retry, choose **Resume download** on Apple devices, **Retry download** on Windows or **Try again now** on Android |
| You missed a file because your cache was full | Save the other files you need before clearing the cache. Ask the sender to check who’s in the room before resending |
| Receipt pending | Save the local copy. **Retry Receipt** or **Resend receipt** sends just the acknowledgment |
| A skipped recipient | Ask whether they need another copy. Leaving, losing a connection or running out of time can count as skipped. Even a receipt only tells you the device acknowledged the file. It doesn’t tell you the person opened it |
| Server copy expired | If the file still opens locally, save it now. Otherwise ask the sender to check the current members before sharing it again |

Canceling can’t recall a name, preview or key already delivered. See [how file delivery works](/en/reference/attachments) for why a transfer may end before the 15 minutes are up.

## What does Ready 1/2 mean in the key rotation panel? {#rotation}

**Can’t see the key while typing on a phone or tablet?** Hide the keyboard first.

- **Mac, iPhone and iPad** — Select the ring with a key to open **Encryption and key rotation**. On Mac, look to the right of the member heading. On iPhone or iPad, look at the top right of the call.
- **Android** — Select the key at the top right for **Encryption status**.
- **Windows** — Select the padlock labeled **Call encryption details**.

With the same members, the server usually schedules a key change every 60 seconds. This happens automatically and your chat stays in place.

<ClientShot screen="mac-rotation" alt="Mac key rotation panel showing round 2 on this device, one of two ready and zero confirmed" caption="One of two devices has reported ready. The server hasn’t received either final confirmation yet. This device is still on round 2." />

In this Mac example, **Ready** and **Confirmed** track preparation for the next keys. Look at **This device’s keys** for the round in use. The count starts over at 1 when membership changes. To check which devices have verified each other, open the [security banner](/en/guide/rooms-and-friends#pairs).

[Audio settings](/en/guide/audio-and-profile) · [How a call continues through a key change](/en/reference/e2ee-v6#rotation)
