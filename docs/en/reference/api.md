---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2027-01-02T05:05:00+08:00'
description: "Search all 82 inner tunnel routes by action or field, follow links to Go handlers, and review deterministic CBOR rules, event streams, HTTP 428 admin confirmation, and Rust C-FFI boundaries."
---

<script setup>
import RouteIndex from '../../.vitepress/theme/components/RouteIndex.vue'
</script>
# API and native calls

If your browser loads a Chirp site without issue, why does sending a request directly to `/login` return a 404? Chirp deliberately splits its HTTP surface into two layers: the public edge exposes only discovery metadata, health checks, static landing assets, the WebSocket tunnel entrance, and pre-authorized ciphertext chunk transfers. **Every login, room control, and administrative request travels exclusively inside the encrypted tunnel.**

[Search routes](#routes) · [First request](#profile) · [Handle errors](#errors) · [Rust and C](#abi)

## What the reverse proxy sees {#public}

Send public requests to the exact paths below with no query string. These are the only endpoints accepted directly by the [Go gateway](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go). Any reverse proxy sitting in front of Chirp may enforce its own timeouts or body limits, so cross-check your proxy rules against the [deployment guide](/en/hosting/).

| Method and path | Expected behavior |
| --- | --- |
| `GET /`, `HEAD /` | Site home page. Serves Simplified Chinese when Chinese ranks first in `Accept-Language`, and English otherwise; inspect `Content-Language` and `Vary` |
| `GET`, `HEAD` for assets | Serves strictly the seven static files listed below |
| `GET /livez` | Returns 200 when the server process is alive and answering HTTP requests |
| `GET /healthz` | Returns 200 only when the online certificate is still valid and the process and database agree on the active generation; login, voice, and file transfers still require separate end-to-end checks |
| `GET /.well-known/chirp/v6` | Returns `application/cbor` containing five byte strings: `root`, `root_der`, `online_der`, `delegation`, and `manifest` |
| `GET /v6/tunnel` | Upgrades to WebSocket; concatenating binary frames in arrival order yields the inner TLS byte stream |
| `PUT /v6/transfers/{transfer_id}/chunks/{index}` | Uploads one complete ciphertext chunk and returns 204 on success |
| `GET /v6/transfers/{transfer_id}/chunks/{index}` | Returns 200 for a full ciphertext chunk, or 206 for a single requested `Range` |

The [asset list](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/home.go) consists solely of `/assets/coast.css`, `/assets/chirp.png`, `/assets/app-icon.png`, `/assets/horizon.webp`, `/assets/horizon-night.webp`, `/assets/cape.webp`, and `/assets/cape-night.webp`.

Discovery, tunnel establishment, chunk uploads, and chunk downloads all gate on the online certificate and database generation checks, which is why they can return 503 even while the landing page still loads normally. Keep the two identifier lengths distinct: the chunk URL takes the site-issued 64-character lowercase hex `transfer_id`, whereas ticket issuance uses the 32-character file `id`. Chunk indices are zero-based.

Attach exactly one `Authorization: Bearer <token>` header to each chunk request, and omit `If-Range` on both uploads and downloads. Matching a [single-use ticket](/en/reference/attachments#resume) consumes it immediately even if the transfer fails partway through, so you must request a fresh ticket before retrying.

- On `PUT`, omit `Range`, set `Content-Type: application/octet-stream`, and set `Content-Length` to the exact byte length of the complete ciphertext chunk.
- On `GET`, match the ticket’s range text verbatim in `Range`, or omit the range in both places when fetching an entire chunk. Sending duplicate `Range` headers can produce a 404.

## The first request {#profile}

Before speaking the inner protocol, verify the signed discovery bundle against the [certificate presented during the handshake](/en/reference/architecture#pq-tunnel). Note that `root` carries different values in the two places: inside a connection code it is the root public key’s fingerprint, whereas in the discovery payload it is the root public key itself. Every newly opened tunnel must complete its own inner handshake and application profile declaration from scratch.

1. The inner TLS handshake uses strict singleton offers, leaving zero room for downgrade negotiation: advertise only TLS 1.3, `TLS_AES_256_GCM_SHA384`, ML-KEM-1024, ML-DSA-87, and `h2`, with each [offer list](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go) containing exactly one entry (see also [SNI and extension limits](/en/reference/architecture#limits)). Once established, both peers export a 48-byte channel binding using the label `EXPORTER-Chirp-v6-binding` and deterministically encoded CBOR `[sid, origin]` as context.
2. Send `POST /session/profile` by itself with a single `Content-Type: application/cbor` header. Its decoded payload is `{"profile":"chirp-room-security-v1"}`. The block below shows the **32 raw bytes rendered in hexadecimal** (64 hex characters); transmit the raw binary bytes on the wire, not the ASCII hex string.
3. Treat this exchange as a strict gate: verify HTTP 200, the matching media type, a byte-for-byte echo of all 32 bytes, and clean stream termination before multiplexing any concurrent HTTP/2 requests. Pipelining a login attempt before the echo finishes can fail even while the profile response is already in flight.

```text
a16770726f66696c657663686972702d726f6f6d2d73656375726974792d7631
```

**Verify your codec with `/me`.** Once signed in, send `POST /me` over the same HTTP/2 connection. Even parameterless endpoints require the single byte `a0` representing the empty CBOR map `{}`; a zero-byte body is rejected. A valid response returns `account, device, name, is_admin`.

[Profile declaration](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go#L348) · [Go codec](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httprequest/cbor.go) · [Windows client](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/tunnel.go)

## Search tunnel routes {#routes}

Every route below uses **POST** without a `/v6` prefix, query string, or extra path escaping. Type `/room/` to filter strictly by prefix, search by field name or operation, or expand individual groups. Each entry lists its maximum request body size, with fixed-size payloads and signaling frames noted explicitly; source links jump straight to the matching Go handler in this build.

A `?` suffix marks a field whose presence depends on the scenario. For `/sas/open` and `/sas/join`, the slash separates the friend-verification fields from the self-pairing fields. `{}` indicates an empty CBOR map.

<RouteIndex />

### Encoding details {#encoding}

- Every inner route except `/room/signal` uses `application/cbor` encoded as [deterministic CBOR](https://www.rfc-editor.org/rfc/rfc8949.html#section-4.2.1), with map keys sorted by their encoded byte order. Rather than trusting permissive decoders, the Go server decodes into the target struct, re-encodes canonically, and compares the bytes one for one—eliminating wire malleability.
- Requests are capped at 16 levels of nesting, 32 key-value pairs per map, and 32 items per array. Duplicate keys, unknown fields, indefinite-length encodings, extraneous tags, and trailing bytes are rejected outright; tagged signed objects must travel wrapped inside byte strings.
- Fields marked `omitempty` must be omitted at their zero value (for example, omit `index` for chunk 0), while required booleans must be sent explicitly even when `false`. Keep in mind that the route index displays decoded fields for readability; their display order does not dictate canonical wire order.
- Account and device identifiers in identity routes are typically 32-byte strings, whereas room controls use text strings for `entry_id`, `round`, and file IDs. Fingerprints in `/devices` are 48-byte strings, while application receipts and approval requests carry the full hexadecimal text.
- Ordinary responses are capped at 257 KiB, and void operations normally return `{}`. **Self-deletion is the sole exception**: confirm success only on HTTP 200 with a body of exactly one byte, `f6` (CBOR `null`). After any disconnect mid-request, verify actual account state before retrying.

## From application to first room {#flow}

| Task | Protocol sequence |
| --- | --- |
| Register | Save and read back the `.chirpkey` file and recovery password locally, verify them → `/register` → verify receipt → check approval with `/request` → `/activate/challenge` → `/activate` → separate sign-in |
| Recover from backup | `/recover` → verify receipt → check approval with `/request` → sign in; if the submission outcome is unclear, query the original request ID first |
| Pair your devices | New device opens the exchange and existing device joins; after verifying digits, existing device calls `/pair` and relays the claim, and new device calls `/pair/pickup` before signing in |
| Sign in | `/login/challenge` → `/login` → `/me` → verify authorization; request a fresh challenge whenever the underlying tunnel changes |
| Join | Read `/state` or subscribe to `/events`; `/room/preflight` only checks eligibility while `/room/reserve` actually holds a slot, and both require `voice_profile="chirp-voice-tree-v2"` |
| Wait for admission | Subscribe to `/room/events` immediately after reserving, and send `/room/heartbeat` roughly every two seconds with the returned `entry_id`; the reservation expires after roughly six seconds without a successful renewal. Follow ordered events through eligibility checks and group setup, waiting for the round switch and transmit permit before communicating |

During both registration and recovery, verify that the returned receipt matches your request ID, request type, account, and full fingerprint (and, for registration, the submitted nickname as well). **Once registration is approved, call `/activate` from the original registering device with `backup_confirmed=true` to attest that local backup verification succeeded.** Abort immediately if reading back or validating the backup fails. [Registration steps](/en/guide/first-call#backup) · [Windows implementation](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/identity.go)

**The client device generates the request ID.** Persist the 64-character lowercase hex request ID and application payload locally before transmitting. If a network drop leaves the outcome ambiguous, query the original ID first and resubmit the identical payload only after confirming the server never received it. [Application checks](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/registration.go)

### How can a reconnect avoid displacing another device? {#reconnect}

Each account allows only one active login at a time. Activation and login challenges remain valid for 60 seconds, and starting a new authentication flow on the same tunnel immediately invalidates any pending challenge, so authentication steps must run serially; every sign-in still requires a fresh challenge and device proof, while the conditional fields below control whether the site may displace an existing session.

| Login condition | When to use it |
| --- | --- |
| Both omitted | Explicit user-initiated sign-in. Succeeding replaces any existing login and terminates that device’s active call |
| `previous` | Automatic reconnection from the same device. Pass the 32-byte `continuity` marker obtained at the previous login; the site verifies both device and marker, preserving the marker on success |
| `only_if_idle=true` | Idle sign-in attempt after local user verification. Succeeds only when the account currently has neither an active login nor a retained continuity marker |

An ordinary network drop generally leaves the continuity marker intact, whereas a clean logout or server restart clears it. When a reconnect carrying `previous` receives 409 `LOGIN_EXPIRED`, prompt the user to sign in explicitly—or unlock locally, request a fresh challenge, and attempt an idle-only login. **Never strip the conditional fields during an automatic retry**, and never interpret an ordinary 403 as an expired login. [Login conditions](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/login.go#L63)

### Pairing, verification and avatars {#identity}

**Device pairing runs on two overlapping clocks.** The relay forwards only a single claim message, which must be both sent and received within five minutes of opening the exchange. Meanwhile, the five-minute pickup window begins when the existing device registers the pairing, so the two windows overlap. As long as the delivery material remains valid, the new device may retry pickup with the same claim; its first successful login, a revocation, an account ban, or a server restart clears that material immediately. [Resume interrupted pairing](/en/guide/devices#interrupted)

**Friend verification** expires ten minutes after the in-room invitation is issued. Its `room_context` carries `room, session, from_entry, to_entry, from_hash, to_hash`. The accepting peer must preserve the original invitation’s direction, and leaving the room terminates the invitation. [Device identity and short codes](/en/reference/identity-and-pki)

**Avatars** must be cropped and scaled client-side before upload. The server accepts only a 240 × 240 PNG up to 240 KiB inside an overall request of at most 256 KiB, so an image selected in a native file picker often needs conversion first. [Server checks](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/avatar.go#L50)

## Event streams and media signaling {#streams}

Event streams are encoded as [CBOR sequences](https://www.rfc-editor.org/rfc/rfc8742.html#section-2) (`application/cbor-seq`), concatenating complete CBOR items back to back. Because a single network read may yield half an item or several complete items at once, keep a persistent read buffer and carry incomplete trailing bytes forward to the next read.

| Route | How to consume the stream |
| --- | --- |
| `/status/targets` | Finite stream. Allow up to 12 seconds to receive one complete snapshot, requiring exactly one `kind="end"` item followed by clean EOF. Bounded at 32 devices per account part, 2,304 account parts plus the end item, 4,096 bytes per item, and 8 MiB overall |
| `/events` | Replace your local lobby state—including invitations—with each complete snapshot rather than treating snapshots as incremental diffs |
| `/room/events` | Maintain one stream per room entry and process group setup, switches, and chat strictly in order. If an established stream closes, [the server releases that entry](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go); stop communicating immediately, refresh the lobby, and reserve anew without reusing the old `entry_id` or attempting to replay chat |
| `/files/events` | Re-fetch the catalog or file state whenever a revision notice arrives; the count of notices does not reflect byte transfer progress |

**The directory is an untrusted inventory, not a grant of authority.** It holds up to 2,048 accounts and 8,192 devices, and deliberately includes banned accounts and revoked devices. After validating the snapshot’s indices, offsets, final counts, and your own record, call `/status` individually for every device—including your own—using a fresh challenge each time to verify signed authorization and expiry. Presence in the directory never authorizes communication on its own. [Directory contents](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go#L105) · [Client checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/authority.go#L495)

**Media signaling uses its own length-prefixed framing.** After room admission, identify the session via the `Chirp-Room` and `Chirp-Entry` headers; both requests and successful responses on `/room/signal` carry `application/vnd.chirp.signal`. Each frame begins with a four-byte big-endian length prefix followed by up to 256 KiB of payload.

Transmit the first frame before waiting for response headers; the server allows five seconds for it to arrive. You may send a zero-length initial frame to defer negotiation until after JOIN, or send an early Protobuf `SessionDescription` of type `offer` containing nonempty SDP, no track mappings, and no unknown fields. From that, Go builds a LiveKit protocol 16 join request with auto-subscription disabled.

Every subsequent upstream frame carries a nonempty `SignalRequest`, and every downstream frame carries a `SignalResponse`. An empty upstream frame or any message outside the [allowed set](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go#L222) terminates the stream immediately. If the gateway cannot reach the media service, it may return 502 before the stream starts.

The optional `Chirp-Media-SDK` header accepts a single lowercase token: `swift`, `android`, and `windows` map to LiveKit’s `SWIFT`, `ANDROID`, and `GO` respectively, while omitting the header maps to `UNKNOWN`. Empty, repeated, or unrecognized values are rejected. This hint helps the media service prefer [hybrid key exchange](/en/reference/architecture#media-dtls-pq), but it grants no permissions and does not guarantee the negotiated outcome.

[Directory limits](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [Writing events](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/stream.go) · [Signaling](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) · [Room key rotation](/en/reference/e2ee-v6#rotation)

## Why does an admin write return 428? {#intent}

Administrative mutations use a two-step intent confirmation modeled like a cryptographic two-phase commit. Consider approving a registration: although the admin UI folds both round trips into [one confirmation dialog](/en/hosting/admin-console#confirm), a client implementation must retain the **exact original request bytes** from the first attempt.

1. While signed in as an admin, send `request` and `fingerprint` to `/admin/approve` without a `Chirp-Intent` header.
2. When the server responds with HTTP 428, verify that `operation` matches the original path, `digest` equals the SHA-384 byte string of the original body, and `challenge` is a 64-character lowercase hex string. Present the pending request and its full fingerprint to the administrator.
3. Once confirmed, resend the exact same body bytes over the same login and path within 60 seconds of challenge issuance, adding `Chirp-Intent: <challenge>`. If the administrator cancels, simply stop at step two.

Each tunnel retains at most one outstanding intent challenge: requesting a new challenge overwrites the previous one, and any confirmation attempt consumes it immediately. If a confirmation times out or its reply is lost, refresh the request list first before prompting the administrator to confirm again. [Admin handler](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/adminhttp/admin.go#L34)

## Decide what to do after an error {#errors}

Always inspect both the HTTP status code and the response media type before branching. Inner errors normally return a CBOR text value, whereas HTTP 428 and `ROUND_REPLACED` return a CBOR map. Streaming routes may fail with only a status code or plain text before startup, or simply close mid-stream; outer chunk transfers can return JSON errors or reverse-proxy gateway responses.

| HTTP | Meaning and recommended action |
| --- | --- |
| 400 | `INVALID` points to CBOR encoding, size limits, field combinations, or voice profile; choose another name on `RESERVED_NICKNAME`. Oversized payloads may return an empty body |
| 403, 404 | On `DENIED`, check authorization, password, and room eligibility before assuming an account ban; on `NOT_FOUND`, check the path, target object, and revision |
| 409 | On `PROFILE_REQUIRED`, check your first-request sequencing; on `PROFILE_MISMATCH`, halt business logic and verify both client and server versions |
| 409 | Follow the [reconnection flow](#reconnect) on `LOGIN_EXPIRED`, preserve at least one usable admin on `LAST_ADMIN`, and refresh invitations on `SAS_PEER_BUSY` |
| 409 | Wait for a slot on `ROOM_FULL`, re-read stage and revision on `CONFLICT`, and handle `ROUND_REPLACED` during permit renewal with the dedicated rules below |
| 413 | Check storage space and item counts on `ATTACHMENT_QUOTA`; contact the admin on `DIRECTORY_LIMIT` and never discard part of the directory to work around it |
| 415, 428 | Verify the request `Content-Type` on 415; run the [admin confirmation](#intent) flow on 428 |
| 429 | `BUSY` indicates rate limiting or a full queue; back off and check remaining deadlines |
| 503 | `BUSY` typically reflects heavy password or avatar processing—back off and retry; on `MAINTENANCE`, check the maintenance window |
| 500 | On `INTERNAL`, check site health and capture a sanitized record of timestamp, app version, and reproduction steps |

**Strict checks for `ROUND_REPLACED` during permit renewal.** If you have already switched rounds locally, discard the stale reply. When the reply still matches the in-flight renewal, verify that this client has already sent `accept` for the candidate round and still trusts both the roster and peer authorizations. Then confirm that `session, entry_id, round` match your current session, entry ID, and active round, and that `replacement` and the 48-byte `hash` match your local candidate ID and confirmation digest. Treat any mismatch as an invalid reply.

Only when every single check passes should the client immediately halt transmission on the old round and wait for the ordered switch decision on `/room/events`; after verifying that decision, activate the new round without a permit and request a fresh one. No other 409 response may enter this branch. [Windows handling](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/permit.go#L405) · [Apple handling](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/GroupSession.swift#L1003)

**Rate limits are enforced per request group via token buckets.** Within each tunnel, preflight, reservation, and room snapshots share a budget of 32 requests/sec with a maximum burst of 48. Expressed as refill/burst, reports allow 8/16, heartbeats 4/8, and signed-in `/sas/open` calls 2/10. `/account/delete/challenge` permits a burst of three, refilling one token every five seconds. Group setup, permits, and chat share a separate 32/48 budget per room stream, reserving the final tokens below three for permits and chat.

[Error mapping](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go#L487) · [Look up client errors](/en/reference/error-codes) · [Diagnostic logs](/en/reference/chirplog)

## Signed identity objects {#cose}

Chirp wraps signed identity and authorization artifacts in [COSE_Sign1](https://www.rfc-editor.org/rfc/rfc9052.html#section-4.2) structures tagged with 18. The protected header is the deterministic CBOR encoding of `{1: -50}`, the unprotected header is `{}`, and external associated data is the empty byte string. Every payload begins with the four-element prefix `[6, kind, sid, origin, …]`; the table below lists the remaining elements in wire order. All timestamps are Unix seconds, and `H` denotes SHA-384 over the raw bytes.

| Kind and issuer | Remaining payload elements (in order) |
| --- | --- |
| `delegation` (site root) | Generation, start time, expiry, online signing public key |
| `manifest` (online key) | Generation, `H(full delegation)` |
| `device` (account root or parent device) | Account ID, device ID, parent digest, signing public key, login public key, peer-exchange public key |
| `revoke` (another device on this account) | Account ID, issuer certificate digest, target device ID, target certificate digest |
| `device-status` (online key) | Generation, challenge, issue time, refresh time, expiry, account revision, account ID, account root, device ID, certificate chain, ban flag, revocation flag, evidence |

An account’s first device certificate sets its parent digest to the SHA-384 digest of the account root public key; every subsequent certificate sets it to the SHA-384 digest of the complete parent certificate. [Identity format](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go) · [Authorization and trust](/en/reference/identity-and-pki)

## Calling the shared Rust core from C {#abi}

All clients share a single Rust cryptographic core across a C-FFI boundary. Allocate a dedicated `ChirpMLSContext` per site session, and treat the [matching C header](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h) as the authoritative reference for operation numbers, argument order, and ownership rules. The constant `CHIRP_FRAME_ABI = 2` governs this local FFI calling convention independently of the over-the-wire application profile.

- `chirp_mls_call` borrows input buffers solely for the duration of the call. It returns 0 on success, −1 on rejection, and −2 on an internal voice failure or Rust panic; on −2, immediately disable and tear down the current room entry. Pass every nonempty output buffer unchanged to `chirp_mls_buffer_free` exactly once, and free the context only after all calls have returned.
- Operation codes are grouped by domain: 1–12 handle identity and backups, 20–28 tunnels, login, and status verification, and 30–38 short codes and device pairing; 40–46 cover rooms and handshakes, 50–54 and 60 group creation and confirmation, 57–59 chat, and 63–69 rounds, permits, authorization, switching, and suspension.
- Operations 70–73 set the local verification mask, prepare reports, recheck before acceptance, and read the current view. Operations 74–76 drive same-roster rotation by creating a rotation challenge, preparing supplementary reports, and switching rounds. Reading the verification view never grants transmit rights on its own.

**Real-time audio frames bypass general dispatch through `chirp_voice_*`.** Transmit accepts 1–4,096 bytes of plaintext and emits ciphertext that is 30 bytes longer; the official Apple, Android, and Windows clients all cap transmit input at 1,070 bytes ([check for oversized frames](/en/reference/chirplog#voice)). Receive accepts 31–4,126 bytes of ciphertext and writes plaintext that is 30 bytes shorter. Supply the actual capture round on transmit and `NULL` on receive, and never pass overlapping input and output buffers.

| `chirp_voice_frame` | Host action |
| --- | --- |
| `0 OK` | Verify bytes written, then recheck the platform binding and local receipt before handoff; never transmit the local receipt over the network |
| `1 STALE` | Drop duplicates, expired frames, and frames outside the replay window |
| `2 DENIED` | Drop the frame and verify binding, intent switch, capture round, and active permit |
| `3 AUTH` | Drop on authentication failure or an ambiguous source round |
| `4 BUFFER` | Check input length and output capacity; never reuse an already allocated frame number |
| `5 TX_EXHAUSTED` | All 65,536 frame numbers in this round are spent; wait for the next regular rotation |
| `6 INTERNAL` | The core has closed the voice session; stop both directions and clean up immediately |
| `7 BUSY` | Core is busy or over budget; drop the frame so it cannot stall other audio tracks |

**Watch the distinct success codes and failure-zeroing rules on the two receipt checks.** Before sending, require `chirp_voice_valid(...) == 1`. On receive, require `chirp_voice_valid_source(...) == CHIRP_FRAME_OK` (numeric value 0), a valid returned source round, and `remaining_ms > 0`. The valid source may be either the active round or the previous round during its grace window; a previous-round receipt freezes the active round’s deadline at issue time (or its hard cutoff if no permit is installed yet), and every subsequent op 65 shortening also tightens already-issued send and receive receipts (each binding tracks up to the latest 32 shortenings and rejects evicted older receipts early), so later renewals can never restore shortened lifetime while every recheck still enforces the earliest of the receipt, recorded shortenings, authorization, active-round, and source deadlines. Likewise, if the final op 65 clock sample rejects an expired short permit or round, audio progress, display state, and verification reports are not committed while the claimed ticket is still consumed and expired state is cleaned up. Neither check renews nor consumes a receipt. On any failure, `chirp_voice_frame` zeroes a writable `written` count, clears the receipt, and leaves the output buffer untouched, while `chirp_voice_valid_source` zeroes all writable source-round and `remaining_ms` outputs; never hand off stale buffer contents.

Across threads, hold strong references to the context, unbind before switching audio tracks, and on room leave revoke first before draining in-flight callbacks.

[Voice call boundary](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/ffi.rs) · [Per-frame audio](/en/reference/e2ee-v6#per-frame-voice) · [Formal verification of handoff and receipts](/en/reference/formal-verification#phase-4) · [Build and test](/en/development/testing)
