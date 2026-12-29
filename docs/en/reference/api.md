---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: "Complete Chirp V6 API & shared Rust native ABI reference: outer routes, inner PQ TLS 1.3 & chirp-room-security-v1 pinning, all inner endpoints & limits, HTTP error mapping, and CHIRP_FRAME_ABI = 2 (Ops 70–76 & chirp_voice_valid_source)."
---

# V6 API & Native ABI Reference

This reference summarizes Chirp V6’s **outer HTTP routes, inner post-quantum TLS 1.3 + deterministic CBOR / COSE_Sign1 wire rules, complete inner endpoint catalog, HTTP error mapping**, and the shared Rust library’s **C ABI (`CHIRP_FRAME_ABI = 2`)**.

## 1. Outer Public Routes (Visible to Reverse Proxy)

No outer route accepts query parameters; only `/` and `/assets/*` allow `HEAD`:

| Method & Path | Behavior & Response |
| --- | --- |
| `GET /`, `HEAD /` | Bilingual Coast static landing page (selects `zh-CN` or `en` from top `Accept-Language` tag; includes 3-tab architecture SVG, 6 pillars, Developer’s Note, `Content-Language`, `Vary`, and strict `CSP`) |
| `GET /assets/*`, `HEAD /assets/*` | Allowlisted static assets: `coast.css`, `chirp.png`, `app-icon.png`, `horizon.webp`, `horizon-night.webp`, `cape.webp`, `cape-night.webp` |
| `GET /livez` | `200` when the HTTP process is alive |
| `GET /healthz` | `200` when the online cert is unexpired and in-memory generation matches SQLite; otherwise `503` |
| `GET /.well-known/chirp/v6` | `200 application/cbor` returning `{root, root_der, online_der, delegation, manifest}`; `503` on cert/generation mismatch |
| `GET /v6/tunnel` | Binary WebSocket upgrade carrying inner post-quantum TLS 1.3 bytes |
| `PUT /v6/transfers/{64-hex}/chunks/{index}` | Upload one complete ciphertext chunk (≤ `1 MiB`, single-use HMAC Bearer ticket); `204` on success |
| `GET /v6/transfers/{64-hex}/chunks/{index}` | Download full chunk or single `Range` (single-use ticket); `200` or `206` |

## 2. Inner Post-Quantum Tunnel, Profile Pinning & CBOR Rules

### 1. Inner TLS 1.3 Parameters

| Version | Cipher Suite | Key Exchange | Server Signature | ALPN | Channel Exporter |
| --- | --- | --- | --- | --- | --- |
| `TLS 1.3` | `TLS_AES_256_GCM_SHA384` (`0x1302`) | `ML-KEM-1024` (`0x0202`) | `ML-DSA-87` (`0x0906`) | `h2` | 48B `EXPORTER-Chirp-v6-binding` (context `C([sid, origin])`) |

- Server-auth only, no session resumption, no 0-RTT; SNI set to origin hostname (empty for raw IPs).
- **Mandatory First Request `POST /session/profile`**: Every new tunnel must first send the exact `32`-byte deterministic CBOR body `{"profile":"chirp-room-security-v1"}` and verify a byte-identical 32-byte echo. Any earlier route returns `409 PROFILE_REQUIRED`; any mismatch returns `409 PROFILE_MISMATCH`.
- WebSocket caps: `256 KiB` read / `64 KiB` write; `10s` server handshake timeout; HTTP/2 max `32` concurrent streams, `256 KiB` max frame, `ReadIdleTimeout 20s`, `PingTimeout 10s`, `WriteByteTimeout 15s`, `5m` idle timeout.

### 2. Request Encoding & Body Limits

