---
description: "Complete Chirp V6 HTTP/CBOR/COSE API and Rust Native C ABI (CHIRP_FRAME_ABI = 2) reference: outer routes, inner PQ TLS 1.3 parameters, request caps, endpoint directory, error map, and voice frame codes."
---

# V6 API & Native ABI Reference

This specification summarizes Chirp V6's **outer public routes, inner post-quantum TLS 1.3 + deterministic CBOR / COSE_Sign1 rules, complete tunneled endpoint catalog, HTTP error map**, and the shared Rust core **C ABI (`CHIRP_FRAME_ABI = 2`)**.

## 1. Outer Public Routes (Visible to Nginx)

No outer route accepts query parameters; only `/` and `/assets/*` accept `HEAD`:

| Method & Path | Response / Behavior |
| --- | --- |
| `GET /`, `HEAD /` | Bilingual static landing page (`Accept-Language` → zh-Hans or en, with `Content-Language` & `Vary`) |
| `GET /assets/*`, `HEAD /assets/*` | Allowlisted static assets: `home.css`, `chirp.png`, `tide.avif`, `tide-night.avif`, `tide.jpg` |
| `GET /livez` | `200` when HTTP process responds |
| `GET /healthz` | `200` only if online cert is valid and in-memory key generation matches DB; else `503` |
| `GET /.well-known/chirp/v6` | `200 application/cbor` map `{root, root_der, online_der, delegation, manifest}` (all byte strings); `503` on cert/gen failure |
| `GET /v6/tunnel` | Binary WebSocket upgrade carrying inner PQ TLS 1.3 stream |
| `PUT /v6/transfers/{64-hex}/chunks/{index}` | Upload full ciphertext chunk (`≤ 1 MiB`, single-use HMAC Bearer ticket); `204` |
| `GET /v6/transfers/{64-hex}/chunks/{index}` | Download full chunk or single `Range` (single-use ticket); `200` or `206` |

## 2. Inner PQ Tunnel & Deterministic CBOR

### Locked Inner TLS 1.3 Parameters

| Version | Ciphersuite | Key Exchange | Server Signature | ALPN | Channel Exporter |
| --- | --- | --- | --- | --- | --- |
| `TLS 1.3` | `TLS_AES_256_GCM_SHA384` (`0x1302`) | `ML-KEM-1024` (`0x0202`) | `ML-DSA-87` (`0x0906`) | `h2` | 48B `EXPORTER-Chirp-v6-binding` (context `C([sid, origin])`) |

- Server-auth only, no session resumption / 0-RTT; SNI = origin host (blank for IP).
- WS limits: `256 KiB` read / `64 KiB` write; `10s` handshake timeout; HTTP/2: max `32` streams, `256 KiB` frame, `ReadIdleTimeout 20s`, `PingTimeout 10s`, `WriteByteTimeout 15s`, `5m` idle.

### Inner Encoding & Request Body Caps

- Every inner request is **`POST`** without `/v6` prefix or query string. Content-Type must be exact `application/cbor` (except `/room/signal` using `application/vnd.chirp.signal` 4B big-endian length-prefixed protobuf).
- Empty arguments must send `a0` (`{}`); empty bodies fail with `400`.
- Strict deterministic CBOR: sorted keys, re-encoded byte comparison, rejecting unknown/duplicate keys, indefinite lengths, extra tags, or trailing bytes; max nesting `16`, max `32` pairs/items; responses cap at `257 KiB`. Event streams use delimiter-free `application/cbor-seq`.

| Routes | Max CBOR Body |
| --- | --- |
| `/sas/next`, `/sas/join`, `/sas/cancel`, `/sas/decline` | `256 B` |
| `/room/group/report` | `4 KiB` |
| `/sas/send`, `/room/group/pair` | `5 KiB` |
| `/sas/open` | `8 KiB` |
| `/room/group/chat` | `17 KiB` (`≤ 16 KiB` packet) |
| `/room/group/offer` | `36 KiB` (`≤ 32 KiB` KeyPackage) |
| `/room/group/publish` | `257 KiB` (`≤ 256 KiB` Welcome) |
| All other inner CBOR routes | `256 KiB` |

### COSE_Sign1 Identity Objects (Tag 18)

Protected header `{1: -50}` (ML-DSA-87), unprotected `{}`, empty external AAD, payload `[6, kind, sid, origin, ...]`:

| `kind` | Signer | Remaining Payload Elements |
| --- | --- | --- |
| `delegation` | Offline Site Root | `generation, not_before, not_after, online_verify_pk` |
| `manifest` | Online Site Key | `generation, SHA-384(delegation.cose)` |
| `device` | Account Root / Parent | `account_id, device_id, parent_digest, sign_pk, login_pk, peer_pk` |
| `revoke` | Sibling Device | `account_id, issuer_cert_digest, target_device_id, target_cert_digest` |
| `device-status` | Online Site Key | `generation, challenge(32B), issued_at, refresh_at, expires_at, revision, account, account_root, device, cert_chain, banned, revoked, evidence` |

## 3. Tunneled Endpoint Directory

