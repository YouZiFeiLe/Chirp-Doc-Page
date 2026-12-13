---
description: "Complete Chirp V6 post-quantum E2EE specification: OpenMLS 0x0022, pairwise pqKK, exact derivation formulas, 60-second rekeying × 65,536-slot binary-tree per-frame voice ratchet, bandwidth math, Signal comparison, and single-key compromise impact."
---

# V6 Post-Quantum E2EE

Chirp V6 moves every room cryptographic primitive onto **NIST-standardized post-quantum algorithms (ML-KEM-1024 + ML-DSA-87)** paired with **256-bit symmetric strength (AES-256-GCM + SHA-384 / HKDF-SHA384 / HMAC-SHA384)**, uniting periodic OpenMLS group reconstruction with a per-frame one-way binary-tree voice ratchet purpose-built for realtime multi-party calls.

## Four Content Types Protected End-to-End

| Content | Key & Primitive | Transport Path | Receiver Verification |
| --- | --- | --- | --- |
| **Voice** | Per-speaker 16-level binary key tree (65,536 slots); **one 32B AES-256-GCM leaf key per Opus frame** | Direct `7882/UDP` via LiveKit (Opus TOC byte stays visible & authenticated) | Track binding, unique permitted-round match, active permit, anti-replay frame index, 115B AAD & 16B GCM tag |
| **Room Chat** | Per-sender one-way HKDF-SHA384 chain (**unique key per message**) + **per-recipient 32B HMAC-SHA384** | Tunneled `/room/group/chat` relayed by Go | Sender entry, round confirmation, strict sequence monotonicity, recipient MAC, GCM tag |
| **Thumbnails** | 32B subkey derived via HKDF-SHA384 from random file key (`AES-256-GCM`, ≤ 6 KiB) | Embedded inside type `1` chat descriptor | All chat checks + thumbnail GCM tag (`"thumbnail"` AAD) |
| **Files & Photos** | Fresh random 32B AES-256-GCM key per file, encrypted in `256 KiB` plaintext records | Key + full ciphertext SHA-384 via type `1` chat; `1 MiB` chunks via ticketed outer HTTPS | Original roster digest, per-chunk SHA-384, full ciphertext SHA-384, and per-record 16B GCM tags |

## Two-Layer Key Hierarchy & 60s × Per-Frame Ratchet

<KeyHierarchyAndRotation />

## From `pqKK` to OpenMLS `0x0022`: Exact Formulas

Notation: `C(x)` is deterministic CBOR, `H(x)` is SHA-384 (48B), `M(k, m)` is the **first 32 bytes** of HMAC-SHA384, `K(salt, ikm, info, n)` is `n`-byte HKDF-SHA384, `Export(label, context)` is 32-byte OpenMLS export, `||` is raw byte concatenation, and integers are unsigned big-endian.

### 1. Pairwise `pqKK` Channels & Round Binding

Whenever a pair of devices lacks a reusable channel for the current call `session`, the lexicographically smaller device ID initiates a 3-packet **`pqKK`** handshake (ML-KEM-1024 combining verified long-term peer keys and ephemeral keys, bound to 32B `session`, site, entry IDs, and verified cert hashes) producing directional secrets `pair(s, r)` and `pair(r, s)`. Routine rotations on an unchanged roster reuse established `pqKK` channels rather than repeating 45 pairwise handshakes every minute.

Each round builds a brand-new OpenMLS group locked strictly to draft ciphersuite **`0x0022`** (`ML-KEM-1024 + AES-256-GCM + SHA-384 + ML-DSA-87`, **zero classical fallback**), sorting members by ascending `entry_id` (index `0` creates the group; solo `epoch = 0`, multi-party `epoch = 1`):

```text
J            = H(C(["chirp-voice-tree-v1", sid, origin, room_id, session,
                    candidate_id, [[entry, device_id, verified_cert_hash], ...]]))
intent       = H("chirp-v6-intent-voice-tree-v1" || J || creator_entry || C(fingerprints) || C(offers))
               // intent also serves as the OpenMLS Group ID
confirmation = H("chirp-v6-confirmation" || intent || epoch_authenticator)
consent(s,r) = M(pair(s,r), "round_consent" || intent || s || r)
ready(s,r)   = M(pair(s,r), "round_ready"   || confirmation || s || r)
```

Each offer encodes `[entry, challenge(32B), ephemeral_leaf_pk, package_reference]` (empty ref for creator). KeyPackages cap at `32 KiB` / `120s` lifetime; Welcomes cap at `256 KiB`. Devices verify every inbound `ready(s, r)` before submitting `accept`, and activate only on their ordered `/room/events` `switch`.