- All inner calls use **`POST`**, no `/v6` prefix, and no query string. Except `/room/signal` (`application/vnd.chirp.signal`, 4B big-endian length-prefixed protobuf), every route requires exact `Content-Type: application/cbor`.
- **Empty payloads must send `a0` (`{}`)**; zero-byte bodies return `400`.
- **Deterministic CBOR ([RFC 8949](https://datatracker.ietf.org/doc/html/rfc8949))**: Go decodes and re-encodes to verify exact canonical byte equality—rejecting duplicate keys, unknown fields, indefinite lengths, stray tags, or trailing bytes. Max nesting depth `16`; normal response cap `257 KiB`.
- **Streamed CBOR-seq**: `/events`, `/room/events`, `/files/events`, and `/status/targets` return unframed `application/cbor-seq` (`/status/targets` enforces `12s` timeout, ≤ `4096 B` per item, ≤ `8 MiB` total, ≤ `2304` parts, terminated by `kind="end"` + clean EOF).

| Route Group | Body Cap |
| --- | ---: |
| `/session/profile` | Exact `32 B` |
| `/account/delete/challenge`, `/account/delete` | `128 B` |
| `/sas/next`, `/sas/cancel`, `/sas/decline` | `256 B` |
| `/sas/join` (includes 6-field `room_context`) | `512 B` |
| `/room/group/{report,ready,readies,accept,permit}` | `4 KiB` |
| `/sas/send`, `/room/group/pair` | `5 KiB` |
| `/sas/open` | `8 KiB` |
| `/room/group/chat` (embedded packet ≤ `16 KiB`) | `17 KiB` |
| `/room/group/offer` (embedded KeyPackage ≤ `32 KiB`) | `36 KiB` |
| `/room/group/publish` (embedded Welcome ≤ `256 KiB`) | `257 KiB` |
| All other inner CBOR routes | `256 KiB` |

### 3. COSE_Sign1 Objects ([RFC 9052](https://datatracker.ietf.org/doc/html/rfc9052) Tag 18)

Protected header is fixed deterministic `{1: -50}` (ML-DSA-87), unprotected `{}`, external AAD empty, payload `[6, kind, sid, origin, ...]`:

| `kind` | Signer | Payload Suffix |
| --- | --- | --- |
| `delegation` | Offline site root | `generation, not_before, not_after, online_verify_pk` |
| `manifest` | Online site key | `generation, SHA-384(delegation.cose)` |
| `device` | Account root / parent device | `account_id, device_id, parent_digest, sign_pk, login_pk, peer_pk` |
| `revoke` | Other own device | `account_id, issuer_cert_digest, target_device_id, target_cert_digest` |
| `device-status` | Online site key | `generation, challenge(32B), issued_at, refresh_at, expires_at, revision, account, account_root, device, cert_chain, banned, revoked, evidence` |

## 3. Complete Inner Endpoint Catalog

Static route verification currently covers **82** inner tunnel paths (including `/account/delete/challenge` and `/account/delete`):

| Group | Exact Endpoints | Role |
| --- | --- | --- |
| **Profile Pinning** | `/session/profile` | Mandatory first request locking `chirp-room-security-v1` |
| **Onboarding, Auth & Deletion** | `/register`, `/recover`, `/request`, `/activate/challenge`, `/activate`, `/login/challenge`, `/login`, `/logout`, `/account/delete/challenge`, `/account/delete` | Application & 64-hex receipt check, activation, TLS-bound ML-KEM-1024 + HMAC login (`only_if_idle`), and self-service account deletion (`1 / 5s` rate limit, `LAST_ADMIN` guard; `200 /account/delete` returns exact 1-byte **CBOR `null` (`0xf6`)** rather than `{}`) |
| **Devices, Directory & Sync** | `/me`, `/devices`, `/revoke`, `/status/targets`, `/status`, `/sync/get`, `/sync/put`, `/profiles`, `/profile/name`, `/profile/avatar`, `/profile/avatar/set`, `/profile/avatar/delete` | Own profile, device list, self-revocation, bounded CBOR-seq directory, 32B challenged snapshots, CAS Trust Store v1 sync, nickname & avatar (≤ 5 MB, ≤ 8192px, ≤ 32 MP) |
| **In-Room SAS & Pairing** | `/sas/open`, `/sas/join`, `/sas/send`, `/sas/next`, `/sas/cancel`, `/sas/decline`, `/pair`, `/pair/pickup` | In-room 4-packet PQ-SAS bound to 6-field `room_context` (10m) and own-device pairing (5m relay & single-use pickup) |
| **Lobby, Rooms & Signal** | `/state`, `/events`, `/room/preflight`, `/room/reserve`, `/room/heartbeat`, `/room/leave`, `/room/events`, `/room/signal` | Lobby state/stream, room preflight & reservation (requires `voice_profile="chirp-voice-tree-v2"`, 10-slot cap, ~2s heartbeat / ~6s TTL), ordered room stream, bidirectional LiveKit `protocol 16` signaling proxy (optional `Chirp-Media-SDK` header) |
| **Group, Trust Reports & Rotation** | `/room/group/report`, `/room/group/state`, `/room/group/pair`, `/room/group/abort`, `/room/group/offer`, `/room/group/offers`, `/room/group/consent`, `/room/group/consents`, `/room/group/packages`, `/room/group/publish`, `/room/group/welcome`, `/room/group/ready`, `/room/group/readies`, `/room/group/accept`, `/room/group/permit`, `/room/group/chat` | Eligibility (`eligible` / `unavailable` / `blocked`), `pqKK`, OpenMLS staging, 26B/42B trust boxes, seamless rotation `Q` exchange (`readies`) & 35B `rotate_boxes` (`accept` → `switch.rotate_init`), 1s permit renewal (37B `audio_boxes` + 42B `trust_boxes`), and deniable chat |
| **Attachment Control** | `/files/reserve`, `/files/catalog`, `/files/state`, `/files/ticket`, `/files/pause`, `/files/complete`, `/files/cancel`, `/files/received`, `/files/events` | Roster-locked reservation (15m TTL), catalog & chunk-digest queries, single-use outer chunk tickets, state updates, and self-reported receipt |
| **Admin (Read)** | `/admin/settings`, `/admin/requests`, `/admin/members`, `/admin/rooms` | 4 read routes taking `{}` with no second confirmation |
| **Admin (Write · 428)** | `/admin/registration`, `/admin/approve`, `/admin/reject`, `/admin/reset-name`, `/admin/ban-account`, `/admin/ban-device`, `/admin/room/{kick,create,rename,description,password,clear-password,delete}`, `/admin/maintenance` | 14 write routes returning `428 {challenge, operation, digest}` (60s) on first call; resubmit exact bytes with `Chirp-Intent: <64-hex>` |

### Optional `/room/signal` Header: `Chirp-Media-SDK`

So LiveKit `v1.14.1` can recognize each client media stack and select **DTLS 1.3 + `X25519MLKEM768`**, [`internal/httpapi/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) accepts a strictly allowlisted single-value optional header `Chirp-Media-SDK` on `/room/signal`:

| `Chirp-Media-SDK` Value | Mapped LiveKit `ClientInfo.SDK` | Notes |
| --- | --- | --- |
| `swift` | `ClientInfo.SWIFT` | macOS / iOS / iPadOS (LiveKit Swift + FFI `0.20.0`) |
| `android` | `ClientInfo.ANDROID` | Android (LiveKit Android `2.32.0` + FFI `0.20.0`) |
| `windows` | `ClientInfo.GO` | Windows (LiveKit Go SDK + Pion DTLS `v4.0.4`) |
| Omitted | `ClientInfo.UNKNOWN` | Backwards-compatible default |
| Empty, duplicate, or any other value | Rejected with `400` | Case-sensitive; never forwarded raw and never affects authorization |

## 4. HTTP Status & Error Mapping

| HTTP | Error Body | Meaning & Client Handling |
| --- | --- | --- |
| `400` | `INVALID` / `RESERVED_NICKNAME` | Malformed CBOR/field/size; nickname contains reserved label or URL |
| `403` | `DENIED` | Auth, role, room password, or entry invalid (does not alone prove ban) |
| `404` | `NOT_FOUND` | Unknown path, object, or version |
| `409` | `PROFILE_REQUIRED` / `PROFILE_MISMATCH` / `LOGIN_EXPIRED` / `LAST_ADMIN` / `SAS_PEER_BUSY` / `ROUND_REPLACED` / `ROOM_FULL` / `CONFLICT` | Missing/mismatched profile; login superseded; last usable admin cannot self-delete; SAS busy; round rotated; room full or CAS conflict |
| `413` | `ATTACHMENT_QUOTA` / `DIRECTORY_LIMIT` | Attachment quota or authorization directory stream limit exceeded |
| `415` | Empty | Wrong `Content-Type` |
| `428` | `{challenge, operation, digest}` | 60-second admin second-confirmation challenge |
| `429` / `503` | `BUSY` / `MAINTENANCE` | Rate limit or password/avatar worker busy (backoff); site in maintenance |
| `500` | `INTERNAL` | Inspect server JSONL logs with sanitized timestamp, step, and build |

## 5. Shared Rust Native Library C ABI (`CHIRP_FRAME_ABI = 2`)

[`Client/apple/MLS/native/include/ChirpMLSNative.h`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h) exposes two orthogonal APIs to Swift, Kotlin/JNI, and Windows Go/C#:

1. **Control bus `chirp_mls_call`**: One `ChirpMLSContext` per site session; big-endian `uint64` scalars, 32B IDs, 48B digests, deterministic CBOR lists.
   - Return codes: `0` OK, `-1` rejected, `-2` internal failure or caught panic (immediately disable and clean up the admission).
   - Ownership: Free every non-empty output buffer (including error strings) exactly once via `chirp_mls_buffer_free`; never log inputs or outputs.
   - Operations (`CHIRP_*`):
     - Identity, backup & tunnel: `1–12` (account/device/certs/revoke/delegation/manifest/v2 backup), `20–28` (PQ TLS 1.3, exporter, login, status verification, online expiry), `30–38` (4-packet PQ-SAS & pairing candidate).
     - Room, staging & chat: `40–46` (enter, `pqKK`, remove, leave, retire), `50–54` (prepare, consent, build, `ACTIVATE`, `DISCARD`), `57–60` (chat & `VERIFY_READY`), `63–69` (`ROUND_START`, `PERMIT_BEGIN/FINISH`, `AUTH_BEGIN/FINISH`, `SWITCH_BEGIN`, `SUSPEND`; `55, 56, 61, 62` permanently retired).
     - **Room Security & Seamless Rotation (`70–76`)**: `70 TRUST_SET` (set 2B verified mask → `row_rev`), `71 TRUST_READY` (seal 26B candidate boxes), `72 TRUST_CHECK` (final check before `accept`), `73 TRUST_VIEW` (active verification view; never conveys media permission), `74 ROTATE_CHALLENGE` (32B challenge `Q`), `75 ROTATE_REPORT` (seal 35B `rotate_boxes`), `76 ROTATE_ACTIVATE` (atomically install same-roster round, initial permit, and initial proofs).

2. **Zero-copy voice hot path `chirp_voice_*`**: Lock-independent real-time audio path (`acquire`, `bind`, `intent`, `frame`, `valid`, **`valid_source`**, `permitted`, `unbind`, `revoke`, `take_switch_drops`).
   - Tx accepts `1–4096 B` (Apple caps at `≤ 1070 B`) with `len + 30 B` output; Rx accepts `31–4126 B` with `len - 30 B` output.
   - **`chirp_voice_valid_source(binding, receipt, source_round[32], *remaining_ms)`**: Rx-only check returning the exact active or grace round ID and whole milliseconds remaining without renewing or consuming the receipt; zeros outputs and drops on failure.
   - **Sleep-aware monotonic clocks**: `mach_continuous_time` (Apple), `CLOCK_BOOTTIME` (Android/Linux), `QueryInterruptTimePrecise` (Windows).

| `chirp_voice_frame` Code | Meaning & Host Action |
| --- | --- |
| `0 OK` | Check written bytes and re-check `chirp_voice_valid` (or `chirp_voice_valid_source` on Rx) immediately before handoff |
| `1 STALE` | Duplicate, expired, or outside 32-slot / 500 ms window; drop silently |
| `2 DENIED` | Binding, intent, capture round, or permit mismatch; drop |
| `3 AUTH` | Tag failure or ambiguous cross-round match; drop |
| `4 BUFFER` | Invalid buffer/capacity; never reuse allocated frame index |
| `5 TX_EXHAUSTED` | 65,536 frames spent for this round; pause Tx until next rotation |
| `6 INTERNAL` | Rust closed & wiped voice session; immediately stop all directions and clean up |
| `7 BUSY` | Contended lock or 64 failures/sec rate guard; drop packet to avoid stalling other tracks |

---

**Source references**: [`internal/httpapi/server.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) · [`internal/httpapi/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) · [`internal/httpapi/directory.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [`internal/httpapi/transfers.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/transfers.go) · [`internal/httpserver/home.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/home.go) · [`Client/apple/MLS/native/include/ChirpMLSNative.h`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h) · [`Client/apple/MLS/native/src/voice/ffi.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/ffi.rs)
