---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: "Chirp V6 system architecture overview: single-host topology, nested post-quantum TLS 1.3 tunnel with mandatory chirp-room-security-v1 pinning, route boundaries, eligibility auto-admission, four event/query streams, SQLite schema 102, and restart semantics."
---

# System Architecture & PQ Tunnel

Chirp V6 is designed around three principles: **single-host operability, end-to-end post-quantum authentication, and strict client-side content encryption**. A standard self-hosted deployment runs the Go core server `app` (outer gateway, inner post-quantum TLS 1.3 tunnel, and a single [SQLite](https://en.wikipedia.org/wiki/SQLite) `schema 102` database) alongside LiveKit `v1.14.1` as a blind media [SFU](https://en.wikipedia.org/wiki/WebRTC), fronted by Nginx (or bundled SWAG) for public HTTPS.

<NetworkTopologyDiagram />

## Modules & Data Flows

<ArchitectureMap />

## Nested Post-Quantum TLS 1.3 Tunnel & Profile Pinning {#pq-tunnel}

When a client connects to a site, it establishes two nested layers: an **outer** HTTPS/WSS connection that traverses the reverse proxy, and an **inner** pure post-quantum [TLS 1.3 (RFC 8446)](https://datatracker.ietf.org/doc/html/rfc8446) handshake executed directly between the client’s `rustls 0.23` stack and Go’s `crypto/tls` over binary WebSocket frames, multiplexing [HTTP/2](https://en.wikipedia.org/wiki/HTTP/2) (`h2`) inside.

<PqTunnelDiagram />

### Inner Handshake & Mandatory First-Request Rules

1. **Connection Link & Discovery Verification**: After parsing `chirp://connect?v=6&origin=...&sid=...&root=...`, the client requests `GET /.well-known/chirp/v6` over outer HTTPS (rejecting all redirects) and passes the pinned root fingerprint, raw root public key, root cert, root-signed delegation, online-signed manifest, and locally persisted minimum generation floor to the Rust core for verification.
2. **Singleton Post-Quantum Suite (Zero Downgrade)**: Inner TLS 1.3 accepts only one exact suite: **`TLS_AES_256_GCM_SHA384 (0x1302)`**, **[`ML-KEM-1024 (0x0202)`](https://csrc.nist.gov/pubs/fips/203/final)**, server **[`ML-DSA-87 (0x0906)`](https://csrc.nist.gov/pubs/fips/204/final)**, and ALPN **`h2`**. Session resumption and 0-RTT are disabled, and only the server presents a certificate (verified live during the handshake rather than trusting outer discovery’s `online_der`).
3. **Mandatory Profile Declaration (`chirp-room-security-v1`)**: The very first HTTP/2 request on every new tunnel must be **`POST /session/profile`** carrying the exact 32-byte deterministic [CBOR (RFC 8949)](https://datatracker.ietf.org/doc/html/rfc8949) body `{"profile":"chirp-room-security-v1"}`, and the client verifies a byte-identical 32-byte echo. Calling any other route first fails with `409 PROFILE_REQUIRED`; any mismatch fails with `409 PROFILE_MISMATCH`. No fallback or protocol negotiation exists.
4. **48-Byte Channel Binding**: Once authenticated, both sides derive a 48-byte exporter using label `EXPORTER-Chirp-v6-binding` and deterministic CBOR context `[sid, origin]`. Activation, login, and account-deletion HMACs all bind to this exporter—switching tunnels requires fresh discovery, handshake, profile pinning, and a new challenge.
5. **Framing & Timeout Limits**: Outer WebSocket caps uplink at `256 KiB` and downlink at `64 KiB`; server inner handshake timeout is `10s`; HTTP/2 enforces max `32` concurrent streams, `256 KiB` max frame size, `ReadIdleTimeout 20s`, `PingTimeout 10s`, `WriteByteTimeout 15s`, and `5m` idle timeout.

::: tip Boundary Between Tunnel Encryption and E2EE
The inner PQ tunnel terminates between **the client device and the Go server**, shielding `/login`, `/room/signal`, and `/admin/*` from reverse proxies and intermediate networks. Go still observes control-plane metadata at the tunnel endpoint, while room **voice, text, images, and attachments** are end-to-end encrypted on member devices before entering any transport.
:::

## Inside vs. Outside the Tunnel

| Plane | Inside Inner HTTP/2 (`POST` via `/v6/tunnel`) | Outside the Tunnel (Public HTTPS / UDP) |
| --- | --- | --- |
| **Profile & Identity** | `/session/profile`, `/register`, `/recover`, `/request`, activation & login, `/logout`, `/account/delete*`, `/me`, `/devices`, `/revoke`, `/status`, `/status/targets`, `/sas/*`, `/pair*`, `/sync/*`, `/profile*` | `GET /.well-known/chirp/v6`, `GET /v6/tunnel` (WSS upgrade), `GET /livez`, `GET /healthz`, static Coast homepage `/` & `/assets/*` |
| **Rooms & Chat** | `/state`, `/events`, `/room/preflight`, `/room/reserve`, `/room/heartbeat`, `/room/leave`, `/room/events`, `/room/group/*` (eligibility, pairwise setup, rekeying, encrypted trust reports, permits, chat) | **None** (strictly confined inside the tunnel) |
| **Voice Media** | `/room/signal` (bidirectional 4-byte length-prefixed protobuf with optional `Chirp-Media-SDK` header, proxied by Go to internal `ws://livekit:7880/rtc/v1`) | Direct client ↔ LiveKit `7882/UDP` WebRTC media (transport prefers **DTLS 1.3 + `X25519MLKEM768`**, content independently encrypted per frame with PQ-derived keys); `/rtc` is never publicly exposed |
| **Attachments** | `/files/*` (reserve, catalog, tickets, progress, pause, complete, cancel, receipt, `/files/events`) plus encrypted descriptors & thumbnails inside chat | Client ↔ Nginx ↔ Go `PUT/GET /v6/transfers/{64-hex}/chunks/{index}` (single-use HMAC tickets, ≤ `1 MiB` ciphertext chunks, `Range 206`) |
| **Administration** | `/admin/*` (4 read endpoints + 14 write endpoints with 428 confirmation) | Host-local CLI only (`chirp init`, `init-demo`, `invite`, `admin bootstrap`, `rotate-online-key`); outer `/admin` returns `404` |
| **Clock Sync** | — | Direct [NTP](https://en.wikipedia.org/wiki/Network_Time_Protocol) `123/UDP` (drift > 2s blocks login and device pairing) |

## WebRTC Media Transport & Hybrid PQ DTLS 1.3 {#media-dtls-pq}

Alongside the pure post-quantum `ML-KEM-1024 + ML-DSA-87` inner control tunnel, Chirp also upgrades the direct `7882/UDP` WebRTC media hop between clients and the LiveKit SFU to **[DTLS 1.3 (RFC 9147)](https://www.rfc-editor.org/rfc/rfc9147.html)** with hybrid post-quantum **[`X25519MLKEM768` (RFC 10024)](https://www.rfc-editor.org/rfc/rfc10024.html)** key exchange ([IANA TLS Supported Groups](https://www.iana.org/assignments/tls-parameters/tls-parameters.xhtml#tls-parameters-8) code point `0x11ec`):

<MediaDtlsHybridDiagram />

- **Strict SDK header mapping on `/room/signal`**: When opening `/room/signal`, clients may send an optional single lowercase header `Chirp-Media-SDK` (`swift`, `android`, or `windows`). Go gateway [`internal/httpapi/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) maps it onto LiveKit’s `ClientInfo.SDK` enum (`SWIFT`, `ANDROID`, and `GO`, since Windows media runs on the LiveKit Go SDK). The raw header is never forwarded and never grants authorization; omitting it defaults to `UNKNOWN`, while empty, duplicate, or unknown values fail with `400`.
- **LiveKit `1.14.1` hybrid PQ server answer**: Recognizing those SDKs, LiveKit `v1.14.1` answers as DTLS Server on `7882/UDP` and selects **`DTLS 1.3 (0xFEFC)`** plus **`X25519MLKEM768 (0x11ec)`** (sending a `1120`-byte hybrid server key share in `ServerHello`).
- **Three-platform stacks & classical fallback**: Apple and Android rely on WebRTC `150.7871.10` default groups; Windows builds its private media engine via [`Client/windows/scripts/Prepare-LiveKit.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) with **Pion DTLS `v4.0.4`** preferring `X25519MLKEM768 → X25519 → P-256 → P-384`. All three platforms retain classical `X25519` fallback for interoperability.
- **Strictly orthogonal to voice E2EE**: Hybrid PQ DTLS 1.3 protects the **client-to-SFU transport hop** (SRTP key establishment and harvest-now-decrypt-later mitigation). Every Opus voice frame is already independently encrypted end-to-end under **OpenMLS `0x0022` + the 16-level binary key tree** before leaving the device—LiveKit never sees plaintext audio, and DTLS group selection cannot weaken E2EE.

## Eligibility Auto-Admission, Smooth Staging & Four Streams

<AuthAndJoinSequence />

Every room holds at most **`10` slots (including waiting newcomers)**. Under `chirp-room-security-v1`, **eligibility to communicate is decoupled from manual human verification**: legitimate devices verified against the site’s authorization directory with no ban or identity conflict report `eligible` and automatically queue for group staging, pinning new peers locally on first successful build (TOFU). Meanwhile, existing formal members keep talking, chatting, transferring files, and seamlessly rotating keys without interruption.

<GroupStateMachineDiagram />

### Four Concurrent Streams & Directory Queries

The client drives multiple streams concurrently over one inner HTTP/2 connection (event streams and the authorization directory use unframed `application/cbor-seq`, split strictly on complete CBOR item boundaries):

| Endpoint | Purpose | Key Constraints |
| --- | --- | --- |
| `/events` | Lobby snapshot stream (own profile, rooms, formal members, waiting counts, maintenance state, in-room SAS invites) | Display only; slot ownership is governed exclusively by `/room/reserve` write transactions |
| `/room/events` | Ordered per-`entry_id` room stream (waiting, handshakes, staging, seamless `switch`, chat) | Exactly one active stream per `entry_id`; stream drop ends admission; snapshots alone never activate a round |
| `/files/events` | Attachment catalog revision notifications | Triggers catalog/state refresh upon revision increment |
| `/status/targets` & `/status` | `/status/targets` streams the bounded site-wide target list in finite CBOR-seq chunks; `/status` signs a 60-second challenged snapshot per device | `/status/targets` caps at `2304` parts, `8 MiB`, `12s` timeout; `/status` refreshes every 20s against local anti-rollback history |

## Identifier System & Storage Semantics

### Core Identifiers

| Identifier | Shape & Lifecycle |
| --- | --- |
| `origin`, `sid`, `root` | Exact HTTPS origin, random 32B site ID, and offline root SHA-384 fingerprint—together pinning site identity |
| `account_id`, `device_id` | Random 32B identifiers; peer trust also pins 48B account `root_hash` and 48B leaf COSE cert SHA-384 |
| `room_id` | `1–64` case-sensitive ASCII `[A-Za-z0-9_-]` (default lobby `friends`); preserved across renames |
| `session`, `entry_id` | Continuous visit shares `session`; each admission receives a fresh `entry_id` (rejoining mints a new one) |
| `roster_revision` | Increments only when formal members are added, removed, or replaced; untouched by waiting, media aliases, or routine rotations |
| `round`, `confirmation` | Each candidate round gets a fresh `round` ID; clients derive a 48B `confirmation` tying intent and epoch authenticator |
| Media alias | Random LiveKit participant identity assigned by Go only to formal members; queued in `session_cleanup` via DB trigger on exit |
| `file_id`, `transfer_id` | Sender-generated 32-hex lowercase UUID bound in AAD vs. server-assigned 64-hex outer transfer URL handle |

### Server Storage (SQLite `schema 102`) & Restart Semantics

The server stores all persistent state in a single WAL-mode SQLite database with foreign keys enabled: **`chirp.db` (`PRAGMA user_version = 102`)**, with no in-place migration from `schema 101` or V5:

- **Durable tables**: site identity & online generations, registration/maintenance settings, applications, member profiles & avatars, device certificate chains & global public-key uniqueness index, permanent bans & self-revocation statements, encrypted trust-store sync ciphertext & version, rooms & Argon2id room password hashes, deletion tombstones, and the new **`retired_identifiers`** table (populated by the `erase_member` trigger when a user self-deletes an account—wiping profile, devices, sync data, and uploaded records while keeping only unlinked 48B SHA-384 digests to block key/ID reuse).
- **Independent Demo / App Review Mode**: `chirp init-demo` additionally signs a root-backed `data/keys/demo-recovery` manifest. Only when launched with `chirp serve --demo` does the server allow automatic recovery approval exclusively for the three pre-generated demo root keys (see [Independent Demo & App Review Site](/en/hosting/app-review)).
- **Runtime & in-memory state**: active logins, pairing pickups, room reservations/admissions, `session_cleanup` media removal queue (drained in batches of up to 128 with ≥ 5s retry backoff), and attachment metadata live in SQLite; login/deletion challenges, 428 intents, SAS relays, eligibility reports, group candidates, encrypted trust-report caches, event queues, and single-use transfer tickets **exist only in Go RAM**. No chat history is ever persisted on disk.
- **Startup reset (`ResetRuntime`)**: After acquiring an exclusive lock on the data directory and before listening publicly, `chirp serve` resets all stale logins, uncollected pairings, and in-flight transfers in one transaction (`expired` if past TTL, `delivered` if already completed, otherwise `cancelled`). Restarting never resumes prior calls, and sharing a database file cannot let a second process take over live rooms.

---

**Source references**: [`internal/httpserver/tunnel.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go) · [`internal/httpapi/server.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) · [`internal/httpapi/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) · [`internal/httpapi/directory.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [`internal/store/schema.sql`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/schema.sql) · [`internal/store/account_deletion.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go) · [`internal/group/hub.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go)
