---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2027-01-02T05:05:00+08:00'
description: "Inside Chirp V6 room E2EE: pure post-quantum OpenMLS 0x0022 group setup, dual-clock 60-second seamless rotation, 16-level binary voice key tree, per-frame encryption and strict-order chat chains."
---

# End-to-end encryption in a room

In live voice over UDP, a packet or two arriving out of order barely registers to the human ear. Yet if the middle message of three chat lines disappears, Chirp flatly refuses to skip ahead and render the third.

The engineering divide is simple: **voice chases a millisecond playback deadline, whereas chat defends strict, gap-free transcript integrity.** Inside the same post-quantum room round, Chirp V6 therefore drives voice and chat with two purpose-built forward-secret ratchets.

| In the room | On your device |
| --- | --- |
| [Say something](#per-frame-voice) | Each encoded Opus frame derives its own key from a 16-level binary tree. The speaker uploads one ciphertext stream and LiveKit fans it out to subscribers |
| [Send a message](#chat) | Each sender advances an independent, strict-order message chain. The body is encrypted once and tagged separately for every recipient |
| [Share a photo or file](/en/reference/attachments#path) | A fresh random file key travels inside the encrypted description to the current roster. The original travels in chunks over HTTPS, and any thumbnail uses a derived subkey |
| [Verify a friend](#reports) | Each device encrypts its own verification state separately for every peer. The short code never leaves the two devices performing the comparison |

[Group setup](#group) · [Key rotation](#rotation) · [Explore the tree](#binary-key-tree) · [Bandwidth](#bandwidth)

## Who gets the keys for this round? {#group}

A room can keep the same friendly name all year while its roster turns over continuously. Cryptographically, **every round binds an immutable device roster to a freshly created OpenMLS group.** Waiting devices cannot hear ongoing traffic; even while the next round is being assembled for you, keys stay inactive until the server issues `switch` and your device validates the transition.

1. **Verify roster eligibility.** Devices cross-check [certificates and live signed authorization](/en/reference/identity-and-pki#directory), locally pinned identities and permanent denials. Two authorized devices meeting for the first time remain eligible; the Go server builds the candidate roster from entry IDs and mutual eligibility.
2. **Establish pairwise post-quantum channels.** Three devices form three pairs. Any pair lacking a reusable channel runs a three-message `pqKK` exchange through Go, combining ML-KEM-1024, peer identity keys and ephemeral keys into directional secrets. Within the same call, a pair reuses its channel across rounds as long as both entry IDs and full identities remain unchanged.
3. **Commit to the group proposal.** Each device generates a fresh challenge and ephemeral signing key. Ordered by entry ID, the first device creates the group while every other member supplies a one-time KeyPackage. Pairs cross-check consent tags so the server cannot split views of the proposal.
4. **Assemble OpenMLS locally.** The creator commits all additions in one step and Go relays the encrypted Welcome. Every peer validates the group ID, cipher suite, ratchet-tree position, entry IDs and ephemeral public keys before exporting round secrets. Go sequences the protocol while remaining cryptographically outside the group.
5. **Confirm and activate on `switch`.** After local verification passes and [new identities are pinned](/en/reference/identity-and-pki#sync), each device submits `ready`. Once Go opens `verify_ready`, devices validate incoming ready tags and per-peer reports, then submit `accept`. Go collects every confirmation, rechecks the roster and emits `switch` over `/room/events`. Devices activate the round only after verifying that decision; first-time entrants also require an initial media permit.

Note that a candidate device can already hold derived round material by step 4. Canceling a candidate instructs honest clients to wipe their staged state, but no protocol can remotely erase copies already delivered to another endpoint’s memory.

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

Picture two mutually verified members joined by a newcomer. Three devices form three pairwise relationships, and only 1 of 3 is complete. Even after you verify the newcomer, the room stays at 2/3 until the other existing member verifies the newcomer as well. [Explore how pair counts scale](/en/guide/rooms-and-friends#pairs) or [check the status labels on your platform](/en/guide/rooms-and-friends#status).

Every device reports strictly its own local verification state, and every pair requires **fresh, positive reports in both directions**. A single explicit negative, missing report or expired report leaves that pair incomplete; connecting, being alone, waiting for reports and conflicting reports each map to distinct states. Media permits govern whether audio can flow right now, while verification state signals which peer identities still await confirmation.

| When sent | What each peer receives | Size |
| --- | --- | ---: |
| Group `ready` | Verification report for the proposed roster | 26 B |
| Same-roster `accept` | Verification and audio supplement bound to the recipient’s new challenge | 35 B |
| Permit request | Verification report, starting with the first request | 42 B |
| Renewal with a permit | Audio state, send progress, this report’s sequence number and the highest audio report number verified from that peer | 37 B |

These figures measure **encrypted packet payloads**, excluding keys. Go sorts each participant’s ciphertext array by recipient and omits the sender. An initial ordinary request without an existing permit places `null` in every audio slot; a solo device sends two empty arrays, `[]`.

[Report format](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/reports.rs) · [Rotation supplement](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/reports/rotation.rs) · [Room state](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RoomSecurity.swift)

## Will the call stop after 60 seconds? {#rotation}

**Under normal conditions, you won’t miss a syllable.** Waiting until old keys expire before negotiating replacements would let any network hiccup swallow half a sentence. Instead, Chirp stages the next OpenMLS group roughly 12 seconds early—like a relay runner accelerating inside the exchange zone to pass the baton at full speed (delivering the initial media permit alongside `switch`). The moment someone leaves, however, that old baton is snapped immediately with zero grace (0 ms). Second 60 marks the target to kick off final checks; because peers still exchange fresh challenges, verify reports and gather confirmations, severe packet loss or a member departure can still produce a brief audible pause.

<RoomSecurityAndRotationDiagram />

This **dual-clock scheduler** tracks two distinct origins: routine 60-second rotation counts from **the last switch**, whereas recovery scheduling and the hard deadline count from **round creation**, with each client also running an independent clock from local preparation start. If setup drags out, the 90-second recovery clock can fire before the routine target. A newcomer triggers an earlier rotation, while a departure forces an immediate rebuild for the remaining roster.

### The first permit in a new round {#permit}

Media permits live for at most three seconds and normally renew every second. On a scheduled same-roster rotation, Go can piggyback the new round’s first permit directly on `switch` to eliminate an extra round trip—provided at least one whole millisecond remains. The receiving device validates the prior round, roster, identities, uninterrupted authorization and prior permit, and the shared core requires **more than 1,000 whole milliseconds** left on the new permit by its own clock before permitting a zero-gap handoff.

Even if a delayed piggybacked permit misses that threshold, the `switch` decision itself can still stand. Recovery rounds exchange supplemental reports too, but omit the first permit, requiring the client to request a standard permit before resuming voice transmission.

| At the switch | What can still happen in the old round? |
| --- | --- |
| Same members or a new arrival | Sending stops on local switch. Existing members may receive late audio from the immediately preceding round for up to one second, cut short by any earlier permit, authorization, hard deadline or the active-round deadline frozen when the receipt was issued; any permit shortening after issue permanently caps already-issued send and receive receipts (each binding retains up to the latest 32 shortenings and rejects evicted older receipts early), so later renewals can never restore lost time (a fresh late frame arriving within a still-valid grace window gets its own receipt) |
| Departure, revocation or a changed identity | Zero grace period (0 ms) on the affected round |
| Chat and files | No late chat from the old round; messages already rendered remain. An eligible original recipient can finish transferring the same file ciphertext before it expires |

[Scheduler](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/schedule.go) · [Switch decision](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go) · [First permit](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/rotation.go) · [Client checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/session.rs) · [Receipt deadline proofs](/en/reference/formal-verification#findings) · [Read the counter](/en/guide/chat#rotation)

## Voice changes keys inside a round too {#dual-scale-ratchet}

While 60-second rotations deliver coarse-grained post-compromise security (PCS) across the room, Chirp nests a second, fine-grained ratchet inside every round: each sender drives an independent voice key tree and a separate chat message chain. In a three-person room, your device runs one send tree and two receive trees, and resubscribing to a peer’s audio track never resets its frame counter.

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

A classic chain ratchet behaves like a one-way row of dominoes: jumping ahead over a missing packet forces you to topple every intermediate key at once. Chirp’s **16-level binary key tree** works instead like a tear-and-burn one-time codebook spanning frame numbers 0 through 65,535. Every split halves the interval between left and right children until 16 splits reach a single 32-byte leaf key. Each split parent is zeroized in place, keeping an `O(log N)` memory frontier of at most 17 seed nodes—effortlessly absorbing UDP reordering without leaving historical derivation trails for forensic recovery. Select different frame indices below to inspect the first eight slots up close.

<KeyHierarchyAndRotation />

Assigning a frame number permanently spends its leaf slot, even if transmission fails. Once frame 65,535 is issued (exhausting all 65,536 frame indices in the round), that direction must wait for the next rotation. The implementation zeroes split parents, spent leaves and temporary paths locally; every receiver maintains its own independent frontier.

::: details Implementation notes · Splitting a node

`h` is the node height, starting at 16 for the root. `base` is the lower bound of the range. The integers are unsigned and big-endian. Each child gets half of the 64-byte output.

```text
info = "chirp-voice-split-v1" || s || U8(16 - h) || U32(base)
left || right = K(confirmation, parent_key, info, 64)
```
:::

[Tree and late window](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tree.rs) · [Key storage](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/secret.rs)

## From microphone to headphones {#per-frame-voice}

Take a 100-byte encoded Opus packet: the first byte (the TOC) stays in the clear for framing metadata, while the remaining 99 bytes are encrypted under that frame’s leaf key with AES-256-GCM. Appending the 16-byte authentication tag, 2-byte frame index and 12-byte random nonce yields a **130-byte** protected payload. The TOC byte is bound into the AAD and authenticated against tampering.

```text
wire = TOC || ciphertext
       || tag[16] || index[2]
       || nonce[12]
AAD  = "chirp-voice-frame-v1"
       || confirmation || s
       || TOC || index || nonce
```

The receiver verifies the track’s entry ID, context binding and source round, and rechecks binding generation, source limits and the active-round deadline before committing the receive tree so unbinding or expiry during the final clock sample never consumes a valid leaf prematurely. Even after decryption succeeds, it performs a final gate check via `chirp_voice_valid_source` right before feeding the decoder—if the media permit, the active-round limit frozen at receipt issue or any earlier shortening recorded since issue has expired, the frame is still blocked from playback. [Two layers of media protection](/en/reference/architecture#media-dtls-pq) · [Voice ratchet and pre-commit proofs](/en/reference/formal-verification#phase-3)

### Frame 12 arrives before frame 11 {#late}

1. The last authenticated frame was 10. Frame 12 arrives early and verifies cleanly; the receiver advances its frontier to 13 while retaining only leaf 11 as an explicit gap.
2. Frame 11 arrives 80 milliseconds later. As long as the round and permit remain valid, the receiver decrypts it with the saved leaf and immediately zeroes that leaf on success. Any duplicate copy of 12 is dropped on sight.
3. Only gaps within the most recent 32 positions stay eligible. Each gap expires 500 milliseconds after it was first skipped, or earlier if it slides past the 32-frame window. This 500-millisecond late window never stacks on top of the one-second rotation grace period.

Even when listening is paused, the client learns how far a sender has progressed from encrypted audio-status reports carried in permit replies, validating the update before advancing and pruning its receive tree. If neither subsequent audio nor a progress report arrives, the receiver has not yet observed a gap and the 500-millisecond timer has not started.

[Frame format](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/frame.rs) · [Progress reports](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/progress.rs) · [Delivery receipts](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/Sources/ChirpMLS/Voice.swift)

## Why can’t chat skip a message? {#chat}

Suppose you send “I’m home,” a photo and “See you tomorrow” within the same round—numbered 0, 1 and 2 on your sender chain. Once a peer validates the photo descriptor at index 1, it can open index 2 immediately even while the full image is still downloading; replies from other members advance on their own separate chains.

**A device expecting sequence 1 rejects sequence 2 outright rather than buffering it.** That zero-tolerance rule prevents silent message drops or selective server censorship; on receiving Apple devices, this [validation failure in the current round](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/GroupSession.swift) immediately [ends the call and clears the current chat](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/CallController.swift).

If you are the sender, remain in the room and aren’t sure whether a message landed, [confirm with your peers before resending](/en/guide/chat#send-status).

Each chain step derives the next chain key and a one-time message key, with a header binding protocol version, confirmation digest, sender entry ID, sequence number and message type. The sender encrypts the body once and appends a 1-byte roster slot plus a 32-byte per-recipient symmetric MAC for each peer—adding 66 bytes total for two recipients.

The receiver verifies event origin, its own roster slot and MAC, the exact next sequence number and the ciphertext before ratcheting forward. The sender ratchets the moment the packet is sealed, so a disconnect can never rewind the chain to reuse a key. One inherent boundary remains: if the very last message of a round vanishes and no further message follows, sequence numbers alone cannot expose tail truncation.

[Message format](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) · [File description and original](/en/reference/attachments#format) · [Attributing voice and chat](/en/reference/deniability)

## How much extra bandwidth does this use? {#bandwidth}

<AudioPipelineDiagram />

A 10-millisecond ptime yields 100 packets per second only under continuous transmission. Apple advertises that preference only when negotiated limits allow it and the peer leaves packet time unspecified; estimate real usage from actual packet counts.

Permit renewals add a steady control baseline. In a five-person room with complete bidirectional reports, the audio array occupies `1 + 4 × (2 + 37) = 157` bytes and the verification array takes `1 + 4 × (2 + 42) = 177` bytes. At one full request and reply per second, those two arrays alone total roughly 2.4 MB per device per hour.

[Apple negotiation](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/LiveKitSupport/AdmittedSignal.swift) · [Permits and reports](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/reports.go) · [Protection and incident response](/en/reference/security)