### 2. Per-Round Key Schedule

Let `s` be the 32B sender entry ID, `r` the 32B recipient entry ID, and `C` the 48B `confirmation`:

```text
// 1. Voice tree root (derivable by every round member for SFU single-uplink fan-out)
material(s) = Export("chirp-v6-voice-tree-v1", C || s)
root(s)     = K(C, material(s), "chirp-voice-init-v1" || s, 32)

// 2. Chat chain seed & step (shared by text and type-1 file descriptors)
chain_0(s)  = Export("chirp-v6-chat-chain", s)
next || msg = K("", chain_i, "chirp-v6-chat-step", 64)   // next(32B), msgKey(32B)

// 3. Per-recipient symmetric chat MAC key (held only by pair s, r)
auth        = Export("chirp-v6-chat-auth", C)
macKey(s,r) = K(auth, pair(s,r), "chirp-v6-chat-mac" || C || s || r, 32)

// 4. Per-direction audio status & progress key (held only by pair s, r)
statusSalt  = Export("chirp-v6-audio-status-v2", C)
status(s,r) = K(statusSalt, pair(s,r), "chirp-v6-audio-direction-v2" || C || s || r, 32)
```

## Per-Frame Voice Ratchet (`chirp-voice-tree-v1`)

<AudioPipelineDiagram />

### Binary-Tree Splitting & One-Way Deletion

Each voice tree covers frame indices `[0, 65536)` (root height `h = 16`). Deriving frame `i`'s 32B AES-256-GCM leaf splits ancestor nodes downward:

```text
info          = "chirp-voice-split-v1" || s || U8(16 - h) || U32(base)
left || right = K(C, parent_key, info, 64)   // left(32B), right(32B)
```

