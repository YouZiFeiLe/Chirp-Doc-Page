---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: "Source-level security scan and post-quantum chain review for Chirp V6 (commit 4dfd4ab): six-layer verification, DTLS 1.3 X25519MLKEM768 media hop, zero vodozemac audit, test vectors, container hardening, and candid residual risks."
---

# Security Scan & Cryptographic Chain Review

This page reviews the **Go server, shared Rust post-quantum core, three-platform media stacks, and container runtime boundaries** directly against public repository [`YouZiFeiLe/Chirp`](https://github.com/YouZiFeiLe/Chirp/commit/4dfd4ab76a6be2fd06e649a63d1c93adda2232f4) at commit `4dfd4ab` (2026-12-29, `2026.12.29.B1-alpha` source snapshot, `schema 102` + `chirp-room-security-v1` + `chirp-voice-tree-v2` + WebRTC DTLS 1.3 `X25519MLKEM768`).

::: warning Candid Disclosure: No Independent Third-Party Audit Yet
As stated plainly in [A Note from the Developer](/en/developer-note), **Chirp has not undergone an independent third-party security audit**—this review is an engineering self-audit against locked source and test vectors, not a substitute for an external audit. To minimize custom-crypto risk, Chirp calls unmodified upstream OpenMLS directly, keeps protocol glue lean, and publishes all source code and cross-language test vectors openly.
:::

<E2eeAuditChainDiagram />

## Baseline & Locked Toolchain Versions

| Component | Locked Source / Version | Key Cryptographic & Core Dependencies |
| --- | --- | --- |
| **Go Server** (`go.mod`) | Go `1.27.5` (SQLite `schema 102`) | `modernc.org/sqlite v1.64.0` (SQLite `3.54.1`, matched `modernc.org/libc v1.80.1`), `fxamacker/cbor/v2 v2.10.0`, `livekit/server-sdk-go/v2 v2.20.1`, `pion/webrtc/v4 v4.2.30`, `pion/ice/v4 v4.4.11`, `golang.org/x/crypto v0.62.0` |
| **Shared Rust Core** (`Client/apple/MLS/native/Cargo.toml`) | Rust `1.101.0` (`CHIRP_FRAME_ABI = 2`, Ops `1–76`) | Unmodified upstream `openmls` (`rev = a5570bdc`, `draft-ietf-mls-pq-ciphersuites`), `ml-kem 0.3`, `ml-dsa 0.1`, `aes-gcm 0.11.1`, `argon2 0.6.0`, `sha2 0.11`, `hkdf 0.13`, `hmac 0.13`, `ciborium 0.2`, `coset 0.4`, `rustls 0.23`, `rustls-webpki 0.103`, `zeroize 1.9`, `subtle 2`, `getrandom 0.4.4` |
| **Client Media Stacks** | WebRTC `150.7871.10` · FFI `0.20.0` · Pion DTLS `v4.0.4` | Apple (LiveKit Swift `2.21.0` / FFI `0.20.0`), Android (LiveKit `2.32.0` / FFI `0.20.0`), Windows private build (Pion DTLS `v4.0.4` preferring `X25519MLKEM768`) |
| **Runtime Containers** | `scratch` (`chirp-server:0.14.0`), LiveKit `v1.14.1`, SWAG `5.10.0-ls503` | Non-root UID `65532:65532`, read-only rootfs, `cap_drop: [ALL]`, `logging: { driver: none }` |

::: info Transparent Dependency Disclosures
1. **`vodozemac` and V5 Classical Paths Removed**: All V5 `vodozemac`, X25519 / Ed25519 identity, Passkeys / WebAuthn, and AES-128-GCM media code paths are gone from both source and `Cargo.lock`.
2. **Transitive `ed25519-dalek` Disclosure**: [`Client/apple/MLS/native/Cargo.lock`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.lock) still contains `ed25519-dalek` transitively via `openmls_rust_crypto`. Source inspection confirms [`room.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) hard-pins suite `0x0022` (ML-KEM-1024 / AES-256-GCM / SHA-384 / ML-DSA-87) with **no fallback to classical curves or Ed25519**. Verify anytime via `cargo tree --manifest-path Client/apple/MLS/native/Cargo.toml -i ed25519-dalek`.
:::

## Six-Layer Defense Chain Review

| Layer | Core Source Paths | Finding |
| --- | --- | --- |
| **1. Site Root, PQ Tunnel & Profile Pinning** | `internal/httpserver/tunnel.go`, `internal/httpapi/server.go`, `Client/apple/MLS/native/src/tunnel.rs` | **Pass**. Inner TLS 1.3 enforces singleton `TLS_AES_256_GCM_SHA384` + `ML-KEM-1024` + `ML-DSA-87` + `h2`, no resumption/0-RTT; mandatory first request `POST /session/profile` pins 32B `chirp-room-security-v1`; 48B exporter binds activation, login, and account deletion; redirects blocked and root/min generation persisted. |
| **2. COSE_Sign1 Identity, Bounded Directory & Anti-Rollback** | `internal/identity/protocol.go`, `internal/httpapi/directory.go`, `internal/store/{devices,account_deletion}.go` | **Pass**. COSE Tag 18 protected header `{1: -50}`, depth ≤ 8, global public-key uniqueness (plus `retired_identifiers` blocking reuse); `/status/targets` enforces strict chunk/byte/EOF bounds; 60s challenged `/status`; three local monotonic anti-rollback stores; `LAST_ADMIN` deletion guard. |
| **3. TOFU, In-Room PQ-SAS & Encrypted Reports** | `Client/apple/MLS/native/src/{security,reports}.rs`, `Client/apple/Shared/{TrustBook,RoomSecurity,RoomReports}.swift` | **Pass**. First identity pinning happens only after local `BUILD` succeeds; friend PQ-SAS binds 6-field `room_context`; `26B / 42B / 35B` trust boxes are pairwise encrypted and blindly relayed; downgrade warning holds uplink up to `300 ms`; local Remove Trust never modifies synced server state. |
| **4. OpenMLS `0x0022`, Seamless Rotation & Voice Tree v2** | `Client/apple/MLS/native/src/room.rs`, `src/reports/rotation.rs`, `src/voice/{tree,frame,session,ffi}.rs`, `internal/group/rotation.go` | **Pass**. Fresh per-round OpenMLS group, seamless 60s same-roster handover (recovery rounds always get `grant: null`), 120s hard cutoff, 0 ms removal cutoff; per-frame 16-level tree with in-place `zeroize`; `chirp_voice_valid_source` enforces exact source-round deadlines so new permits never extend old audio. |
| **5. Cryptographic Deniability Separation** | `internal/testv6/deniability_test.go`, `internal/testv6/deniability.rs` | **Pass (within declared scope)**. Long-term ML-DSA-87 never signs chat, voice, trust boxes, login/deletion replies, or admin confirmations; OpenMLS leaf keys are per-round ephemeral; 3-peer and 10-peer simulations (including 26B/42B trust boxes) pass. |
| **6. Attachments, Demo Isolation & Container Hardening** | `internal/httpapi/attachments.go`, `internal/authorization/demo.go`, `deploy/Dockerfile`, `compose.yaml` | **Pass**. 256 KiB AES-256-GCM records (roster-bound AAD) separated from 1 MiB single-use ticketed HTTPS chunks; `--demo` auto-recovery limited strictly to the 3 root-signed demo keys; shell-less `scratch`, UID `65532`, RO rootfs, `data/keys:ro`, `cap_drop: [ALL]`, `logging: { driver: none }`, and exclusive data-dir lock verified. |

## Cross-Language Test Vector Coverage

- **Identity & Recovery Vectors**: [`internal/identity/testdata/{v6,nist}.cbor`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/identity/testdata) and [`scripts/identity-vectors/interop_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go) check byte-for-byte Go/Rust parity on COSE_Sign1 chains, revocations, status snapshots, and Format v2 `.chirpkey` / `.chirproot`.
- **Room Security & Seamless Rotation Vectors (7 new suites)**: [`internal/testv6/testdata/room-security-v1/`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/testv6/testdata/room-security-v1) — `directory.json`, `relay.json`, `reports.json`, `rotation.json`, `rotation-clock.json`, `three.json`, and `trust-store.json`.
- **Voice Frame & State Vectors**: [`docs/voice-frame-ratchet-vectors.json`](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-ratchet-vectors.json), [`docs/voice-frame-state-vectors.json`](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-state-vectors.json), and [`internal/testv6/voice_sample_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/voice_sample_test.go).
- **Room Staging & Switch Fixtures**: [`internal/group/testdata/{waiting,adding,switch}.json`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/group/testdata).
- **Attachment Crypto Vectors**: [`internal/testv6/testdata/attachment.cbor`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/testdata/attachment.cbor).

## Candid Residual Risks & Known Boundaries

1. **No independent third-party audit**: Relying on unmodified upstream OpenMLS and open vectors reduces risk, yet does not replace formal external review.
2. **Outer public HTTPS & media fallback boundary**: Outer public HTTPS (Nginx certificates and TLS) still uses standard internet TLS, while the WebRTC DTLS-SRTP media hop on Apple / Android / Windows + LiveKit `1.14.1` now prefers hybrid post-quantum **DTLS 1.3 `X25519MLKEM768` (`0x11ec`)** with classical `X25519` fallback for compatibility. Pure post-quantum confidentiality and authentication for control and content are independently guaranteed by the **inner PQ TLS 1.3 tunnel (`ML-KEM-1024 + ML-DSA-87`)** and **end-to-end OpenMLS `0x0022` / per-frame voice encryption**.
3. **Metadata & malicious server limits**: E2EE does not hide logins, room membership, timing, or unpadded ciphertext lengths; defending against malicious roster splitting still depends on checking the roster and completing in-room PQ-SAS whenever a room shows Restricted.
4. **Native WebRTC C++ ABI coupling**: Apple `ChirpVoiceReceiver.mm` and Android `voice_receiver.cpp` rely on locked WebRTC internal C++ ABI layouts and require re-verification on every LiveKit/WebRTC bump.
5. **Offline backup & password separation**: `.chirpkey` (and its auto-generated 20-char recovery password text file) and `.chirproot` use Argon2id (64 MiB / 3 / 4), yet storing the backup file and its password in the same folder defeats offline protection—always store them separately.

---

**Source references**: [`go.mod`](https://github.com/YouZiFeiLe/Chirp/blob/main/go.mod) · [`Client/apple/MLS/native/Cargo.toml`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.toml) · [`internal/testv6`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/testv6) · [`PRIVACY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md)
