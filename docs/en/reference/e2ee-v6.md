---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: "Deep specification of Chirp V6 post-quantum E2EE: OpenMLS 0x0022, chirp-room-security-v1 encrypted trust reports, chirp-voice-tree-v2 seamless same-roster rotation, 16-level per-frame voice ratchet, bandwidth math, and comparison with Signal."
---

# V6 Post-Quantum E2EE

Chirp V6 encrypts all room content using **NIST-standardized post-quantum primitives ([ML-KEM-1024](https://csrc.nist.gov/pubs/fips/203/final) and [ML-DSA-87](https://csrc.nist.gov/pubs/fips/204/final))** paired with **256-bit symmetric cryptography ([AES-256-GCM](https://datatracker.ietf.org/doc/html/rfc5116), SHA-384, [HKDF-SHA384](https://datatracker.ietf.org/doc/html/rfc5869), and HMAC-SHA384)**. Two recent protocol milestones round out the design for real-time small-group voice rooms:

- **`chirp-room-security-v1`**: Replaces pre-call friend-add gates with blind-relayed, fixed-length encrypted verification reports—letting eligible members enter end-to-end encrypted rooms immediately while transparently surfacing Restricted vs. Fully Verified status.
- **`chirp-voice-tree-v2`**: Keeps fresh independent [OpenMLS (RFC 9420)](https://datatracker.ietf.org/doc/html/rfc9420) group creation every ~60 seconds and per-frame binary voice key trees, while making routine same-roster rotations completely seamless for both audio and UI indicators.

::: info Three Independent Post-Quantum Layers
Chirp V6 separates post-quantum protection into three orthogonal layers:
1. **Inner Control Tunnel (Client ↔ Go)**: Pure post-quantum TLS 1.3 pinned strictly to `ML-KEM-1024 + ML-DSA-87` with zero classical fallback.
2. **WebRTC Media Transport Hop (Client ↔ LiveKit `1.14.1`)**: `7882/UDP` prefers **DTLS 1.3 + `X25519MLKEM768`** hybrid key agreement (with `X25519` fallback), detailed in [WebRTC Media Transport & Hybrid PQ DTLS 1.3](/en/reference/architecture#media-dtls-pq).
3. **End-to-End Room Content (Peer ↔ Peer)**: Provided by **OpenMLS `0x0022` + `pqKK` + the 16-level binary voice tree** documented on this page—completely decoupled from DTLS group selection, so voice, chat, and attachments stay pure-PQ end-to-end encrypted regardless of transport fallback.
:::

## Four Encrypted Content Types

| Content | Cipher & Key Source | Transport Path | Receiver Verification Checks |
| --- | --- | --- | --- |
| **Real-time Voice** | One 16-level binary key tree (65,536 leaves) per speaker; **fresh 32B AES-256-GCM leaf key per frame** | Client ↔ LiveKit `7882/UDP` (1B [Opus](https://datatracker.ietf.org/doc/html/rfc6716) TOC stays visible and AAD-authenticated) | Track binding, unique round match, `chirp_voice_valid_source` deadline, non-replay frame index, 115B AAD, 16B GCM tag |
| **Room Text** | Per-sender one-way HKDF-SHA384 chain (**unique key per message**) + **per-recipient 32B HMAC-SHA384** | Relayed by Go inside `/room/group/chat` | Sender match, round confirmation, strict sequence, recipient-specific MAC, GCM tag |
| **Image Thumbnails** | Independent 32B key derived via HKDF-SHA384 from the random 32B file key (AES-256-GCM, ≤ 6 KiB) | Carried inside the type-`1` chat file descriptor | Full chat verification + dedicated thumbnail GCM check (AAD binds `"thumbnail"`) |
| **Files & Originals** | Fresh random 32B AES-256-GCM key per file, encrypted in `256 KiB` plaintext records | Key & full ciphertext SHA-384 ride in type-`1` chat; `1 MiB` ciphertext chunks use ticketed outer HTTPS | Fixed reservation roster digest, per-chunk SHA-384, full ciphertext SHA-384, every record’s 16B GCM tag |

## Room Security Levels & Seamless Rotation

<RoomSecurityAndRotationDiagram />

## Dual-Scale Key Hierarchy & Ratcheting {#dual-scale-ratchet}

<KeyHierarchyAndRotation />

## From `pqKK` to OpenMLS `0x0022`: Exact Formulas

Let `C(x)` denote deterministic CBOR encoding, `H(x)` SHA-384 (48 bytes), `M(k, m)` the **first 32 bytes** of HMAC-SHA384, `K(salt, ikm, info, n)` HKDF-SHA384 producing `n` bytes, `Export(label, context)` an OpenMLS 32-byte exporter, and `||` raw byte concatenation (integers are big-endian unsigned).

### 1. Pairwise `pqKK` Channels & Round Binding

Whenever a pair of devices in a room lacks a reusable pairwise channel for the current visit, the lexicographically smaller device ID initiates a 3-flight **`pqKK`** handshake (ML-KEM-1024 combining verified long-term peer keys and ephemeral keys, bound to 32B `session`, site, both `entry_id`s, and full cert hashes) yielding directional secrets `pair(s, r)` and `pair(r, s)`. Routine same-roster rotations reuse established `pqKK` channels rather than repeating 45 handshakes every minute.

Every candidate round builds a brand-new independent OpenMLS group pinned to post-quantum draft suite **`0x0022`** (`ML-KEM-1024 + AES-256-GCM + SHA-384 + ML-DSA-87`, **zero classical fallback**). Members are sorted by `entry_id` ascending (first entry creates the group; solo rooms stay at `epoch = 0`, multi-member rooms advance to `epoch = 1` via one Add commit):

```text
S            = ["chirp-room-security-v1", sid, origin, room_id, session]
R            = [[entry, account, device_id, verified_cert_hash], ...]
T            = [kind, base, roster_revision]
               // base is active round only for kind="rotate"; null for first / add / rebuild
               // first / add use roster_revision + 1; rotate / rebuild use roster_revision
J            = H(C(["chirp-voice-tree-v2", sid, origin, room_id, session,
                    candidate_id, [[entry, device_id, verified_cert_hash], ...]]))
B            = H(C(["round", S, candidate_id, T, R, J]))
intent       = H("chirp-room-security-v1/intent" || B || creator_entry || C(fingerprints) || C(offers))
               // intent is also the OpenMLS Group ID
confirmation = H("chirp-v6-confirmation" || intent || epoch_authenticator)
consent(s,r) = M(pair(s,r), "round_consent" || intent || s || r)
ready(s,r)   = M(pair(s,r), "round_ready"   || confirmation || s || r)
```

Each offer encodes `[entry, challenge(32B), ephemeral_leaf_pk, package_reference]` (empty ref for creator). Non-creator KeyPackages cap at `32 KiB` and `120s` lifetime; creator Welcome caps at `256 KiB`. Every peer verifies all inbound `ready(s, r)` tags and candidate trust boxes before submitting `accept`, then waits for ordered `switch` on `/room/events`.

### 2. Per-Round Key Derivation Table

Let `s` be the 32B sender entry ID, `r` the 32B receiver entry ID, and `C` the 48B round `confirmation`:

```text
// 1. Voice tree root (every group member derives sender s's direction for blind SFU fan-out)
material(s)    = Export("chirp-v6-voice-tree-v1", C || s)
root(s)        = K(C, material(s), "chirp-voice-init-v1" || s, 32)

// 2. Per-sender chat chain (shared by text and type-1 file descriptors)
chain_0(s)     = Export("chirp-v6-chat-chain", s)
next || msg    = K("", chain_i, "chirp-v6-chat-step", 64)   // next(32B), msgKey(32B)

// 3. Per-recipient symmetric chat MAC key (held only by s and r)
auth           = Export("chirp-v6-chat-auth", C)
macKey(s,r)    = K(auth, pair(s,r), "chirp-v6-chat-mac" || C || s || r, 32)

// 4. Per-direction audio status & progress key (37B audio_boxes)
statusSalt     = Export("chirp-v6-audio-status-v2", C)
status(s,r)    = K(statusSalt, pair(s,r), "chirp-v6-audio-direction-v2" || C || s || r, 32)

// 5. Per-direction encrypted verification report & seamless rotation keys (26B / 42B / 35B)
readyKey(s,r)  = K(C, pair(s,r), "chirp-room-security-v1/ready"  || C || s || r, 32)
trustKey(s,r)  = K(C, pair(s,r), "chirp-room-security-v1/trust"  || C || s || r, 32)
rotateKey(s,r) = K(C, pair(s,r), "chirp-room-security-v1/rotate" || C || s || r, 32)
```

## Fixed-Length Encrypted Verification Reports (`chirp-room-security-v1`)

To show accurate room-wide verification progress across all `N(N-1)/2` pairs **without exposing who verified whom to the server**, peers exchange fixed-length AES-256-GCM boxes blindly relayed by Go:

| Stage & Field | Size / Peer | Plaintext & Freshness Binding | Purpose |
| --- | ---: | --- | --- |
| **Candidate `ready` (`trust_boxes`)** | **`26 B`** | `U64(row_rev) \|\| U16(mask)` + 16B GCM tag (zero nonce) | Declares the sender’s verification bitmask (`bit i` → `R[i]`, self & unused bits zero) before activation |
| **Active `permit` (`trust_boxes`)** | **`42 B`** | `U64(seq) \|\| GCM(U64(row_rev) \|\| U16(mask) \|\| U64(echo))` + 16B tag | Exchanged alongside 1s media permits (independent of 37B `audio_boxes`) with monotone `seq` and echo freshness |
| **Same-roster `accept` / `switch` (`rotate_boxes`)** | **`35 B`** | `GCM(U64(row_rev) \|\| U16(mask) \|\| U8(audio_state) \|\| U64(base_audio_seq))` + 16B tag (AAD binds ordered challenges `Q`) | Carries trust bitmask, mic/deafen state, and previous-round audio sequence atomically into `switch` so UI badges stay steady |

**Room Security Levels**:
- **Fully Verified (Green)** appears only when all `N(N-1)/2` pairs hold fresh, authenticated, bidirectional reports with matching verification bits (solo rooms omit a `0/0` counter).
- Otherwise the room shows **Security Level Restricted (Amber)**—still fully end-to-end encrypted and usable for voice, chat, and files. When a room drops from Fully Verified to Restricted (e.g., an unverified device joins or a peer removes trust), affected clients play a language-matched warning chime (replacing the normal join sound) and **hold microphone uplink for up to `300 ms`** until first mixed playback receipt, playback failure, or timeout—dropping live frames queued during the hold.

## Seamless Same-Roster Rotation (`chirp-voice-tree-v2`)

Previously, switching to a freshly rotated 60-second round required a follow-up permit request and echo round-trip, which could cause brief audio or badge flicker. `chirp-voice-tree-v2` closes that gap via a four-step atomic handover without relaxing any cryptographic invariant:

1. **Step A (`verify_ready`, ~60s)**: Each member calls Rust ABI `74 (ROTATE_CHALLENGE)` for a fresh 32-byte challenge `Q` and submits it via `/room/group/readies`.
2. **Step B (Seal 35B `rotate_boxes`)**: Once all challenges arrive, Go broadcasts ordered `rotate_challenges` in room state. Each member calls ABI `75 (ROTATE_REPORT)` to seal 35-byte `rotate_boxes` bound to all `Q`s and submits `/room/group/accept` (implicitly requesting the first media permit).
3. **Step C (Atomic `switch.rotate_init`)**: Go commits the switch and delivers `rotate_boxes` plus the initial media `grant` directly inside `switch` (**only for scheduled same-roster rotations with `> 1 ms` left; recovery rounds always receive `grant: null`**). Clients anchor monotonic time (ABI `68`) and invoke ABI `76 (ROTATE_ACTIVATE)` to install the new round, initial permit (if `> 1000 ms` remains at commit), and initial proofs (`min(tQ + 5s, tS + 1s, first_permit)`) atomically.
4. **Step D (Rapid 4-Step Echo Convergence)**: Immediately after activation, clients run one normal `/room/group/permit` followed by up to 3 rapid follow-ups spaced at least **`100 ms` / `200 ms` / `300 ms`** apart before returning to the standard 1-second cadence.

Capture and DSP pipelines (AEC / AGC / RNNoise / Opus encoder) stay live across the switch **only when roster, media alias, input device, and authorization all remain continuous**, and `base_audio_seq` prevents a stale switch packet from overriding a fresh mute toggle.

## Per-Frame Voice Ratchet & Source-Round Checking

<AudioPipelineDiagram />

### Binary Key Tree & In-Place Zeroization {#binary-key-tree}

Each voice tree spans frames `[0, 65536)` (root height `h = 16`). Deriving the 32B AES-256-GCM leaf key for frame `i` splits unused ancestor nodes down the path:

```text
info          = "chirp-voice-split-v1" || s || U8(16 - h) || U32(base)
left || right = K(C, parent_key, info, 64)   // left(32B), right(32B)
```

- [`voice/tree.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tree.rs) holds **at most 17 frontier subtree slots** ($O(\log N)$), 16 temporary sibling slots, 1 scratch leaf, and 32 late-frame slots—all wrapped in in-place `zeroize` `Secret` buffers.
- Allocated frame indices are burned immediately and never reused, even if muted before transmission; exhausting all `65,536` frames pauses transmit until the next round without wrapping to `0`.

### Wire Frame Format & `chirp_voice_valid_source` {#per-frame-voice}

Each Opus frame of `N` bytes retains its 1-byte `TOC` in the clear (fully authenticated in AAD) and adds exactly **`30 bytes`** (Apple caps encoded uplink frames at `1100 B`, i.e., raw Opus ≤ `1070 B`):

```text
wire = TOC(1B) || AES-256-GCM_CT(N-1 B) || Tag(16B) || U16(i) || Nonce(12B)
AAD  = "chirp-voice-frame-v1" || C(48B) || s(32B) || TOC(1B) || U16(i) || Nonce(12B)  // 115 B
```

- **32-Slot / 500 ms Late Window**: Receivers retain up to 32 skipped positions per peer, expiring each gap **500 ms** after first skip. Replays and tag failures are dropped without advancing the tree.
- **Deafened Progress Pruning (`37B audio_boxes`)**: Exchanged every second with `/room/group/permit`, carrying `state || echo || sent_next` so even deafened peers prune spent receive leaves monotonically.
- **Exact Source-Round Verification**: Before handing decoded audio to playback, native bridges call **`chirp_voice_valid_source`**, verifying the exact `source_round[32]` and `remaining_ms`—guaranteeing a newly granted round permit can never extend the deadline of late frames from a retired round.

### Dual Independent Clocks & Switch Grace

| Clock Origin | Threshold & Behavior |
| --- | --- |
| **`48s` after last switch** | Automatically pre-stages the next same-roster candidate round |
| **`60s` after last switch** | Opens `verify_ready`, exchanges 32B `Q` & 35B `rotate_boxes`, and switches atomically |
| **`90s` after round creation** | Aborts uncommitted candidates; triggers recovery rebuild for active rounds (`grant = null`) |
| **`120s` after round creation** | Hard cutoff disabling the round (independently tracked on sleep-aware clocks) |
| **Cross-round voice grace** | **Same-roster or pure add**: ≤ **`1s`** late-voice window between previous members (capped by old permit, auth, and 120s hard deadline); **leave, kick, revoke, or identity change**: **`0 ms`** immediate cutoff |

## Per-Sender Chat Chain & Per-Recipient MACs

Every text message or file descriptor (≤ `16 KiB` packet, ≤ `4096 B` UTF-8 text) encodes as a 3-element deterministic CBOR byte-string array:
1. `header = C([6, C, sender_entry, sequence, kind])` (`0` = text, `1` = file descriptor)
2. `AES-256-GCM(key=msgKey, nonce=0x00*12, plaintext, aad=header)` (unique `msgKey` per message)
3. Per-recipient concatenation `U8(recipient_index) || M(macKey(s, r), header || ct_with_tag || U8(recipient_index))` (`33 B` per recipient, skipping self while preserving roster index)

Sealing permanently consumes that chain step; failed sends never retry on the same chain key.

## Bandwidth Overhead Estimates

The **`30-byte`** voice frame overhead (16B tag + 2B frame index + 12B nonce, excluding media and UDP/RTP headers) adds:

| Packetization | Packets / s | Single-Stream Bitrate | Single-Stream / Hour | 5-Peer Full Duplex (1 Tx + 4 Rx) / Hour |
| --- | ---: | ---: | ---: | ---: |
| `10 ms` (Apple default without `ptime`) | `100 pkt/s` | `24 kbit/s` | `10.8 MB` | `54.0 MB` |
| `20 ms` (Common Opus default) | `50 pkt/s` | `12 kbit/s` | `5.4 MB` | `27.0 MB` |

In a 5-peer room, exchanging four `37B audio_boxes` and four `42B trust_boxes` every second adds only ~**`2.4 MB/hour`** bidirectional tunnel traffic.

## Objective Comparison with the Signal Protocol

The [Signal Protocol](https://en.wikipedia.org/wiki/Signal_Protocol) (PQXDH / Double Ratchet / Sender Keys) is the gold standard for asynchronous messaging, whereas Chirp V6 is engineered specifically for **self-hosted, online-only, ≤ 10-peer real-time voice rooms**:

| Dimension | Signal (PQXDH + Double Ratchet / Sender Keys) | Chirp V6 (PQ Tunnel + OpenMLS `0x0022` + Voice Tree v2) |
| --- | --- | --- |
| **Post-Quantum Scope** | PQXDH uses **hybrid ML-KEM-1024 + X25519** for initial session setup; subsequent ratchets and signatures use classical curves | **Full native post-quantum**: inner TLS 1.3, site PKI, device chains, PQ-SAS, `pqKK`, and per-round OpenMLS `0x0022` run exclusively on ML-KEM-1024 & ML-DSA-87 |
| **Group Forward Secrecy & PCS** | Group text uses Sender Keys (typically re-keyed on membership changes); calls use longer-lived media keys | **Time + event dual triggers**: even with an unchanged roster, fresh OpenMLS `0x0022` groups rotate seamlessly every **60s** (`120s` hard cutoff); removals cut off at `0 ms` |
| **Voice Ratcheting Granularity** | Voice frames typically share a call- or round-level media key | **Per-frame 16-level binary key tree**: every Opus frame burns one leaf key in place, with a 32-slot / 500 ms late window and deafened progress pruning |
| **Group Deniability** | Sender Keys attach long-/semi-long-term Sender Signature Keys verifiable by third parties | Long-term ML-DSA-87 never signs room traffic; OpenMLS leaves are per-round ephemeral; chat and trust reports use **per-recipient symmetric authentication** (see [Cryptographic Deniability](/en/reference/deniability)) |
| **Trade-offs** | Excels at **large-scale asynchronous offline messaging** on the open internet | Chirp V6 **omits offline delivery and cloud history**, trading asynchronous scale for tight key lifetimes and minimal server trust |

## Single-Key Compromise Blast Radius

| Compromised Material (Isolated) | Exact Blast Radius |
| --- | --- |
| Single voice leaf key | That single round, sender, and **exact frame index only** |
| Voice subtree or tree root | Remaining unspent frames under that subtree or sender direction for that round |
| Single message `msgKey` | That single message (plus the file key if it was a type-`1` descriptor) |
| Sender’s current `chain_i` | Subsequent messages by that sender until **round end (≤ 60–120s)**; spent history cannot be reversed |
| Single file key | That file’s encrypted records and derived thumbnail; unaffected by later room rotations |
| Full round OpenMLS private state | Re-derives that round’s voice trees and chat chain roots, but lacks pairwise `pair(s, r)` secrets and cannot predict future rounds |

---

**Source references**: [`Client/apple/MLS/native/src/room.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) · [`Client/apple/MLS/native/src/reports.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/reports.rs) · [`Client/apple/MLS/native/src/reports/rotation.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/reports/rotation.rs) · [`Client/apple/MLS/native/src/voice/tree.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tree.rs) · [`Client/apple/MLS/native/src/voice/frame.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/frame.rs) · [`internal/group/rotation.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/rotation.go)
