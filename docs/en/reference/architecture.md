---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Trace Chirp V6's three-path architecture: outer HTTPS vs. the inner pure post-quantum TLS 1.3 tunnel, Go gateway and LiveKit SFU traffic separation, and zero-downgrade invariants."
---

<script setup>
import ArchitectureMap from '../../.vitepress/theme/components/ArchitectureMap.vue'
</script>

# From app to server

You type **“Meet you at the door.”** Pip’s screen lights up—can the site administrator read those words from the server rack?

Only if the administrator is actually admitted to the room and holds that round’s group keys. Operating the server alone exposes who is in which room and when packets move, never the plaintext inside. Switch viewpoints in the diagram below to inspect what each hop actually sees.

<ArchitectureMap />

For visual clarity, the diagram omits the reverse proxy on the return leg. In practice, every device maintains its own dedicated tunnel to the site: **transport encryption terminates at the Go gateway, while room content stays encrypted end-to-end all the way to each recipient’s device.** That strict separation is what lets the server verify room passwords, process admission requests and enforce bans without ever holding a readable transcript in its database.

## Why can I sign in but hear nothing? {#routes}

Even when the entire stack runs on a single host, control signaling, bulk attachments and live audio travel along three distinct network paths. The diagram below uses default ports behind an existing Nginx reverse proxy; switch to **Voice** to see which leg bypasses the proxy completely.

<NetworkTopologyDiagram />