| Group | Endpoints | Purpose |
| --- | --- | --- |
| **Auth & Enrollment** | `/register`, `/recover`, `/request`, `/activate/challenge`, `/activate`, `/login/challenge`, `/login`, `/logout` | Registration/recovery receipts, activation, TLS-bound ML-KEM-1024 + HMAC-SHA384 login (incl. `only_if_idle`) |
| **Devices, Sync & Profile** | `/me`, `/devices`, `/revoke`, `/status`, `/sync/get`, `/sync/put`, `/profiles`, `/profile/name`, `/profile/avatar` | Device management, self-revocation, 32B challenged auth snapshots, CAS encrypted friend sync, profile/avatars (`≤ 5 MB`, `≤ 8192px`, `≤ 32 MP`) |
| **PQ-SAS & Pairing** | `/sas/{open,join,send,next,cancel,decline}`, `/pair`, `/pair/pickup` | 4-packet friend verification (`10m`) & own-device pairing (`5m`) |
| **Lobby, Rooms & Signal** | `/state`, `/events`, `/room/{check,reserve,heartbeat,leave,events,signal}` | Lobby directory, 10-slot reservation/heartbeat (`~2s`/`~6s`), ordered room stream, single-PeerConnection LiveKit `protocol 16` signaling proxy |
| **Group, Permits & Chat** | `/room/group/{report,pair,offer,consent,publish,ready,accept,abort,permit,chat}` | Waiting reports, `pqKK`, OpenMLS rounds, 1s media permits (`ttl_ms ≤ 3000`, 37B `audio_boxes`), symmetric-MAC chat |
| **File Control** | `/files/{reserve,list,ticket,progress,pause,complete,cancel,received,events}` | Roster-pinned 15m transfer reservations, single-use outer chunk tickets, delivery receipts |
| **Space Mgmt (Read)** | `/admin/{settings,requests,members,rooms}` | 4 read-only admin queries (`{}` body, no 428) |
| **Space Mgmt (Write · 428)** | `/admin/{registration,approve,reject,reset-name,ban-account,ban-device,maintenance}`, `/admin/room/{kick,create,rename,description,password,clear-password,delete}` | 14 write routes: first call returns `428 {challenge, operation, digest}` (`60s`); resubmit identical CBOR bytes with `Chirp-Intent: <64-hex>` |

## 4. HTTP Status & Business Error Map

Inner errors return a deterministic CBOR text code (`428` and `ROUND_REPLACED` return CBOR maps; outer chunks return JSON/gateway responses):

| HTTP | Error Body | Client Action |
| --- | --- | --- |
| `400` | `INVALID` / `RESERVED_NICKNAME` | Fix CBOR/schema/lengths; pick a non-reserved nickname |
| `403` | `DENIED` | Check identity, role, room password, or entry validity (alone does not prove a ban) |
| `404` | `NOT_FOUND` | Missing route, object, or revision |
| `409` | `LOGIN_EXPIRED`, `SAS_PEER_BUSY`, `ROUND_REPLACED`, `ROOM_FULL`, `CONFLICT` | Re-auth, refresh invite, wait for ordered `switch`, or refresh version |
| `413` | `ATTACHMENT_QUOTA` | Attachment quota exceeded (outer 413 also check proxy `client_max_body_size`) |
| `415` | Empty | Strict `Content-Type` mismatch |
| `428` | `{challenge, operation, digest}` | 60s two-step admin intent challenge |
| `429` / `503` | `BUSY` / `MAINTENANCE` | Rate-limit / password or avatar worker busy (back off); site in maintenance |
| `500` | `INTERNAL` | Capture sanitized timestamps/steps and inspect server JSONL logs |

## 5. Shared Rust Native C ABI (`CHIRP_FRAME_ABI = 2`)

[`ChirpMLSNative.h`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h) exposes two orthogonal APIs:

1. **Control Bus (`chirp_mls_call`)**: Per-site `ChirpMLSContext`; returns `0` (ok), `-1` (denied), `-2` (internal/panic — caller must immediately tear down the room). Every non-null returned buffer (including errors) must be freed once with `chirp_mls_buffer_free` and never logged. Key operations: `40 ROOM_ENTER`, `41–43 PAIR_*`, `44 REMOVE`, `45 ROOM_LEAVE`, `46 RETIRE`, `50–52 PREPARE/CONSENT/BUILD`, `53 ACTIVATE`, `54 DISCARD`, `57–59 CHAT_*`, `60 VERIFY_READY`, `63 ROUND_START`, `64–65 PERMIT_BEGIN/FINISH`, `66–67 AUTH_BEGIN/FINISH`, `68 SWITCH_BEGIN`, `69 SUSPEND` (`55, 56, 61, 62` retired).
2. **Zero-Copy Voice Frames (`chirp_voice_*`)**: Realtime audio-thread interface (`acquire`, `bind`, `intent`, `frame`, `valid`, `permitted`, `unbind`, `revoke`, `take_switch_drops`) using sleep-aware monotonic clocks (`mach_continuous_time` on Apple, `CLOCK_BOOTTIME` on Android/Linux, `QueryInterruptTimePrecise` on Windows). TX input `1–4096 B` (`≤ 1070 B` on Apple), output `len + 30 B`; RX input `31–4126 B`, output `len - 30 B`.

| `chirp_voice_frame` Code | Meaning & Host Action |
| --- | --- |
| `0 OK` | Check written bytes; re-check `chirp_voice_valid` on the same binding before delivering |
| `1 STALE` | Duplicate, expired, or outside 32-slot / 500ms window — drop silently |
| `2 DENIED` | Binding, intent, captured round, or permit invalid — drop |
| `3 AUTH` | Tag verification failed or ambiguous round match — drop |
| `4 BUFFER` | Invalid buffer/capacity — never reuse allocated frame index |
| `5 TX_EXHAUSTED` | 65,536 frames consumed in round — pause TX until rotation |
| `6 INTERNAL` | Voice session closed internally — tear down all directions immediately |
| `7 BUSY` | Lock contention or 64/sec auth-failure budget reached — drop frame |

---

**Source references**: [`internal/httpapi/server.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) · [`internal/httprequest/cbor.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httprequest/cbor.go) · [`internal/adminhttp/admin.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/adminhttp/admin.go) · [`Client/apple/MLS/native/include/ChirpMLSNative.h`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h) · [`Client/apple/MLS/native/src/voice/ffi.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/ffi.rs)
