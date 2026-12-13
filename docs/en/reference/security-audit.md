---
description: "Source-verified security review of Chirp V6 (commit 438c015): 6-layer post-quantum defense audit, zero vodozemac verification, container hardening, cross-language vectors, and honest residual risks."
---

# Security Audit & E2EE Review

This review audits the public [`YouZiFeiLe/Chirp`](https://github.com/YouZiFeiLe/Chirp/commit/438c015fc62e54e17883a751611064f12335fc51) V6 release baseline (`438c015`, 2026-12-13) across the **Go server, shared Rust post-quantum core, locked dependency manifests, and container runtime hardening**.

<E2eeAuditChainDiagram />

## Audited Baseline & Locked Dependencies

| Component | Locked Toolchain / Version | Core Cryptographic & Runtime Crates / Modules |
| --- | --- | --- |
| **Go Server** (`go.mod`) | Go `1.27.5` | `modernc.org/sqlite v1.64.0`, `fxamacker/cbor/v2 v2.10.0`, `livekit/server-sdk-go/v2 v2.20.1`, `pion/webrtc/v4 v4.2.29`, `golang.org/x/crypto v0.61.0` |
| **Shared Rust Core** (`Client/apple/MLS/native/Cargo.toml`) | Rust `1.100.1` (`CHIRP_FRAME_ABI = 2`) | `openmls` (`rev = 10d7942e`, `draft-ietf-mls-pq-ciphersuites`), `ml-kem 0.3`, `ml-dsa 0.1`, `aes-gcm 0.11.1`, `argon2 0.6.0`, `sha2 0.11`, `hkdf 0.13`, `hmac 0.13`, `ciborium 0.2`, `coset 0.4`, `rustls 0.23`, `rustls-webpki 0.103`, `zeroize 1.9`, `subtle 2`, `getrandom 0.4.4` |
| **Container Stack** | `scratch` (`chirp-server:0.14.0`), LiveKit `v1.13.11`, SWAG `5.10.0-ls503` | Non-root UID `65532:65532`, `read_only: true`, `cap_drop: [ALL]`, `logging: { driver: none }` |

::: info Transparent Dependency Disclosure
1. **Complete removal of `vodozemac` & V5 classical flows**: Legacy `vodozemac`, X25519/Ed25519 business identities, Passkeys/WebAuthn, and AES-128-GCM media encryption have been completely removed from the codebase.
2. **Transitive `ed25519-dalek` disclosure**: [`Client/apple/MLS/native/Cargo.lock`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.lock) still contains `ed25519-dalek` transitively pulled in by upstream `openmls_rust_crypto`. Source verification confirms [`room.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) locks room groups exclusively to ciphersuite `0x0022` with **zero fallback to classical suites or Ed25519**. Verify anytime with `cargo tree --manifest-path Client/apple/MLS/native/Cargo.toml -i ed25519-dalek`.
:::

## Six-Layer Post-Quantum Defense Review

| Layer | Audited Sources | Verdict |
| --- | --- | --- |
| **1. Site Root & Inner PQ Tunnel** | `internal/httpserver/tunnel.go`, `Client/apple/MLS/native/src/tunnel.rs`, `internal/authorization/keys.go` | **Pass.** Inner TLS 1.3 strictly enforces `TLS_AES_256_GCM_SHA384` + `ML-KEM-1024` + `ML-DSA-87` + `h2`, disables resumption/0-RTT, verifies actual handshake leaf certs, binds logins to 48B `EXPORTER-Chirp-v6-binding`, and refuses discovery redirects. |
| **2. COSE_Sign1 Chains & Anti-Rollback** | `internal/identity/protocol.go`, `internal/store/devices.go`, `Client/apple/MLS/native/src/identity.rs` | **Pass.** Strict Tag 18 `{1: -50}` headers, chain depth ≤ 8, segregated 3-role device keys with global deduplication, 32B challenged 60s `/status` snapshots (blocked in final 60s of online cert), and three independent client anti-rollback histories. |
| **3. 4-Packet PQ-SAS & `pqKK`** | `Client/apple/MLS/native/src/security.rs`, `internal/group/round.go` | **Pass.** Commitment-based 39-bit (`3 × 0000–8191`) SAS for friend verification and pairing; pairwise `pqKK` bound to `session`, entries, and cert hashes; pairwise `consent`/`ready` MACs binding `intent` & `confirmation`. |
| **4. OpenMLS `0x0022` & Per-Frame Voice Tree** | `Client/apple/MLS/native/src/room.rs`, `src/voice/{tree,frame,session,progress,secret}.rs` | **Pass.** Fresh per-round `0x0022` groups, 60s rotation / 120s hard cutoff / 0ms leave cutoff; zeroizing 16-level binary voice tree; native WebRTC bridges enforce `sframeRequireFrameEncryption` and 40ms capture lookback. |
| **5. Cryptographic Deniability Separation** | `internal/testv6/deniability_test.go`, `internal/testv6/deniability.rs` | **Pass (within stated scope).** Long-term ML-DSA-87 never signs chats, voice, logins, or 428 admin intents; ephemeral per-round OpenMLS leaf keys carry no long-term cert; symmetric per-recipient chat MACs verified by both 3-member and 10-member offline suites. |
| **6. Dual-Layer Attachments & Runtime Hardening** | `internal/httpapi/attachments.go`, `internal/store/attachments.go`, `deploy/Dockerfile`, `compose.yaml` | **Pass.** Roster-bound 256 KiB AES-256-GCM records decoupled from 1 MiB single-use-ticket outer chunks; shell-less `scratch` container, `65532:65532`, `read_only`, `data/keys:ro`, `cap_drop: [ALL]`, `driver: none`, and exclusive data-dir lock. |

## Cross-Language Interop Test Vectors

- **Identity & Recovery v2**: [`scripts/identity-vectors/interop_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go) & `RecoveryVectorTests.swift` verify Go ↔ Rust byte parity across COSE_Sign1 objects and `.chirpkey`/`.chirproot`.
- **Voice Frame & State Vectors**: [`internal/testv6/voice_sample_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/voice_sample_test.go) independently recomputes Rust binary-tree keys and 115B-AAD AES-256-GCM frames in Go.
- **Room Join & Cutover Fixtures**: [`internal/group/testdata/{waiting,adding,switch}.json`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/group/testdata) replayed across Go and Apple tests.
- **Attachment Vector**: [`internal/testv6/testdata/attachment.cbor`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/testdata/attachment.cbor) cross-checks roster digest, record AAD, thumbnail subkey, and ciphertext digest.

## Honest Residual Risks & Known Boundaries

1. **Classical outer transports**: Outer public HTTPS (Nginx) and WebRTC DTLS-SRTP/ICE negotiate standard suites; PQC protection is delivered by the **inner PQ TLS 1.3 tunnel** and **end-to-end OpenMLS `0x0022` / per-frame voice crypto**.
2. **Metadata visibility & malicious server**: E2EE does not hide logins, membership, timing, or unpadded sizes; detecting a maliciously split room requires out-of-band attendance checks.
3. **Ongoing physical hardware QA on Android & Windows**: Apple has full host + device test coverage; Android (API 35/37 emulators) and Windows (Win11 automated checks) pass protocol/UI suites while physical audio/headset & LTSC 2019 hardware runs remain tracked.
4. **Native WebRTC ABI coupling**: Apple `ChirpVoiceReceiver.mm` and Android `voice_receiver.cpp` bind pinned WebRTC C++ internals and require ABI verification on every WebRTC bump.
5. **Offline password guessing on stolen backups**: `.chirpkey` and `.chirproot` rely on Argon2id (`64 MiB / 3 / 4`) + user password entropy — always use strong unique `≥ 16`-byte passwords stored separately from backup files.

---

**Source references**: [`go.mod`](https://github.com/YouZiFeiLe/Chirp/blob/main/go.mod) · [`Client/apple/MLS/native/Cargo.toml`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.toml) · [`internal/testv6`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/testv6) · [`.github/SECURITY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md)