- **Sign-in, chat and room signaling** share the inner post-quantum tunnel over TCP 443. A host Nginx forwards it to Go at `127.0.0.1:18115`, whereas the [bundled HTTPS container](/en/hosting/http-01) reaches `app:18115` directly over the container network.
- **File transfers** split control from bulk data: the app reserves space and requests single-use tickets inside the tunnel, where the server locks the recipient set to the **admitted members** at reservation time (the request accepts no client-supplied recipient list). The app then uploads or fetches [encrypted chunks](/en/reference/attachments#path) over separate outer HTTPS requests, each carrying at most 1 MiB of ciphertext. Because the outer proxy sees paths, headers and transfer sizes, keep ticket-bearing headers out of proxy logs.
- **Voice** flows directly to LiveKit, a selective forwarding unit (SFU) that fans out each encrypted audio stream to its subscribers. In a five-person call, the speaker avoids maintaining four peer-to-peer uploads; the trade-off is that every participant must have UDP reachability to the SFU.

The [default Compose file](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) runs LiveKit directly on UDP 7882 with TCP fallback and TURN relay disabled. If everyone signs in cleanly yet hears dead silence, audit the [media address, ports and firewall](/en/hosting/operations#ports) first; if silence strikes only on one network, test another connection and review [audio settings](/en/guide/audio-and-profile).

## Why add a tunnel inside HTTPS? {#pq-tunnel}

Outer HTTPS acts like a registered envelope confirming you reached the right building (the domain); the inner pure post-quantum TLS 1.3 tunnel is the **tamper-evident titanium vault** sealed inside, to which only the Go gateway holds the matching key. Even if an operator replaces the reverse proxy or renews the public web certificate, every client still recognizes only the cryptographic imprint anchored in the site root.

<PqTunnelDiagram />

1. **Anchor trust in the connection code.** The code embeds the public address `origin`, a 32-byte site ID `sid` and the SHA-384 fingerprint of the site root public key `root`. Discovery refuses HTTP redirects and returns the raw `root` public key; the client verifies that fingerprint and root certificate, then walks the chain through the root’s delegation, the manifest signed by the online key, expiry windows and the highest accepted generation persisted locally. [Site identity and renewal](/en/reference/identity-and-pki)
2. **Upgrade to a binary WebSocket carrier.** The client issues `GET /v6/tunnel`. Once [Nginx](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml#L177) proxies the upgrade and [Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L231) accepts it, both peers treat the WebSocket strictly as a binary byte carrier.
3. **Complete the inner PQ handshake and channel binding.** The [rustls client](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/tunnel.rs#L224) validates the exact certificate [Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L87) presents during this handshake—hostname, delegated online key and signature. Both sides then export 48 bytes via `EXPORTER-Chirp-v6-binding` over the deterministic CBOR encoding of `[sid, origin]`. Activation, sign-in and account deletion challenges all bind to this exporter value; after any reconnect, a fresh challenge is mandatory. [Channel binding](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L251) · [Login proofs](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/login.go)
4. **Declare the security profile before any business traffic.** The first request on every new tunnel must be `POST /session/profile`. The client sends the 32-byte CBOR declaration for `chirp-room-security-v1` and verifies an exact echo before proceeding. On a `409` response, inspect [the first request and error cases](/en/reference/api#profile).

### Requirements for client implementations {#limits}

The inner tunnel enforces a **zero-downgrade singleton offer**: the [TLS 1.3](https://www.rfc-editor.org/rfc/rfc8446.html) handshake must advertise exactly one protocol version, key-exchange group, signature scheme, cipher suite and ALPN token. Appending even a single classical fallback triggers immediate rejection.

| Setting | Requirement |
| --- | --- |
| Key exchange and server signature | [ML-KEM-1024](https://csrc.nist.gov/pubs/fips/203/final) (`0x0202`) and [ML-DSA-87](https://csrc.nist.gov/pubs/fips/204/final) (`0x0906`) |
| Cipher suite and ALPN | `TLS_AES_256_GCM_SHA384` (`0x1302`) and `h2` for [HTTP/2](https://www.rfc-editor.org/rfc/rfc9113.html) |
| Identity | Send the site hostname as SNI. Omit SNI for an IP address. No client certificate, session resumption, pre-shared keys or 0-RTT |
| WebSocket | Binary messages only. The server reads up to 256 KiB and writes up to 64 KiB per message. Boundaries are independent of TLS records and HTTP/2 frames |
| [Go limits](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L161) | 10 seconds for the inner handshake. Up to 32 concurrent streams and 256 KiB per incoming frame. Ping after 20 seconds without reads, allow 10 seconds for a response and 15 seconds without write progress. Idle connection limit of 5 minutes |

## Why wait when the lobby shows a free spot? {#streams}

The lobby view is a point-in-time snapshot. If two members tap the last open seat simultaneously, the server settles ownership only when it atomically commits a reservation. Every room enforces a hard cap of **10 places, including people waiting**—and holding a reservation does not yet grant keys to the ongoing round.

Before admission completes, participating devices cross-check site authorization against locally known identities. An eligible newcomer queues automatically for the next group round without having to compare short codes with everyone beforehand. While the next round prepares, existing members keep talking as long as their current permits remain valid; newcomers receive traffic only after the `switch` decision takes effect. Whenever a permit lapses, the client immediately pauses traffic in the affected direction. [Room key rotation](/en/reference/e2ee-v6#rotation)

| Request on the same tunnel | What the app uses it for |
| --- | --- |
| `/events` | Replace the lobby view with the new profiles, members, waiting counts, maintenance and invitations. Only `/room/reserve` reserves a spot |
| `/room/events` | One ordered stream per entry. Process group setup, `switch` and chat in order. A snapshot can't substitute for a switch event |
| `/files/events` | A new revision means it's time to check the directory and transfer state again. Counting notifications won't measure bytes transferred |
| `/status/targets` and `/status` | Read a complete, finite directory, then request signed authorization for each device with a fresh challenge. Revoked devices can still appear in the directory |
| `/room/signal` | A two-way stream for media negotiation after admission. Audio travels separately over UDP |

See [event sequences and signaling formats](/en/reference/api#streams) and the [room coordinator](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go).

### Which ID belongs to which part of a call? {#ids}

| Identifier | When it changes |
| --- | --- |
| Account and device | [`/me`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) returns `account` and `device`, each 32 bytes. A new device on the same account has its own ID and certificate fingerprint |
| Room | The lobby lists `room_id`. [Admission requests](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sessions.go) use `room`. Renaming a room preserves the ID. The default lobby uses `friends`. IDs contain 1–64 case-sensitive ASCII letters, digits, underscores or hyphens |
| `session`, `entry_id` | Leave and return while another member stays in the room: you receive a fresh `entry_id` within the same `session`. A new session starts only after the last admitted member leaves |
| `roster_revision`, `round` | The first tracks changes in admitted members. The second identifies a proposed group. Routine key rotation gets a new round even with the same participants |
| Media alias | Go assigns a temporary LiveKit identity after admission and queues it for cleanup on departure |
| `file_id`, `transfer_id` | Send the device-generated file ID as `id` in `/files/ticket`. Use the server’s `transfer_id` in the chunk URL. You still need the ticket to fetch a chunk |

## Two layers of protection for voice {#media-dtls-pq}

Upon admission, the [Go gateway](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go#L85) mints a [one-minute join token](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/room/service.go#L58) for a temporary media alias and proxies signaling over the private network to `ws://livekit:7880/rtc/v1`. The client never handles that token and never needs a public `/rtc` endpoint; the one-minute window bounds only token redemption, not call duration.

**Layer 1: Device-to-LiveKit transport.** WebRTC runs DTLS to derive SRTP transport keys. On supported links, peers negotiate [DTLS 1.3](https://www.rfc-editor.org/rfc/rfc9147.html) with the hybrid post-quantum group `X25519MLKEM768`. Once LiveKit 1.14.1 [recognizes the SDK](https://github.com/livekit/livekit/blob/v1.14.1/pkg/rtc/clientinfo.go#L128-L131), it can [answer as the DTLS server](https://github.com/livekit/livekit/blob/v1.14.1/pkg/rtc/transport.go#L465-L467) and [prefer the hybrid group](https://github.com/livekit/livekit/blob/v1.14.1/pkg/rtc/transport.go#L397-L409) when enabled.

| App | `Chirp-Media-SDK` mapping | Media stack |
| --- | --- | --- |
| [Apple](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) | `swift` → `SWIFT` | LiveKit Swift 2.21.0, WebRTC 150.7871.10 |
| [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/libs.versions.toml) | `android` → `ANDROID` | LiveKit Android 2.32.0, WebRTC 150.7871.10 |
| [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) | `windows` → `GO` | LiveKit Go 2.20.1, Pion DTLS 4.0.4 |

This optional header merely identifies the client media stack—it grants no authority and does not attest which group was ultimately negotiated. All three clients permit classical `X25519` fallback; see the [WebRTC defaults](https://github.com/webrtc-sdk/webrtc/blob/45da21b2e48019b9b7c4ef158e73aad7cfb7793e/rtc_base/ssl_stream_adapter.cc#L151-L179) and the [Windows compatibility test](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/rtc_test.go#L150).

**Layer 2: Speaker-to-listener end-to-end encryption.** Each encoded Opus frame is authenticated and encrypted independently on the sending device, and verified before reaching the listener’s decoder. LiveKit sees only packet lengths and [the first Opus byte](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/frame.rs#L28)—which is itself bound into the AAD—while the audio payload remains opaque ciphertext. [How per-frame protection works](/en/reference/e2ee-v6#per-frame-voice)

## What survives a restart? {#storage}

Warn room participants to save any files they need before restarting the service. Accounts, registered devices and room definitions persist across restarts, whereas live calls, unclaimed pairing deliveries and in-flight transfers are wiped clean. If a restart interrupted an active pairing, [check the new device first](/en/guide/devices#interrupted).

| Location | Contents |
| --- | --- |
| [`data/chirp.db`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/schema.sql) | Site and generation, applications, accounts, avatars, devices, bans, revocations, encrypted trust stores, rooms and password verifiers. Also tracks logins, reservations, pairing deliveries, media cleanup and file delivery |
| `data/keys/` | Certificates, delegations, manifests, online key material and media credentials. Mounted read-only for the running app. Keep the root backup separately |
| `data/attachments/` | Temporary ciphertext in the top-level Compose setup. The source build uses its own volume. Keep unrelated files out |
| `log/` | Go logs sit beside the data directory. The default keeps today and the previous six days. Proxy and host logs have their own policies |
| Go process memory | Login challenges, admin confirmations, verification relay, group state, short-lived event queues and single-use tickets. The site has no persistent chat history |

[SQLite](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/store.go) runs with WAL mode, foreign keys and `secure_delete`, accepting only an empty database or an exact `user_version = 102` schema. Copying only the live main database file risks omitting uncommitted WAL writes, and deleting an account never retroactively scrubs earlier backups. [Stopping and backing up](/en/hosting/maintenance#backup-and-check) · [Directory layout](/en/hosting/operations#paths)

The Go process acquires an exclusive lock on the data directory. Before accepting traffic, [`ResetRuntime`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go) clears leftover logins, pairing deliveries and active transfers in a single transaction, so copying the database to another host cannot hijack a live call held in memory. Generating an invitation does not trigger this reset.

## What else connects outside the site? {#other-connections}

[Apple](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/NetworkClock.swift), [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/NetworkClock.kt) and [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/network_time.go) clients also query `time.windows.com`, `ntp.aliyun.com` and `time.cloudflare.com` over UDP 123 to guard certificate and authorization freshness against clock skew. The app never modifies the OS clock; if drift exceeds two seconds or the check fails, inspect the device clock and network.

The direct Mac download, Windows and Android builds can check for updates via a separate HTTPS request to `getchirp.youzifeile.com/api/releases`, while Apple store builds rely exclusively on App Store delivery. [Update checks and privacy](/en/privacy#updates)
