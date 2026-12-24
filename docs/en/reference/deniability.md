---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: "Deep dive into Chirp V6 cryptographic deniability: message-source deniability vs. participation anonymity, three-layer key separation, third-party verifiability matrix, and the 3-peer & 10-peer offline simulations."
---

# Cryptographic Deniability

**What is [cryptographic deniability](https://en.wikipedia.org/wiki/Deniable_authentication)?** A message is deniable when **the recipient in the room can be confident right then and there that it came from the sender’s device, yet cannot take the protocol transcript afterward to an absent third party and mathematically prove “this specific person definitely sent these words.”**

Any honest discussion of deniability in voice rooms must separate two distinct questions:

1. **Message-Source Deniability**: Even if everyone agrees Alice was in the room, can the chat log, voice frames, or trust reports mathematically prove that Alice’s device sent a specific sentence or photo? — **Chirp V6 systematically designs for this.**
2. **Participation Deniability**: If Alice denies ever visiting the site or joining the room at all, what can server records and certificates show? — **Chirp does not promise participation anonymity** (device certificates remain verifiable, the server observes login and room-membership metadata, and peers can always record audio or take screenshots). For the candid philosophy behind this trade-off, see [A note from the developer](/en/#developer-note).

## Three-Layer Assertion Separation

Chirp V6 draws a hard cryptographic boundary between **long-term identity issuance** and **every in-call content or status assertion**:

<DeniabilityDiagram />

### Three-Person Room Walkthrough

Suppose Alice sends “See you at 10” to Bob and Carol; the next day Bob shows the packet and his local keys to Eve, who was never in the room:

- **Why is Bob convinced live?** Alice encrypts the message once and appends two separate 32-byte HMAC-SHA384 tags computed with `macKey(Alice, Bob)` and `macKey(Alice, Carol)`. Bob knows *he* did not craft the packet, and neither Carol nor the server holds `pair(Alice, Bob)`. Once sender, sequence, MAC, and GCM checks pass, Bob trusts it came from Alice’s device.
- **Why can’t Eve prove authorship from the transcript?** Bob also holds `msgKey` and `macKey(Alice, Bob)`—he could have forged an identical ciphertext and valid `MAC_B` offline. Even if Eve recomputes the tag and sees a match, math alone cannot distinguish Alice’s calculation from Bob’s.
- **What if Carol testifies too?** Bob alone cannot forge `MAC_C`. If both Bob and Carol preserve their respective directional secrets and present them together—alongside testimony, EXIF data, or sequence continuity—that becomes strong out-of-band corroboration, yet the protocol still carries **zero long-term ML-DSA-87 author signatures**.

### Why OpenMLS Rounds & Verification Reports Preserve Deniability

- **Long-term ML-DSA-87 never touches room traffic**: Long-term device signing keys strictly sign child device certificates and self-revocation statements. Activation, login, and self-service account-deletion challenges use **ML-KEM-1024 + symmetric HMAC-SHA384** (which the server itself could compute), and admin `428` confirmations carry no long-term user signature.
- **Per-round OpenMLS leaf keys are ephemeral and uncertified**: Every round generates fresh ML-DSA-87 leaf keys that are **never signed by the device’s long-term signing key**, and room chat never uses leaf-signed MLS Application Messages.
- **Verification & rotation reports stay purely symmetric**: All `26B / 42B / 35B` encrypted trust and rotation boxes under `chirp-room-security-v1` use pairwise symmetric keys derived from `pair(s, r)`, carrying no long-term signatures.
- **Orthogonal to ratcheting**: 60-second rotations and per-frame voice trees provide **forward secrecy and post-compromise security (PCS)**; deniability addresses the separate case where an honest recipient deliberately keeps plaintext and transcripts.

## Third-Party Verifiability Matrix

| Record Obtained by Third Party | Mathematically Verifiable Facts | Facts NOT Provable From Record Alone |
| --- | --- | --- |
| **Site delegation, manifest & inner TLS** | Which site root or online ML-DSA-87 key signed the delegation, manifest, or handshake | Inner TLS uses **no client certificates**, proving nothing about user login or speech |
| **Device COSE certificate chain** | Site, account, device ID, parent-child issuance, and 3 role public keys | Devices can self-sign before approval; certificates contain no approval or login timestamps |
| **Status snapshots & revocations** | Online-signed challenged status; self-revocations include issuer statement & chain | Timestamps come from the server; target may be offline; admin bans carry no user signature |
| **Activation, login & deletion replies** | Recomputable 48B HMAC given the shared secret and TLS exporter | **The server itself can compute the exact same reply**; no long-term user signature exists |
| **Admin `428` intent confirmation** | Server checked admin login, route, SHA-384 digest, and 60s challenge at the time | **No long-term admin signature**; third parties cannot verify actions offline |
| **Group setup (`pqKK` / KeyPackage / Welcome)** | Ephemeral leaf signatures (bounded by KeyPackage lifetime); `intent` cites public cert hashes | Anyone holding public certs can cite their hashes without proving long-term key approval; peers verify only their own pairwise `consent` / `ready` MACs |
| **Room text & file descriptors** | AES-256-GCM ciphertext on sender’s chain + per-recipient HMAC | No long-term author or MLS leaf signature; each recipient could recompute its own MAC |
| **Real-time voice frames** | Symmetric AES-256-GCM tag, round, permit, and frame index | **All members** of the round share the sender-direction voice material with no per-peer MAC—even weaker authorship proof than chat |
| **Audio & trust boxes (`37B / 26B / 42B / 35B`)** | Pairwise symmetric encryption and monotonic sequence/echo freshness | Either endpoint of the pair can forge valid boxes; switches and masks are self-reported |
| **Attachment chunks & `/files/received`** | Anyone with the file key can verify every record GCM tag and thumbnail | Every recipient holds the file key and can craft valid tags; `/files/received` proves neither key possession nor actual download |

## Two Automated Deniability Experiments in Code

### 1. Three-Peer Boundary Check (Rust Unit Test)

Verifies that three members share sender-direction content keys yet require separate activation and per-recipient chat MACs ([`Client/apple/MLS/native/src/room.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs)):

```sh
export CARGO_HOME="$PWD/.build/cargo-home"
export CARGO_TARGET_DIR="$PWD/.build/mls-native"
cargo test --locked --manifest-path Client/apple/MLS/native/Cargo.toml three_members_share_content
```

### 2. Ten-Peer Offline Deniability Simulation (`TestRoomDeniabilitySimulation`)

Implemented in [`internal/testv6/deniability_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/deniability_test.go) and [`internal/testv6/deniability.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/deniability.rs) (omit `-short`):

```sh
sh scripts/go.sh test -race -count=1 -timeout=30m -v -run '^TestRoomDeniabilitySimulation$' ./internal/testv6
```

**Design**: Using the exact same 10 public device certificates and fixing member #5 as target (acting as both initiator and responder across pairwise links, non-creator), the test builds two full 10-peer transcripts checked by the identical strict verifier:
- **Control transcript**: Uses member #5’s real long-term peer private key through the shared core across all 45 `pqKK` pairs, offers, KeyPackages, Welcome, `consent`/`ready` MACs, candidate 26B & active 42B encrypted trust reports, 3 chat messages, and a 2-record attachment.
- **Target-absent offline transcript**: **Never touches member #5’s private key or re-signs its certificate**, forging an indistinguishable 45-pair round complete with 26B/42B verification reports, chat, and attachment solely from public certificates and fresh ephemeral randomness.

::: info Honest Scope of the Simulation
`TestRoomDeniabilitySimulation` proves offline constructibility for a chosen single-round cryptographic transcript—not invisibility against real-world metadata:
- Server databases, reverse-proxy timing logs, exported `.chirplog` files, screenshots, audio recordings, embedded EXIF/document signatures, and witness testimony all remain outside cryptography.
- Forward erasure applies only once devices actually wipe spent keys; copies already saved by another participant cannot be revoked remotely.
:::

---

**Source references**: [`internal/testv6/deniability_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/deniability_test.go) · [`internal/testv6/deniability.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/deniability.rs) · [`Client/apple/MLS/native/src/room.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) · [`Client/apple/MLS/native/src/reports.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/reports.rs)
