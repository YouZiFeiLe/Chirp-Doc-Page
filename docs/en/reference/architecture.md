---
description: "Chirp V6 system architecture: single-host topology, inner post-quantum TLS 1.3 tunnel over WSS, inside vs outside route split, smooth waiting-room admission, four event streams, SQLite schema 101, and restart semantics."
---

# Architecture & Post-Quantum Tunnel

Chirp V6 is designed around **single-host operability, full post-quantum authentication, and strict end-to-end room confidentiality**. A standard self-hosted server runs the Go core `app` (outer gateway, inner post-quantum TLS 1.3 tunnel, and single SQLite `schema 101` database) alongside LiveKit `v1.13.11` (SFU) behind Nginx or bundled SWAG.

<NetworkTopologyDiagram />

## End-to-End Component Map

<ArchitectureMap />

## Self-Built Post-Quantum TLS 1.3 Tunnel {#pq-tunnel}

When a client taps **Connect**, transport establishment happens in two distinct layers: an **outer** standard HTTPS/WSS hop through Nginx, and an **inner** post-quantum TLS 1.3 + HTTP/2 (`h2`) session negotiated directly between the client's `rustls 0.23` and Go's `crypto/tls` over binary WebSocket messages.

<PqTunnelDiagram />

### Inner Handshake Constraints