- [`voice/tree.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tree.rs) stores at most **17 unspent interval slots**, **16 temporary sibling slots**, **1 temporary leaf**, and **32 out-of-order late slots** in zeroizing `Secret` wrappers.
- Once a sender allocates index `i`, parent and leaf keys are erased immediately — **never reused even if sending aborts**; exhausting all `65,536` slots pauses TX until the next round (never wraps to `0`).

### Wire Frame Layout & 115-Byte AAD

For an `N`-byte Opus frame, the leading `TOC` byte remains readable and authenticated, adding exactly **`30 bytes`** (Apple caps uplink wire packets at `1100 bytes`, i.e., `≤ 1070 B` Opus input):

```text
wire = TOC(1B) || AES-256-GCM_CT(N-1 B) || Tag(16B) || U16(i) || Nonce(12B)
AAD  = "chirp-voice-frame-v1" || C(48B) || s(32B) || TOC(1B) || U16(i) || Nonce(12B)  // 115 B
```

### Out-of-Order Window & Silent Progress Pruning (`audio_boxes`)

- **32-Slot / 500 ms OOO Window**: Receiving authenticated frame `12` after `10` advances `next = 13` while retaining a late slot for `11` for up to **500 ms** (within the latest **32 slots**). Duplicates or invalid tags are dropped without advancing state.
- **37-Byte `audio_boxes` During Deafen/Silence**: Every 1-second permit renewal (max TTL `3s`) exchanges directional 37B boxes encrypted under `status(s, r)`:

```text
plain = U8(state) || U64(echo) || U32(sent_next)   // 13 B
nonce = 0x00000000 || U64(seq)                     // 12 B
aad   = "chirp-voice-progress-v1" || C || s || r || U64(seq)
box   = U64(seq) || GCM_CT(13B) || Tag(16B)        // 37 B
```

Authenticated, strictly increasing `sent_next` advances the receiver tree even when deafened; `echo` validates UI mic/deafen freshness (must match one of the latest 8 outbound records sent < 5s ago).

### Dual Clocks & Switch Grace Windows

| Clock Origin | Threshold & Action |
| --- | --- |
| **48s after last switch** | Begin preparing next routine round (12s headroom) |
| **60s after last switch** | Open `accept` once ready and switch rounds |
| **90s after round creation** | Expire pending candidates; trigger emergency recovery build for active round |
| **120s after round creation** | Hard deadline disabling the round (tracked independently by Go & clients; activation never resets round age) |
| **Old-round voice grace** | **Same roster / add-only**: ≤ **`1 second`** late-voice grace among original members only (bounded by old permit, auth, and 120s hard deadline); **leave / replace / revoke**: **`0 ms`** immediate cutoff; zero grace for chat/descriptors |

## Room Chat Chain & Per-Recipient MAC Framing

Each chat message or file descriptor (max packet `16 KiB`, max UTF-8 text `4096 B`) is a deterministic CBOR 3-byte-string array:
1. `header = C([6, C, sender_entry, sequence, kind])` (`0` = text, `1` = file descriptor)
2. `AES-256-GCM(key=msgKey, nonce=0x00*12, plaintext, aad=header)` (unique single-use `msgKey`)
3. Concatenated `U8(recipient_index) || M(macKey(s, r), header || ct_with_tag || U8(recipient_index))` (`33 B` per recipient, skipping sender without re-indexing)

Sealing permanently consumes the chain step; send failures **never auto-resend** on the same chain step.

## Voice Encryption Bandwidth Math

The **`30-byte`** per-frame overhead (16B tag + 2B index + 12B nonce), excluding codec payload and network headers:

| Assumed Pacing | Packets/s | Added Bitrate (1 track) | Per-Track / Hour | 5-Party Full-Duplex (1 TX + 4 RX) / Device / Hour |
| --- | ---: | ---: | ---: | ---: |
| `10 ms` (Apple preferred when SDP omits `ptime`) | `100 pkt/s` | `24 kbit/s` | `10.8 MB` | `54.0 MB` |
| `20 ms` (typical Opus default) | `50 pkt/s` | `12 kbit/s` | `5.4 MB` | `27.0 MB` |

Permit `audio_boxes` in a 5-party room (`1 + 4 × (2 + 37) = 157 B` per direction at 1 Hz) add roughly **`1.13 MB/hour`** in tunnel control traffic.

## Objective Architectural Comparison with Signal

Signal (PQXDH / Double Ratchet / Sender Keys) is the gold standard for global asynchronous messaging. Chirp V6 targets a narrower, specialized domain — **self-hosted, online-only, ≤ 10-participant realtime voice & collaboration rooms** — leading to distinct cryptographic trade-offs:

| Dimension | Signal (PQXDH + Double Ratchet / Sender Keys) | Chirp V6 (PQ Tunnel + OpenMLS `0x0022` + Voice Tree) |
| --- | --- | --- |
| **Post-Quantum Coverage** | PQXDH uses hybrid ML-KEM-1024 + X25519 for initial handshake; ongoing ratcheting and identity signatures remain classical (X25519 / Ed25519) | **Full-stack native PQC**: inner TLS 1.3 (ML-KEM-1024 + ML-DSA-87), site PKI, device chains, PQ-SAS, `pqKK`, and per-round OpenMLS `0x0022` with zero classical fallback |
| **Group Forward Secrecy & PCS** | Group chat uses Sender Keys (re-keyed on membership changes rather than forced periodic full-group rebuilds) | **Time + event dual-triggered full rebuild**: fresh OpenMLS `0x0022` group every **60s** even on static rosters (`120s` hard cutoff); 0ms cutoff on leave |
| **Realtime Voice Ratchet** | Calls typically share call/epoch media keys across many frames | **Per-frame one-way binary-tree ratchet**: every Opus frame consumes and zeroizes a unique leaf key, with 32-slot/500ms OOO + `audio_boxes` silent pruning |
| **Group Chat Deniability** | Sender Keys sign every group message with a long/semi-long-term Sender Signature Key | Long-term ML-DSA-87 never signs messages; OpenMLS leaf keys are ephemeral per round with no long-term cert binding; chat uses pairwise symmetric MACs (see [Cryptographic Deniability](/en/reference/deniability)) |
| **Scope Trade-Offs** | Excels at **asynchronous offline messaging** and open internet scale | Chirp V6 intentionally **omits offline messaging and server chat history**, trading large-room scale for tight ≤ 10-member exposure windows |

## Single-Key Compromise Impact

| Compromised Key (Isolated) | Exact Blast Radius |
| --- | --- |
| Single voice leaf key | One round, one speaker, **one single frame index** |
| Voice subtree / root | That frame range or unspent frames for that speaker in that round |
| Single chat `msgKey` | That single message (plus embedded file key if type `1` descriptor) |
| Sender's current `chain_i` | Remaining messages by that sender in the **current round only (≤ 60–120s)** |
| Single file key | That file and its thumbnail (not recalled by later round rotations) |
| Full round OpenMLS private state | All voice/chat seeds for that round, **excluding** pairwise `pair(s, r)` MAC secrets and future rounds |

---

**Source references**: [`Client/apple/MLS/native/src/room.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) · [`Client/apple/MLS/native/src/security.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/security.rs) · [`Client/apple/MLS/native/src/voice/tree.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tree.rs) · [`Client/apple/MLS/native/src/voice/frame.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/frame.rs) · [`Client/apple/MLS/native/src/voice/progress.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/progress.rs) · [`internal/group/schedule.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/schedule.go)
