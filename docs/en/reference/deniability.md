---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2027-01-01T01:58:24+08:00'
description: "Can someone outside a room prove who wrote a message? Follow a chat, a voice packet and a photo to see what device authentication establishes."
---

# Message origin and deniability

You write “See you at ten.” On iPhone, Pip taps the bubble to check the sending device in the [message details](/en/guide/chat#open). Pip returns to the chat and takes a screenshot of the message before leaving. The next day Pip shows the screenshot to a friend who missed the call.

The screenshot shows the text. It leaves out the authentication tag the devices use to check the message. Even if the friend also had that tag, could it prove you wrote the message the way a signature on a document might?

**The message tag alone cannot establish that.** Pip’s device can check the tag addressed to it because it also holds the key needed to compute that tag. This distinction is where message deniability starts in Chirp.

<DeniabilityDiagram />

## One message, three perspectives {#people}

| Who’s looking? | What they can check |
| --- | --- |
| You | Your device checks the roster and round, encrypts the body once, then calculates separate tags for Pip and Sal |
| Pip | The room event identifies the sending device by the ID it got when it joined. Pip’s device checks the roster position, its own tag and the next expected sequence number. Sal can read the body but lacks the directional key you share with Pip |
| Pip’s friend outside the room | They may see screenshots and files you share. Even with the extra material needed to check Pip’s tag, the tag alone cannot tell them whether your device or Pip’s computed it |

**A voice frame has no separate tag for each listener.** In a round, subscribers receive the same encrypted payload. Every group member can derive the key for the speaker’s direction. The app checks the track, entry ID, active round and permit too. A frame tag alone cannot identify the person behind the microphone. [Voice frames](/en/reference/e2ee-v6#per-frame-voice) · [Chat tags](/en/reference/e2ee-v6#chat)

## What actually gets signed? {#signatures}

Someone encountering a device certificate later needs to check who issued it. Chat has a different audience. The devices receiving a message need to check it during that conversation.

| Record | What you can check |
| --- | --- |
| [Site delegation and manifest](/en/reference/identity-and-pki#site) | Which generation of online key the site root authorized. The server signature inside TLS covers the handshake. Later messages fall outside it |
| [Device certificate](/en/reference/identity-and-pki#device-keys) | Which account root or parent device issued it. A certificate can predate approval and tells you nothing about the time of sign-in |
| [Device status and revocation](/en/reference/identity-and-pki#directory) | The site’s online signature covers a challenge and the device status. Revocation by the owner has a separate signed statement. An administrator ban has no such statement from the owner |
| [Group setup](/en/reference/e2ee-v6#group) | KeyPackage and GroupInfo have temporary signatures. The tree identifies an entry in this call. The long-term device key signs neither a separate certificate for each temporary leaf key nor each message |

Checking the GroupInfo inside a Welcome also requires access to the decrypted material. A single pairwise handshake cannot establish participation in every later round. A pair can keep its channel during the same call while the room creates fresh groups.

[Certificates, status and revocation](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go) · [Temporary signatures and message format](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs)

## What remains after a live check? {#live-checks}

- **Sign-in.** The device answers a challenge bound to this TLS tunnel. The site can compute the expected reply and check it at the time. A saved reply carries no long-term user signature. [Login transaction](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/login.go)
- **Friend verification and pairing.** The short code and tags serve that comparison. Both devices can calculate the tags. They cannot establish whether both people actually read the digits. Pairing your own phone also produces a signed child certificate. [Verification and pairing](/en/reference/identity-and-pki#sas)
- **Administration.** The site checks the session, permissions, request and limited-time challenge. A saved challenge alone cannot recreate all those checks or serve as the administrator’s signature on a document. [Why two requests are necessary](/en/reference/api#intent)
- **Photos and files.** `received` records one recipient’s report. `delivered` means the whole transfer has no pending recipients, even if some were skipped. Neither tells you that Pip opened the photo. [Understanding receipts](/en/reference/attachments#receipts)

## What about screenshots, recordings and logs? {#copies}

**Assume that someone in the room may save what you share.** People can record, take screenshots, save files or witness the conversation. An original photo may include its location. A signed document keeps its author’s signature. Who created the file and who forwarded it are separate questions.

The site may also associate sign-ins, entries, times and file recipients. [Diagnostic logs](/en/reference/chirplog#events) can provide further clues. Leaving, revoking a device or rotating keys cannot erase copies that someone else kept. [Who sees what](/en/reference/security#visibility)

## What do the tests cover? {#evidence}

| Test | Scope |
| --- | --- |
| [Three members in the shared core](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs#L1791) | Separates possession of candidate material from media activation and checks that each recipient verifies their own chat tag and sequence. No live audio track is involved |
| [Offline test with ten members and one round](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/deniability_test.go#L21) | Applies the same checks to two specific samples. The test retains private join state that production clients have no switch to export. Even if both samples pass, this cannot establish that all observers would find the records indistinguishable |

These tests do not reproduce every device, network event, recording or witness in a real call. See [checks and evidence](/en/reference/security-audit) for the scope of the runtime checks.