1. **Connection Code & Discovery Check**: The client parses `chirp://connect?v=6&origin=...&sid=...&root=...`, fetches `GET /.well-known/chirp/v6` over plain HTTPS (refusing any redirect), and passes the pinned root fingerprint, raw root public key, root cert, root-signed delegation, online-signed manifest, and local generation floor to Rust for verification.
2. **Single Locked Post-Quantum Suite**: Inner TLS 1.3 accepts exclusively **`TLS_AES_256_GCM_SHA384 (0x1302)`**, **`ML-KEM-1024 (0x0202)`**, **`ML-DSA-87 (0x0906)`**, and ALPN **`h2`**. Session resumption and 0-RTT are disabled; only the server presents a certificate, verified directly during the handshake (never trusting discovery's `online_der` alone).
3. **48-Byte Channel Binding**: Both endpoints export 48 bytes via `EXPORTER-Chirp-v6-binding` with deterministic CBOR context `[sid, origin]`. Activation and login challenge HMACs bind directly to this value so proofs cannot be replayed across tunnels.
4. **Limits & Timeouts**: WebSocket messages cap at `256 KiB` inbound / `64 KiB` outbound; server handshake timeout is `10s`; HTTP/2 allows at most `32` concurrent streams, `256 KiB` max read frame, `ReadIdleTimeout 20s`, `PingTimeout 10s`, `WriteByteTimeout 15s`, and `5m` idle timeout.

::: tip Tunnel vs End-to-End Encryption Boundary
The inner PQ tunnel terminates between **the client device and the Go server** — hiding `/login`, `/room/signal`, and `/admin/*` from Nginx and transit networks, while Go reads control-plane metadata at tunnel termination. Room **voice, chat, images, and files** are encrypted end-to-end by member devices *before* entering the tunnel or LiveKit.
:::

## Inside vs Outside the Tunnel

| Domain | Inside Tunnel (Inner HTTP/2 `POST` via `/v6/tunnel`) | Outside Tunnel (Public HTTPS / Direct UDP) |
| --- | --- | --- |
| **Identity & Profile** | `/register`, `/recover`, `/request`, activation & login, `/logout`, `/me`, `/devices`, `/revoke`, `/status`, `/sas/*`, `/pair*`, `/sync/*`, `/profile*` (incl. avatars) | `GET /.well-known/chirp/v6`, `GET /v6/tunnel` (WSS upgrade), `GET /livez`, `GET /healthz`, optional `/` & `/assets/*` |
| **Rooms & Chat** | `/state`, `/events`, room check/reserve/heartbeat/leave, `/room/events`, `/room/group/*` (waiting reports, `pqKK`, rekeying, permits, audio status, chat) | **None** |
| **Voice Media** | `/room/signal` (bidirectional 4-byte length-prefixed protobuf stream proxied by Go to private `ws://livekit:7880/rtc/v1`) | Direct client ↔ LiveKit `7882/UDP` encrypted voice frames; no public `/rtc` |
| **Attachments** | `/files/*` (reserve, list, ticket, progress, pause, complete, cancel, received, `/files/events`) plus encrypted descriptors/thumbnails inside chat | `PUT/GET /v6/transfers/{64-hex}/chunks/{index}` (single-use HMAC Bearer ticket, `≤ 1 MiB` chunk, `Range 206`) |
| **Space Management** | `/admin/*` (4 read + 14 two-step 428 write routes) | Host-local CLI only (`chirp init` / `invite` / `admin bootstrap` / `rotate-online-key`); outer `/admin` returns `404` |
| **Clock Sync** | — | Direct client NTP `123/UDP` (skew > 2s gates login & authorization) |

## Login, Smooth Waiting Room & Event Streams

<AuthAndJoinSequence />

Rooms hold at most **`10` slots (admitted + waiting)**. Holding a reservation, becoming an admitted member, and attaining local media readiness are three distinct phases: active members continue talking, chatting, transferring files, and rotating keys while waiting newcomers finish mutual PQ-SAS verification.

<GroupStateMachineDiagram />

### Four Concurrent Streams & Queries

Streams run concurrently on one HTTP/2 connection using delimiter-free `application/cbor-seq`:

| Path | Payload | Key Rules |
| --- | --- | --- |
| `/events` | Lobby snapshot (profile, rooms, admitted members, waiting count, maintenance, invites) | Display only; reservations re-verify capacity atomically |
| `/room/events` | Ordered stream bound to one `entry_id` (roster, handshakes, `switch`, chat) | Strictly one stream per `entry_id`; stream drop triggers room removal; snapshots never activate rounds |
| `/files/events` | Attachment directory revision notifications | Triggers fresh list/status fetch |
| `/status` | 32-byte challenged COSE_Sign1 device authorization snapshot | Polled every 20s (not a stream), validated against local anti-rollback history |

## Identifiers, Storage & Restart Semantics

| Identifier | Shape & Lifecycle |
| --- | --- |
| `origin`, `sid`, `root` | Verbatim HTTPS origin, 32B random site ID, SHA-384 of site root public key |
| `account_id`, `device_id` | 32B random IDs; device verification also pins the 48B SHA-384 leaf COSE cert digest |
| `room_id` | `1–64` case-sensitive ASCII `[A-Za-z0-9_-]` (default `friends`); stable across renames |
| `session`, `entry_id` | Shared across one continuous call (`session`) vs per-visit entry (`entry_id`, new on rejoin) |
| `roster_revision` | Increments only when admitted membership changes (not on waiting, aliases, or routine rotation) |
| `round`, `confirmation` | Fresh candidate round ID; 48B `confirmation` derived from intent + OpenMLS epoch authenticator |
| Media alias | Random LiveKit identity issued only to admitted members; queued to `session_cleanup` on delete |
| `file_id`, `transfer_id` | Client-generated 32-hex UUID (enters AAD) vs server 64-hex transfer path ID |

### Server Persistence & Startup Cleanup

The server maintains a single WAL-mode SQLite database **`chirp.db` (`PRAGMA user_version = 101`)**:
- **Durable tables**: site & generation, registration/maintenance settings, requests & approvals, profiles/avatars, device chains & public-key uniqueness index, permanent bans & signed revocations, sealed friend sync table & version, rooms & Argon2id room password hashes.
- **Runtime / memory-only**: login challenges, 428 admin intents, SAS relays, waiting reports, candidate rounds, event queues, and single-use chunk tickets live **only in Go memory** (no durable chat history). Admitted-entry delete triggers insert into `session_cleanup` (drained in batches of ≤ 128 to LiveKit with ≥ 5s failure backoff).
- **`ResetRuntime` on startup**: After acquiring an exclusive data-dir lock, `chirp serve` atomically terminates prior logins, unclaimed pairings, and active attachment transfers (`expired` / `delivered` / `cancelled`) before serving. **Restarts always require rejoining rooms, and sharing a DB file cannot fail over active calls.**

---

**Source references**: [`internal/httpserver/tunnel.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go) · [`internal/store/schema.sql`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/schema.sql) · [`internal/store/instance.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go) · [`internal/group/hub.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go) · [`internal/httpapi/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go)
