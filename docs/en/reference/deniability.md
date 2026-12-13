---
description: "Chirp V6 cryptographic deniability design: message-source vs participation deniability, three-layer key separation, third-party verifiability matrix, and 3-member + 10-member offline deniability verification suites."
---

# Cryptographic Deniability

**What is cryptographic deniability?** A message is deniable when **an active participant can authenticate its sender in real time, yet cannot take the protocol transcript after the fact and cryptographically prove to an absent third party that the sender authored those words**.

Evaluating deniability in a live call requires separating two distinct questions:
1. **Message-Source Deniability**: Even if everyone agrees Alice joined the call, can a saved transcript mathematically prove Alice's device sent a particular sentence or photo? — **Chirp V6 specifically engineers for this.**
2. **Participation Deniability**: If Alice denies ever joining the server or room, what can device certificates, login logs, admission tables, and witnesses prove? — **Chirp V6 does not claim participation anonymity** (device certificates are publicly verifiable, the server observes logins/admissions, and peers may keep out-of-band evidence).

## Three-Layer Separation of Signatures & Authentication

Chirp V6 cleanly separates **long-term identity issuance** from **in-call content authentication**:

<DeniabilityDiagram />

### Three-Party Room Walkthrough

Suppose Alice sends `"See you at 10"` to Bob and Carol; the next day, Bob shows the packet and saved keys to absent judge Dave:

- **Why did Bob trust it live?** Alice encrypted the text once and attached two 32-byte HMAC-SHA384 tags computed with `macKey(Alice, Bob)` and `macKey(Alice, Carol)`. Knowing he did not create the packet and that neither Carol nor the server holds `pair(Alice, Bob)`, Bob authenticates Alice's device on the spot.
- **Why can't Dave be cryptographically convinced?** Because Bob himself holds `msgKey` and `macKey(Alice, Bob)` and **can offline-compute the exact same ciphertext and Bob-tag**. Verifying the MAC only proves the tag matches the key — not whether Alice or Bob computed it.
- **What if Carol testifies too?** Bob cannot forge Carol's tag alone; if both Bob and Carol retained their directional keys and corroborate out-of-band (witness testimony, adjacent photo metadata, sequence continuity), that forms stronger circumstantial evidence — yet the protocol still contains **zero long-term ML-DSA-87 author signatures** on any message.

### Why Per-Round OpenMLS Does Not Break Message Deniability

- **Long-term ML-DSA-87 never touches content**: Used solely for device certificate chains and self-signed revocations. Logins use **ML-KEM-1024 + symmetric HMAC-SHA384** (which the server itself can also compute), and 428 admin confirmations carry no long-term user signature.
- **Ephemeral OpenMLS leaf keys carry no long-term cert binding**: Every round generates fresh ephemeral ML-DSA-87 leaf keys unsigned by the long-term device signing key, and chat uses symmetric chains + per-recipient HMACs rather than leaf-signed MLS Application Messages.
- **Orthogonal to key rotation**: 60s rekeying and per-frame ratcheting provide **forward secrecy and PCS**; deniability ensures retained transcripts do not become transferable non-repudiable proofs.

## Third-Party Verifiability Matrix

| Retained Artifact | Cryptographically Verifiable | Cannot Be Proven by Artifact Alone |
| --- | --- | --- |
| **Site manifest, delegation & inner TLS** | Which site ML-DSA-87 key signed the manifest/handshake | Inner TLS has **no client certificates** — proves nothing about user logins or messages |
| **Device COSE cert chain** | Site, account, device ID, parent-child chain, 3 public keys | Clients can self-sign before approval; proves no approval, activation, or login time |
| **Auth snapshot & revocation** | Online-signed challenged status; self-revocation carries issuer signature & chain | Server supplies timestamp; admin bans carry no user signature |
| **Activation / login challenge reply** | Recomputable 48B HMAC given shared secret & TLS binding | **Server can compute the exact same reply**; backup confirmation is unsigned |
| **428 Admin confirmation** | Server verified admin session, path, SHA-384 digest & 60s challenge | **No long-term admin signature** verifiable offline by third parties |
| **Room group (`pqKK` / KeyPackage / Welcome)** | Ephemeral leaf signatures (time-bounded); `intent` references public cert hashes | Anyone holding public certs can cite their hashes; proves no long-term approval of ephemeral leaf keys |
| **Chat & file descriptors** | AES-256-GCM ciphertext on sender chain + per-recipient HMAC | No long-term or MLS leaf signature; recipient can forge their own MAC |
| **Voice frames** | Symmetric AES-256-GCM tag, round, permit & index | **All round members** hold the sender's voice key material with no per-recipient MAC — even weaker attribution than chat |
| **Audio status boxes (`audio_boxes`)** | Directional symmetric encryption & monotonic `seq` | Both endpoints hold `status(s, r)`; mic/deafen state is self-reported |
| **Attachment chunks & `/files/received`** | Anyone with file key can verify records & thumbnail | Any descriptor recipient can forge tags; `/files/received` requires no key or download proof |

## Executable Deniability Verification Tests

### 1. Three-Member Boundary Check (Rust Core)

Verifies that three members share sender-direction content keys yet enforce independent activation and per-recipient chat tags ([`Client/apple/MLS/native/src/room.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs)):

```sh
export CARGO_HOME="$PWD/.build/cargo-home"
export CARGO_TARGET_DIR="$PWD/.build/mls-native"
cargo test --locked --manifest-path Client/apple/MLS/native/Cargo.toml three_members_share_content
```

### 2. Ten-Member Single-Round Offline Deniability Simulation (`TestRoomDeniabilitySimulation`)

Entry point: [`internal/testv6/deniability_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/deniability_test.go) (compiles [`internal/testv6/deniability.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/deniability.rs); omit `-short`):

```sh
sh scripts/go.sh test -race -count=1 -timeout=30m -v -run '^TestRoomDeniabilitySimulation$' ./internal/testv6
```

Under an identical set of 10 public device certificates (fixing member #5 as target, participating as both initiator and responder in `pqKK`, non-creator), the harness constructs two full 10-member single-round transcripts (45 `pqKK` pairs, offers, KeyPackages, Welcome, consent/ready MACs, 3 chats, 1 two-record attachment) and validates both with the same strict verifier plus tamper/wrong-key negative tests:
- **Control transcript**: Actually uses member #5's long-term peer private key.
- **Target-absent offline transcript**: **Never uses member #5's private key and never re-signs its certificate**, synthesizing a passing transcript purely from public certs and fresh randomness.

::: info Honest Scope Boundaries
`TestRoomDeniabilitySimulation` proves offline constructibility for selected single-round cryptographic transcripts — it does **not** prove whole-call indistinguishability against external side channels:
- Server SQLite tables (admissions, aliases, transfer scopes), network/proxy timelines, `.chirplog` exports, screenshots, audio recordings, embedded photo EXIF/author signatures, and live human witnesses all exist outside the cryptographic transcript.
:::

---

**Source references**: [`internal/testv6/deniability_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/deniability_test.go) · [`internal/testv6/deniability.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/deniability.rs) · [`Client/apple/MLS/native/src/room.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) · [`internal/identity/protocol.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go)
