---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2027-01-01T02:24:27+08:00'
description: "Follow a three-person call through group setup, key changes, late voice packets and chat. Explore the key tree and estimate extra bandwidth."
---

# End-to-end encryption in a room

You’re talking with two friends. A couple of voice packets arrive out of order and the call carries on. If the middle of three chat messages goes missing, why can’t the app just show the third one?

Voice has a playback deadline. Chat needs to stay in order. Chirp uses a different way of moving from one key to the next for each of them.

| In the room | On your device |
| --- | --- |
| [Say something](#per-frame-voice) | Each encoded Opus packet gets its own key. The speaker uploads one copy and LiveKit forwards it to subscribers |
| [Send a message](#chat) | Each sender has a message chain. The device encrypts the body once and adds a separate authentication tag for each recipient |
| [Share a photo or file](/en/reference/attachments#path) | A random file key travels in the encrypted description to the recipients at that moment. The original travels in chunks. The thumbnail uses a separate derived key |
| [Verify a friend](#reports) | Each device sends its own verification results in a separate encrypted report to each peer. The short code stays on the two devices doing the comparison |

[Group setup](#group) · [Key rotation](#rotation) · [Explore the tree](#binary-key-tree) · [Bandwidth](#bandwidth)

## Who gets the keys for this round? {#group}

The room can keep its name all year while the people in it come and go. **A round has a fixed list of devices and a freshly created group.** You cannot hear a call while waiting to join. Even if your app is preparing the next round, it still needs a decision confirming your admission.

1. **Check the list.** Devices check [certificates and current authorization](/en/reference/identity-and-pki#directory), remembered identities and permanent denials. Two authorized devices can meet for the first time. The Go server assembles the candidate list using entry IDs and each side’s eligibility to communicate.
2. **Connect each pair.** Three people make three pairs. Each pair without a usable channel exchanges three `pqKK` messages via Go. They use ML-KEM-1024, peer keys and temporary keys to establish a secret for each direction. A pair can reuse its channel in the same call while both entry IDs and full identities stay the same.
3. **Agree on the group.** Each device creates a fresh challenge and temporary signing key. The first device in entry ID order creates the group. Everyone else contributes a one-time KeyPackage. Pairs compare consent tags to check they saw the same proposal.
4. **Build locally.** The creator adds members using OpenMLS. Go relays the encrypted Welcome. Each device checks the group ID, cipher suite, tree position, entry IDs and temporary public keys, then derives the round material. Go coordinates the steps and stays outside the group.
5. **Wait for the decision.** After local checks and [recording new identities](/en/reference/identity-and-pki#sync), devices submit `ready`. Once Go sets `verify_ready`, each device checks incoming tags and individual reports, then submits `accept`. Go collects every confirmation, rechecks the roster and sends `switch` through `/room/events`. Each device checks the decision before activating the round. First-time entrants also need a media permit.

A candidate device may already hold new material at step 4. Canceling a candidate tells the clients to discard their preparation. It cannot recall copies already delivered to other devices.

::: details Implementation notes · Group context and directional tags

Chirp creates a fresh group for every round. The shared core uses `0x0022` (ML-KEM-1024, AES-256-GCM, SHA-384, ML-DSA-87). The BasicCredential identifies an entry. A solo group starts at epoch 0. A multi-member group adds the other members in one commit and reaches epoch 1. The round counter in the app is separate.

`C` means deterministic CBOR, `H` is SHA-384 and `M` takes the first 32 bytes of HMAC-SHA384. `||` joins raw bytes. `s` and `r` are sender and recipient entry IDs. `pair(s,r)` is their directional key.

```text
S = ["chirp-room-security-v1", sid, origin, room_id, session]
R = [[entry, account, device_id, cert_hash], ...]
T = [kind, base, roster_revision]
J = H(C(["chirp-voice-tree-v2", sid, origin, room_id,
         session, candidate_id, [[entry, device_id, cert_hash], ...]]))
B = H(C(["round", S, candidate_id, T, R, J]))

intent = H("chirp-room-security-v1/intent" || B
           || creator_entry || C(fingerprints) || C(offers))
confirmation = H("chirp-v6-confirmation" || intent || epoch_authenticator)
consent(s,r) = M(pair(s,r), "round_consent" || intent || s || r)
ready(s,r) = M(pair(s,r), "round_ready" || confirmation || s || r)
```

- `origin` and `room_id` use the original text. Session IDs, device IDs, entry IDs and digests use raw bytes. Decode the hexadecimal candidate ID to 32 bytes. `pqKK` uses the raw `session`.
- Only `rotate` includes the current round as `base` in `T`. Other kinds encode `null`. The target revision is the snapshot revision plus one for `first` and `add`, or the snapshot value for `rotate` and `rebuild`. Addition still requires a separate check against the actual base round.
- `fingerprints` contains digests of complete certificates in entry ID order. Each item of `offers` in the same order is `[entry, challenge, leaf_public_key, package_reference]`. The creator uses an empty byte string for the reference. `intent` doubles as the group ID. KeyPackages are limited to 32 KiB and Welcome to 256 KiB.
:::

[Pairwise handshake](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/security.rs) · [OpenMLS setup](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) · [Group requests](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/round.go) · [Apple room session](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/GroupSession.swift)

## Why is verification incomplete? {#reports}

Say you and Pip have verified each other and Sal joins. Only 1 of 3 pairs is complete. After you verify Sal, Pip and Sal still need to verify each other for the room to reach 3/3. [Try changing the pairs](/en/guide/rooms-and-friends#pairs) or [check the status labels on your platform](/en/guide/rooms-and-friends#status).

Each device reports only what it has recorded itself. Every pair needs **current, positive reports in both directions**. One explicit negative leaves a pair incomplete. A missing or expired report cannot establish verification either. Connecting, being alone, waiting for reports and conflicting reports have distinct states. A permit governs audio. Verification tells you whose identity still needs checking.

| When sent | What each peer receives | Size |
| --- | --- | ---: |
| Group `ready` | Verification report for the proposed roster | 26 B |
| Same-roster `accept` | Verification and audio supplement bound to the recipient’s new challenge | 35 B |
| Permit request | Verification report, starting with the first request | 42 B |
| Renewal with a permit | Audio state, send progress, this report’s sequence number and the highest audio report number verified from that peer | 37 B |

These sizes measure **encrypted packets**, not keys. Go sorts the packets by recipient, skipping the sender. An ordinary first request without a permit has `null` in each audio slot. A solo device sends two empty arrays, `[]`.

[Report format](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/reports.rs) · [Rotation supplement](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/reports/rotation.rs) · [Room state](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RoomSecurity.swift)

## Will the call stop after 60 seconds? {#rotation}

**Usually you can keep talking.** With the same members, Go starts preparing a new group about 12 seconds early. The target for starting final checks is 60 seconds. Once everyone is ready, devices still need to exchange fresh challenges, check reports and collect all confirmations. A slow network or someone leaving can still cause an audible pause.

<RoomSecurityAndRotationDiagram />

Routine rotation counts from **the last switch**. Recovery and the hard stop count from **creation of the round**. Each client also keeps its own clock from the start of local preparation. After a long setup, the recovery deadline at 90 seconds can arrive before the routine target. Someone joining can start a new round sooner. Someone leaving requires a rebuild for the remaining members.

### The first permit in a new round {#permit}

A permit lasts up to three seconds and normally renews every second. On a scheduled rotation with the same roster, the switch can carry a first permit to save a round trip. Go includes it only if at least one whole millisecond remains. The receiving device checks the previous round, roster, identities, uninterrupted authorization and old permit. For an immediate handoff, the shared core needs **more than 1,000 whole milliseconds** left on the new permit by its own clock.

A late permit can be unusable even when the switch is valid. A recovery round still exchanges supplemental reports but carries no first permit. The client then needs an ordinary permit before sending new audio.

| At the switch | What can still happen in the old round? |
| --- | --- |
| Same members or a new arrival | Sending stops on local switch. Existing members may receive late audio from the immediately preceding round for up to one second. An earlier permit, authorization or hard deadline cuts this short |
| Departure, revocation or a changed identity | The affected round has no such grace period |
| Chat and files | No late chat from the old round. Messages already on screen remain. An eligible original recipient can finish transferring the same file ciphertext before it expires |

[Scheduler](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/schedule.go) · [Switch decision](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go) · [First permit](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/rotation.go) · [Client checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/session.rs) · [Read the counter](/en/guide/chat#rotation)

## Voice changes keys inside a round too {#dual-scale-ratchet}

A rotation refreshes material for the whole roster. Within each round, each sender has a voice key tree and a separate chat chain. In a three-person room, your device maintains one send tree and two receive trees. Resubscribing to the same member’s track does not reset the count.

::: details Implementation notes · Group and pairwise keys

`Export` obtains 32 bytes from this round’s OpenMLS group. `K` is HKDF-SHA384 with arguments in the order salt, input key material, context and output length.

```text
voice(s) = Export("chirp-v6-voice-tree-v1", confirmation || s)
root(s)  = K(confirmation, voice(s), "chirp-voice-init-v1" || s, 32)
chain(s) = Export("chirp-v6-chat-chain", s)

auth   = Export("chirp-v6-chat-auth", confirmation)
audio  = Export("chirp-v6-audio-status-v2", confirmation)
mac(s,r) = K(auth, pair(s,r),
             "chirp-v6-chat-mac" || confirmation || s || r, 32)
status(s,r) = K(audio, pair(s,r),
                "chirp-v6-audio-direction-v2" || confirmation || s || r, 32)
```

All group members can derive each sender’s voice material and initial chat chain key. Computing a recipient’s chat tag or audio status key also requires the corresponding directional key. Verification and rotation use `chirp-room-security-v1/trust` and `chirp-voice-tree-v2/rotate`. The voice profile is `chirp-voice-tree-v2` while its export label remains `chirp-v6-voice-tree-v1`.
:::

### Why keep just a handful of keys? {#binary-key-tree}

One tree covers frame numbers 0 through 65,535. Each split assigns half the range to each child. After 16 splits you reach one leaf, the 32-byte key for that frame. Choose a frame below to see the first eight positions up close.

<KeyHierarchyAndRotation />

Assigning a frame number spends its position, even if sending fails. Once the sender assigns frame number 65,535, all 65,536 numbers are spent. That direction must wait for a new round. The implementation clears split parents, spent leaves and temporary paths on this device. Each recipient manages its own state.

::: details Implementation notes · Splitting a node

`h` is the node height, starting at 16 for the root. `base` is the lower bound of the range. The integers are unsigned and big-endian. Each child gets half of the 64-byte output.

```text
info = "chirp-voice-split-v1" || s || U8(16 - h) || U32(base)
left || right = K(confirmation, parent_key, info, 64)
```
:::

[Tree and late window](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tree.rs) · [Key storage](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/secret.rs)

## From microphone to headphones {#per-frame-voice}

Start with a 100-byte Opus packet. Keep the first byte, the TOC, and encrypt the next 99 bytes with AES-256-GCM. Add a 16-byte tag, a two-byte frame number and a 12-byte random nonce. The protected payload is **130 bytes**. The TOC is authenticated too.

```text
wire = TOC || ciphertext
       || tag[16] || index[2]
       || nonce[12]
AAD  = "chirp-voice-frame-v1"
       || confirmation || s
       || TOC || index || nonce
```

The receiver also checks the track’s entry ID, binding and source round. After authentication and before handing a packet to the decoder, it checks the receipt again with `chirp_voice_valid_source`. If the permit has expired, even a packet that just decrypted successfully cannot proceed. [Two layers of media protection](/en/reference/architecture#media-dtls-pq)

### Frame 12 arrives before frame 11 {#late}

1. The last frame was 10. Frame 12 authenticates first. The receiver records a gap at 11 and moves its next position to 13.
2. Frame 11 arrives 80 milliseconds later. If the round and permit are still valid, the receiver checks it with the saved key, then clears that key on success. Another copy of 12 gets dropped.
3. Only gaps in the most recent 32 positions are eligible. A gap expires 500 milliseconds after it was first skipped, or sooner if it falls outside the window. You cannot add this window to the one-second rotation grace period.

While listening is paused, a device can still learn how far the sender has progressed from encrypted audio status in a permit response. It verifies the update before advancing the tree. If neither later audio nor progress arrives, the device may not yet know there is a gap. Its timer has not started.

[Frame format](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/frame.rs) · [Progress reports](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/progress.rs) · [Delivery receipts](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/Sources/ChirpMLS/Voice.swift)

## Why can’t chat skip a message? {#chat}

You send “I’m home,” a photo and “See you tomorrow” in the same round. On your chain they’re numbered 0, 1 and 2. Once your friend’s device has verified the photo description at 1, it can open 2 even if the photo is still downloading. Other people’s replies use their own chains.

**A device expecting 1 rejects 2 if it arrives first.** It won’t hold 2 for later. On the receiving Apple device, this [validation failure in the current round](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/GroupSession.swift) [ends the call and clears the current chat](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/CallController.swift).

If you’re the sender, you’re still in the room and you’re unsure whether the message went through, [check with your friends before sending it again](/en/guide/chat#send-status).

Each step derives a new chain key and a message key. The header binds the version, confirmation digest, sender’s entry ID, sequence and type. The body is encrypted once. The sender appends a one-byte roster position and a 32-byte tag for each recipient. For two friends these fields total 66 bytes.

The receiver checks the event source, position, tag, next sequence and message body before advancing. The sender advances as soon as the packet is sealed. A disconnect cannot rewind the chain for a second use of the same key. If the last message disappears and no further messages arrive, the sequence alone cannot tell you.

[Message format](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) · [File description and original](/en/reference/attachments#format) · [Attributing voice and chat](/en/reference/deniability)

## How much extra bandwidth does this use? {#bandwidth}

<AudioPipelineDiagram />

One packet every 10 milliseconds gives 100 packets per second only with continuous transmission. Apple adds that preference only when the negotiated limits allow it and the packet time is unspecified. Use actual packet counts to estimate your own traffic.

Permit messages add more. With five people and complete reports in both directions, the audio array takes `1 + 4 × (2 + 37) = 157` bytes. The verification array takes `1 + 4 × (2 + 42) = 177` bytes. With one full request and reply per second, those two arrays alone cost about 2.4 MB per device per hour.

[Apple negotiation](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/LiveKitSupport/AdmittedSignal.swift) · [Permits and reports](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/reports.go) · [Protection and incident response](/en/reference/security)
