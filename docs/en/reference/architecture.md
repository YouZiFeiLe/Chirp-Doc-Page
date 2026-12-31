---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:06:39+08:00'
description: "Follow a chat message through Nginx and Go. See why voice takes a separate route through LiveKit and how sign-in can work even when audio fails."
---

<script setup>
import ArchitectureMap from '../../.vitepress/theme/components/ArchitectureMap.vue'
</script>

# From app to server

You type **“Meet you at the door.”** Pip can read the message. Can the site administrator read it too?

Yes, if the administrator is in the room and receives a copy. Running the server alone lets them see who is in the room and when traffic flows, but it doesn't reveal those words. Select each stop below to see what arrives there.

<ArchitectureMap />

The diagram leaves out the proxy on the return trip. Each device opens its own tunnel to the site. **The tunnel ends at Go. Room content stays encrypted all the way to the recipient's device.** That's how the server can check room passwords, review applications and enforce bans without keeping a database of readable conversations.

## Why can I sign in but hear nothing? {#routes}

Even a single host has several routes for traffic. This diagram uses the default ports with an existing Nginx proxy. Select **Voice** to see which path bypasses the proxy.

<NetworkTopologyDiagram />

- **Sign-in, chat and room signaling** share a tunnel over TCP 443. A host Nginx can forward it to Go at `127.0.0.1:18115`. The [bundled HTTPS container](/en/hosting/http-01) reaches `app:18115` over the container network.
- **File transfers** start with a reservation and tickets in the tunnel. The server determines recipients from the full members at reservation time. The request has no recipient list. The app sends [encrypted chunks](/en/reference/attachments#path) over separate HTTPS requests, each carrying at most 1 MiB of ciphertext. The proxy sees paths, headers and transfer sizes. Keep headers that contain tickets out of logs.
- **Voice** goes to LiveKit, a selective forwarding unit (SFU). It forwards encrypted audio to subscribers. In a five-person call, the speaker doesn't need four direct connections. The trade-off is that every participant must reach the SFU.

The [default Compose file](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) uses UDP 7882 for LiveKit, with TCP fallback and TURN relay disabled. If everyone can sign in but nobody hears a sound, check the [media address, ports and firewall](/en/hosting/operations#ports). If it happens on just one network, try another and check [audio settings](/en/guide/audio-and-profile).

## Why add a tunnel inside HTTPS? {#pq-tunnel}

HTTPS helps a device check that it has reached the right domain. The app also has to ask **“Is the service behind this domain still the site that invited me?”** An operator can replace the proxy or renew the public certificate while devices continue to recognize the same site root.

<PqTunnelDiagram />

1. **Start with the connection code.** It gives the app the public address `origin`, a 32-byte site ID `sid` and the SHA-384 fingerprint of the root public key `root`. The discovery request doesn't follow redirects. The response supplies the raw public key in `root`. The app checks the fingerprint and root certificate, the root's delegation, the manifest signed by the online key, expiry times and the minimum generation it remembers. [Site identity and renewal](/en/reference/identity-and-pki)
2. **Upgrade to WebSocket.** The app sends `GET /v6/tunnel`. [Nginx](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml#L177) forwards the upgrade request. Once [Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L231) accepts it, the peers can exchange binary messages.
3. **Perform the inner handshake.** The [rustls client](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/tunnel.rs#L224) checks the certificate [Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L87) actually presents during this handshake, including the hostname, delegated online key and signature. After the handshake both sides export 48 bytes with the label `EXPORTER-Chirp-v6-binding` and the deterministic CBOR encoding of `[sid, origin]`. Activation, login and account deletion proofs all use this value. Get a fresh challenge after reconnecting. [Channel binding](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L251) · [Login proofs](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/login.go)
4. **Declare the application protocol.** The first request on every new tunnel must be `POST /session/profile`. The client sends the 32-byte CBOR declaration for `chirp-room-security-v1` and checks for an exact echo before continuing. For a `409` response, check the [first request and error cases](/en/reference/api#profile).

### Requirements for client implementations {#limits}

The inner connection accepts a single [TLS 1.3](https://www.rfc-editor.org/rfc/rfc8446.html) configuration. Offer exactly one version, group, signature scheme, cipher suite and application protocol. Even adding a fallback to the list causes rejection.

| Setting | Requirement |
| --- | --- |
| Key exchange and server signature | [ML-KEM-1024](https://csrc.nist.gov/pubs/fips/203/final) (`0x0202`) and [ML-DSA-87](https://csrc.nist.gov/pubs/fips/204/final) (`0x0906`) |
| Cipher suite and ALPN | `TLS_AES_256_GCM_SHA384` (`0x1302`) and `h2` for [HTTP/2](https://www.rfc-editor.org/rfc/rfc9113.html) |
| Identity | Send the site hostname as SNI. Omit SNI for an IP address. No client certificate, session resumption, pre-shared keys or 0-RTT |
| WebSocket | Binary messages only. The server reads up to 256 KiB and writes up to 64 KiB per message. Boundaries are independent of TLS records and HTTP/2 frames |
| [Go limits](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go#L161) | 10 seconds for the inner handshake. Up to 32 concurrent streams and 256 KiB per incoming frame. Ping after 20 seconds without reads, allow 10 seconds for a response and 15 seconds without write progress. Idle connection limit of 5 minutes |

## Why wait when the lobby shows a free spot? {#streams}

The lobby is a snapshot. If you and Pip tap the last spot together, the server decides who gets it when it records the reservation. Each room has **10 places, including people waiting**. Reserving one doesn't give you the keys to the current conversation.

Devices check authorization and the identities they already know. An eligible newcomer can queue automatically, without first comparing short codes with everyone. Existing participants can keep talking while their current permits remain valid. Newcomers get content sent after the switch. If a permit lapses, the app pauses the affected traffic. [Room key rotation](/en/reference/e2ee-v6#rotation)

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
| `session`, `entry_id` | Leave and return while Pip stays in the room. You get a new entry in the same session. A new session starts after the last admitted member leaves |
| `roster_revision`, `round` | The first tracks changes in admitted members. The second identifies a proposed group. Routine key rotation gets a new round even with the same participants |
| Media alias | Go assigns a temporary LiveKit identity after admission and queues it for cleanup on departure |
| `file_id`, `transfer_id` | Send the device-generated file ID as `id` in `/files/ticket`. Use the server’s `transfer_id` in the chunk URL. You still need the ticket to fetch a chunk |

## Two layers of protection for voice {#media-dtls-pq}

After admission, the [Go gateway](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go#L85) issues a [one-minute join token](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/room/service.go#L58) for a temporary alias and connects to `ws://livekit:7880/rtc/v1` on the private network. The app never needs that token or a public `/rtc` endpoint. The minute limits how long the token can be used to join. A call can last much longer.

**Between a device and LiveKit**, WebRTC uses DTLS to establish SRTP keys. On supported connections the peers can negotiate [DTLS 1.3](https://www.rfc-editor.org/rfc/rfc9147.html) and the hybrid group `X25519MLKEM768`. When LiveKit 1.14.1 [recognizes the SDK](https://github.com/livekit/livekit/blob/v1.14.1/pkg/rtc/clientinfo.go#L128-L131), it can [answer as the DTLS server](https://github.com/livekit/livekit/blob/v1.14.1/pkg/rtc/transport.go#L465-L467) and [prefer the hybrid group](https://github.com/livekit/livekit/blob/v1.14.1/pkg/rtc/transport.go#L397-L409) if that feature is enabled.

| App | `Chirp-Media-SDK` mapping | Media stack |
| --- | --- | --- |
| [Apple](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/prepare-livekit-swift.py) | `swift` → `SWIFT` | LiveKit Swift 2.21.0, WebRTC 150.7871.10 |
| [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/gradle/libs.versions.toml) | `android` → `ANDROID` | LiveKit Android 2.32.0, WebRTC 150.7871.10 |
| [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) | `windows` → `GO` | LiveKit Go 2.20.1, Pion DTLS 4.0.4 |

This optional header identifies the SDK. It grants no permissions and can't tell you which group was actually negotiated. All three clients allow plain `X25519`. See the [WebRTC defaults](https://github.com/webrtc-sdk/webrtc/blob/45da21b2e48019b9b7c4ef158e73aad7cfb7793e/rtc_base/ssl_stream_adapter.cc#L151-L179) and the [Windows compatibility test](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/rtc_test.go#L150).

**Between the speaker and the listener**, a separate layer protects each frame after encoding. The recipient checks it before decoding and playing the audio. LiveKit can see packet lengths and [the first byte of the Opus packet](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/frame.rs#L28). That byte is authenticated, while the voice payload stays encrypted. [How per-frame protection works](/en/reference/e2ee-v6#per-frame-voice)

## What survives a restart? {#storage}

Remind everyone to save files they need before a restart. Members and rooms will still be there, but calls, unclaimed pairings and in-progress transfers can't resume where they left off. Registered devices remain on the account. If a restart interrupted pairing, [check the new device first](/en/guide/devices#interrupted).

| Location | Contents |
| --- | --- |
| [`data/chirp.db`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/schema.sql) | Site and generation, applications, accounts, avatars, devices, bans, revocations, encrypted trust stores, rooms and password verifiers. Also tracks logins, reservations, pairing deliveries, media cleanup and file delivery |
| `data/keys/` | Certificates, delegations, manifests, online key material and media credentials. Mounted read-only for the running app. Keep the root backup separately |
| `data/attachments/` | Temporary ciphertext in the top-level Compose setup. The source build uses its own volume. Keep unrelated files out |
| `log/` | Go logs sit beside the data directory. The default keeps today and the previous six days. Proxy and host logs have their own policies |
| Go process memory | Login challenges, admin confirmations, verification relay, group state, short-lived event queues and single-use tickets. The site has no persistent chat history |

[SQLite](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/store.go) uses WAL, foreign keys and `secure_delete`. Only an empty database or a matching `user_version = 102` schema is accepted. Copying just the live database file can miss writes in the WAL. Deleting an account doesn't erase old backups. [Stopping and backing up](/en/hosting/maintenance#backup-and-check) · [Directory layout](/en/hosting/operations#paths)

The service holds an exclusive lock on the data directory. Before serving requests, [`ResetRuntime`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go) clears old logins, pairing deliveries and active transfers in one transaction. Copying the database to another host can't hand over a call held in memory. Generating an invitation doesn't run this reset.

## What else connects outside the site? {#other-connections}

[Apple](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/NetworkClock.swift), [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/NetworkClock.kt) and [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/network_time.go) check the time against `time.windows.com`, `ntp.aliyun.com` and `time.cloudflare.com` on UDP 123. The app doesn’t adjust the system clock. If the difference exceeds two seconds or the check fails, inspect the device clock and network.

The direct Mac download, Windows and Android apps can check for updates over a separate HTTPS request to `getchirp.youzifeile.com/api/releases`. Apple store builds use the App Store. [Update checks and privacy](/en/privacy#updates)
