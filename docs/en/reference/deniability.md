---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "How cryptographic deniability works in Chirp V6: why per-recipient symmetric HMAC-SHA384 authenticates a message to live peers without creating a notarized proof for outsiders."
---

# Message origin and deniability

You write “See you at ten.” On iPhone, Pip taps the bubble to confirm the sending device in [message details](/en/guide/chat#open), then screenshots the chat before leaving. The next day Pip shows that screenshot to a friend who was never in the room.

A screenshot shows only pixels—no cryptographic proof at all. Even if Pip also exported the raw message payload and its authentication tag, could that outsider verify it the way one verifies a digitally signed contract and prove you wrote it?

**Not from the message tag alone.** A long-term asymmetric signature acts like a notarized thumbprint on an IOU—anyone who picks it up can wave it as irrefutable proof. Per-recipient symmetric `HMAC-SHA384`, by contrast, works like a shared passphrase exchanged face-to-face between you and Pip: Pip is 100% certain the message came from you (nobody outside the two of you can compute it), yet the moment Pip hands that code to an outsider, no third party can tell whether you wrote it or Pip forged it themselves to frame you. That symmetry is the foundation of message deniability in Chirp.

<DeniabilityDiagram />

## One message, three perspectives {#people}

| Who’s looking? | What they can check |
| --- | --- |
| You | Your device validates the active roster and round, encrypts the body once, then computes separate directional tags for Pip and Sal using each peer’s pairwise secret |
| Pip | The room event identifies your sending entry ID; Pip’s device checks its roster slot, its own tag and the next expected sequence number. Sal can decrypt the body but lacks the directional key you share with Pip, so Sal cannot forge a message to Pip in your name |
| Pip’s friend outside the room | They see only whatever screenshots or files are handed to them. Even if given the symmetric material required to verify Pip’s tag, the tag itself cannot distinguish whether your device or Pip’s generated it |

**Voice frames use a different attribution model—they carry no per-listener tags.** Within a round, every subscriber receives the exact same encrypted frame payload, and any group member can derive that speaker direction’s key tree. Apps therefore enforce track identity, entry ID, active round and live permit checks together; a lone frame tag cannot prove who sat behind the microphone. [Voice frames](/en/reference/e2ee-v6#per-frame-voice) · [Chat tags](/en/reference/e2ee-v6#chat)

## What actually gets signed? {#signatures}

Device certificates need transferable, third-party verifiability so any future peer can audit an issuance chain; live chat needs only real-time authentication for the devices currently in the room. Chirp deliberately separates long-term signed identity from deniable in-session traffic.

| Record | What you can check |
| --- | --- |
| [Site delegation and manifest](/en/reference/identity-and-pki#site) | Which generation of online key the site root authorized. The server signature inside TLS covers the handshake. Later messages fall outside it |
| [Device certificate](/en/reference/identity-and-pki#device-keys) | Which account root or parent device issued it. A certificate can predate approval and tells you nothing about the time of sign-in |
| [Device status and revocation](/en/reference/identity-and-pki#directory) | The site’s online signature covers a challenge and the device status. Revocation by the owner has a separate signed statement. An administrator ban has no such statement from the owner |
| [Group setup](/en/reference/e2ee-v6#group) | KeyPackage and GroupInfo have temporary signatures. The tree identifies an entry in this call. The long-term device key signs neither a separate certificate for each temporary leaf key nor each message |

Even inspecting GroupInfo inside a Welcome requires decrypting its enclosing group material first. Nor does a single pairwise `pqKK` handshake attest participation in later rounds: while an unchanged pair reuses its directional channel across a call, every round builds a fresh OpenMLS group from scratch.

[Certificates, status and revocation](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go) · [Temporary signatures and message format](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs)

## What remains after a live check? {#live-checks}

- **Sign-in.** The device answers a challenge bound to the active post-quantum TLS tunnel. The server recomputes the expected reply live, leaving no long-term asymmetric user signature on a saved response. [Login transaction](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/login.go)
- **Friend verification and pairing.** The short code and directional confirmation tags serve only that live exchange: both endpoints can compute the tags, and neither tag proves two humans actually read the digits aloud. Pairing a new device of your own does, however, mint a verifiable child certificate. [Verification and pairing](/en/reference/identity-and-pki#sas)
- **Administration.** The server verifies active login, admin privilege, specific payload and a time-bounded challenge together. Extracting a single challenge afterward cannot reconstruct those live checks or turn it into an administrator’s notarized signature on a document. [Why two requests are necessary](/en/reference/api#intent)
- **Photos and files.** `received` records one device’s report; `delivered` means no recipients remain pending, even if some were skipped. Neither proves Pip actually opened the image. [Understanding receipts](/en/reference/attachments#receipts)

## What about screenshots, recordings and logs? {#copies}

Cryptographic deniability prevents turning a chat packet into self-proving courtroom evidence—it cannot repeal physical reality. **Treat anything shared in a room as something a recipient could save.** People can screenshot, screen-record, place a voice recorder beside a speaker or save originals. EXIF GPS coordinates in a photo or an author’s existing signature on a PDF travel intact with the file; who authored a file and who forwarded it into a room are distinct questions.

Server logs can also correlate logins, room entries, timestamps and file recipient sets, and local [diagnostic logs](/en/reference/chirplog#events) can leave circumstantial traces. Leaving a room, revoking a device or rotating keys cannot erase copies someone already kept. [Who sees what](/en/reference/security#visibility)

## What do the tests cover? {#evidence}

| Test | Scope |
| --- | --- |
| [Three members in the shared core](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs#L1791) | Separates possession of candidate material from media activation and checks that each recipient verifies their own chat tag and sequence. No live audio track is involved |
| [Offline test with ten members and one round](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/deniability_test.go#L21) | Applies the same checks to two specific samples. The test retains private join state that production clients have no switch to export. Even if both samples pass, this cannot establish that all observers would find the records indistinguishable |

Candidly, these automated tests do not simulate every endpoint artifact, network timeline, audio recording or human witness in a real call. See [checks and evidence](/en/reference/security-audit) for what runtime integration tests actually verify.
