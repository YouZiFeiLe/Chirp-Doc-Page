---
createdAt: '2026-12-13T19:13:46+08:00'
updatedAt: '2027-01-01T02:21:07+08:00'
description: "Search 82 tunnel routes by action or field, follow links to Go handlers, and check message limits, streaming responses, admin confirmation and Rust calls."
---

<script setup>
import RouteIndex from '../../.vitepress/theme/components/RouteIndex.vue'
</script>
# API and native calls

You can load the site in a browser. Why does sending a request directly to `/login` give you a 404? Only the discovery endpoint, tunnel entrance and a few other paths are public. **Login, room and admin requests travel inside the tunnel.**

[Search routes](#routes) · [First request](#profile) · [Handle errors](#errors) · [Rust and C](#abi)

## What the reverse proxy sees {#public}

Use the paths as shown, without a query string. These are the requests the [Go gateway](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go) accepts directly. Your reverse proxy may impose additional limits. Check the [deployment guide](/en/hosting/) when configuring it.

| Method and path | Expected result |
| --- | --- |
| `GET /`, `HEAD /` | Site home. Simplified Chinese when Chinese ranks first in `Accept-Language`, English otherwise. See `Content-Language` and `Vary` |
| `GET`, `HEAD` for assets | Only the seven files listed below |
| `GET /livez` | 200 means the process can answer |
| `GET /healthz` | 200 also checks online certificate expiry and that the process and database agree on the generation. Test login, voice and file transfers separately |
| `GET /.well-known/chirp/v6` | `application/cbor` containing five byte strings, `root`, `root_der`, `online_der`, `delegation` and `manifest` |
| `GET /v6/tunnel` | Upgrade to WebSocket. Concatenate binary messages in order for the inner TLS byte stream |
| `PUT /v6/transfers/{transfer_id}/chunks/{index}` | Upload one complete ciphertext chunk. Expect 204 |
| `GET /v6/transfers/{transfer_id}/chunks/{index}` | Expect 200 for a full chunk or 206 for a single `Range` |

The [asset list](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/home.go) contains `/assets/coast.css`, `/assets/chirp.png`, `/assets/app-icon.png`, `/assets/horizon.webp`, `/assets/horizon-night.webp`, `/assets/cape.webp` and `/assets/cape-night.webp`.

Discovery, tunnel setup, chunk uploads and chunk downloads all depend on the online certificate and database generation checks. They can return 503 while the home page still loads. Use the 64-character lowercase hex `transfer_id` from the site in a chunk URL. Use the 32-character file `id` when requesting tickets. Chunk indices start at 0.

Include a single `Authorization: Bearer <token>` header per chunk request. Omit `If-Range` for both uploads and downloads. A match consumes the [single-use ticket](/en/reference/attachments#resume), even if the request fails later.

- For `PUT`, omit `Range`, use `Content-Type: application/octet-stream` and set `Content-Length` to the exact ciphertext length of that chunk.
- For `GET`, match the ticket’s range text exactly in `Range`. Omit the range in both places for a whole chunk. Repeating `Range` can result in 404.

## The first request {#profile}

Verify discovery data and the [certificate presented in the handshake](/en/reference/architecture#pq-tunnel). In the connection code, `root` means the root public key’s fingerprint. In discovery, it means the public key itself. Every new tunnel needs its own handshake and application profile declaration.

1. Offer only TLS 1.3, `TLS_AES_256_GCM_SHA384`, ML-KEM-1024, ML-DSA-87 and `h2` in the inner handshake. Each [offer list](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go) must have exactly one entry. See [SNI and extension limits](/en/reference/architecture#limits). Each side exports a 48-byte channel binding with label `EXPORTER-Chirp-v6-binding` and deterministically encoded CBOR `[sid, origin]` as context.
2. Send `POST /session/profile` on its own with a single `Content-Type: application/cbor` header. The decoded body is `{"profile":"chirp-room-security-v1"}`. The following is a **hex display of 32 bytes** (64 characters). Send the bytes themselves.
3. Require 200, the correct media type, an exact echo of all 32 bytes and a clean end to the stream. Only then start concurrent requests. An early login attempt can fail even while the echo is on its way.

```text
a16770726f66696c657663686972702d726f6f6d2d73656375726974792d7631
```

**Try the encoding with `/me`.** After login, send `POST /me` on the same HTTP/2 connection. A request with no parameters still needs the byte `a0` for the empty map `{}`. An empty body fails. Expect `account, device, name, is_admin`.

[Profile declaration](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go#L348) · [Go codec](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httprequest/cbor.go) · [Windows client](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/tunnel.go)

## Search tunnel routes {#routes}

All of these use **POST**. Omit the `/v6` prefix, query string and extra escaping. Enter `/room/` to show only paths starting with that prefix. You can also search by field or action, or open a group. Each row lists the body limit, with exceptions marked for fixed sizes and signal frames. Source links take you to the relevant code in this build.

`?` marks a field whose presence depends on the scenario. For `/sas/open` and `/sas/join`, the slash separates the fields for friend verification from those for pairing your own devices. `{}` means send an empty map.

<RouteIndex />

### Encoding details {#encoding}

- Use `application/cbor` for every inner request except `/room/signal`. Use [deterministic CBOR](https://www.rfc-editor.org/rfc/rfc8949.html#section-4.2.1). Sort map keys by their encoded bytes. Go decodes into the target type, re-encodes and compares bytes.
- Requests allow 16 levels of nesting, 32 pairs per map and 32 items per array. Duplicate keys, unknown fields, indefinite lengths, extra tags and trailing bytes fail. Wrap tagged signed objects in byte strings.
- Omit zero values for `omitempty` fields, such as `index` for chunk 0. Required booleans must be explicit even if `false`. The index shows decoded fields. Their display order doesn’t determine wire order.
- Account and device IDs in identity requests are usually 32-byte strings. Room controls use text for `entry_id`, `round` and file IDs. A fingerprint in `/devices` is a 48-byte string. Application receipts and approval requests use the full hexadecimal text.
- Ordinary responses are at most 257 KiB. Success with no return fields usually gives `{}`. **Self-deletion is an exception.** Confirm only on 200 with exactly one byte, `f6` (CBOR `null`). Check the actual result after a disconnect.

## From application to first room {#flow}

| Task | Order of operations |
| --- | --- |
| Register | Save and read back the `.chirpkey` file and password locally, verify them → `/register` → verify receipt → check approval with `/request` → `/activate/challenge` → `/activate` → separate login |
| Recover from backup | `/recover` → verify the receipt → check approval with `/request` → login. If the outcome is unclear, look up the original request ID first |
| Pair your devices | The new device opens the exchange, the existing device joins. After comparing digits, the existing device calls `/pair` and relays the claim. The new one calls `/pair/pickup` and signs in |
| Sign in | `/login/challenge` → `/login` → `/me` → verify authorization. Get a new challenge if the tunnel changes |
| Join | Read `/state` or subscribe to `/events`. `/room/preflight` only checks. `/room/reserve` takes a slot. Send `voice_profile="chirp-voice-tree-v2"` with both |
| Wait for admission | Subscribe to `/room/events` after reservation. Send `/room/heartbeat` about every two seconds with the returned `entry_id`. The place expires about six seconds after reservation or the last successful heartbeat. Follow ordered events through eligibility checks and setup. Wait for the switch and permission before communicating |

For registration and recovery, match the request ID, request type, account and full fingerprint in the receipt. For registration, check the submitted nickname too. **After registration approval, call `/activate` on the original device with `backup_confirmed=true` to confirm it verified the backup.** Stop if reading or checking it fails. [Registration steps](/en/guide/first-call#backup) · [Windows implementation](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/identity.go)

**The device generates the request ID.** Save the 64-character lowercase hex ID and application data before submitting. If the result is unclear, check the original ID. Only retry the same submission after confirming that it never arrived. [Application checks](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/registration.go)

### How can a reconnect avoid displacing another device? {#reconnect}

An account has one active login. Activation and login challenges last 60 seconds. Starting another authentication operation on the same tunnel supersedes a pending challenge. Finish one at a time. Each login requires a fresh challenge and device proof. The conditions below govern whether the site can replace a login.

| Login conditions | When to use them |
| --- | --- |
| Both omitted | The user explicitly signs in. Success replaces the previous login and ends that device’s call |
| `previous` | Automatic reconnection on the same device. Supply the 32-byte `continuity` marker from the last login. The site checks the device and marker, then keeps that marker on success |
| `only_if_idle=true` | Try after local user verification. The site must have neither an active login nor a retained marker for this account |

A disconnect can leave the marker in place. Successful logout or a server restart clears it. If `previous` gets 409 `LOGIN_EXPIRED`, ask the user to sign in or verify locally and get a fresh challenge for an idle-only login. **Never drop the conditions for an automatic retry.** An ordinary 403 doesn’t mean the login expired. [Login conditions](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/login.go#L63)

### Pairing, verification and avatars {#identity}

**Pairing has two clocks.** The relay accepts one claim message. Send and receive it within five minutes of opening the exchange. The five-minute pickup window starts at registration, so the two windows overlap. The new device can retry pickup with that claim while the material is available. Its first successful login, revocation, a ban or a server restart clears the corresponding material. [Resume interrupted pairing](/en/guide/devices#interrupted)

**Friend verification** has a ten-minute deadline from invitation. `room_context` contains `room, session, from_entry, to_entry, from_hash, to_hash`. Keep the direction of the original invitation when accepting. Leaving ends the invitation. [Device identity and short codes](/en/reference/identity-and-pki)

**Avatars** need cropping and resizing on the client. The server accepts a 240 × 240 PNG up to 240 KiB in a request up to 256 KiB. A picture accepted by the file picker may still need conversion. [Server checks](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/avatar.go#L50)

## Event streams and media signaling {#streams}

[CBOR sequences](https://www.rfc-editor.org/rfc/rfc8742.html#section-2) concatenate encoded items. Look for `application/cbor-seq`. A single network read can return half an object or several. Retain incomplete bytes for the next read.

| Route | How to consume the response |
| --- | --- |
| `/status/targets` | A finite stream. Allow 12 seconds for the request. Require one snapshot, a single `kind="end"` item and clean EOF. Up to 32 devices per account part, 2,304 account parts plus the end item, 4,096 bytes per item and 8 MiB overall |
| `/events` | Replace the lobby with each complete snapshot, invitations included |
| `/room/events` | Keep one stream per entry. Process setup, switches and chat in order. When an established stream closes, [the server releases that place](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go). Stop communicating, refresh the lobby and reserve again. You can’t reuse the old `entry_id` or replay the chat |
| `/files/events` | Fetch the catalog or file state after a revision notice. The number of notices doesn’t tell you how many bytes arrived |

**The directory tells you which devices to check.** It can contain up to 2,048 accounts and 8,192 devices, including banned accounts and revoked devices. Check indices, offsets, final counts and your own entry in the complete snapshot. Call `/status` for every device including yours. Verify the signed authorization and expiry with a fresh challenge for each one. A directory entry alone grants no access. [Directory contents](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go#L105) · [Client checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/authority.go#L495)

**Media signaling has separate framing.** After admission, send `Chirp-Room` and `Chirp-Entry` for the room and entry IDs. Requests and successful responses on `/room/signal` use `application/vnd.chirp.signal`. Each frame starts with a four-byte big-endian length followed by up to 256 KiB of message data.

Send the first frame before waiting for response headers. The server allows five seconds for it. A zero length defers negotiation until after JOIN. Alternatively send an early Protobuf `SessionDescription` of type `offer` with nonempty SDP, no track mapping and no unknown fields. Go constructs a LiveKit protocol 16 join request with auto-subscription off.

Subsequent upstream frames carry a nonempty `SignalRequest`. Downstream frames carry a `SignalResponse`. An empty upstream frame or a message outside the [allowed set](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go#L222) ends the stream. If the gateway can’t reach the media service, it can return 502 before the stream starts.

The optional `Chirp-Media-SDK` header accepts a single lowercase value. `swift`, `android` and `windows` map to LiveKit `SWIFT`, `ANDROID` and `GO`. Omission means `UNKNOWN`. Empty, multiple and other values fail. The hint can help the media service prefer [hybrid key exchange](/en/reference/architecture#media-dtls-pq). It grants no permissions and doesn’t guarantee the result.

[Directory limits](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [Writing events](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/stream.go) · [Signaling](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) · [Room key rotation](/en/reference/e2ee-v6#rotation)

## Why does an admin write return 428? {#intent}

Consider approving a registration. The admin interface presents the two requests as [one confirmation](/en/hosting/admin-console#confirm). Keep the **original request bytes** in the client.

1. While signed in as an admin, send `request` and `fingerprint` to `/admin/approve` without `Chirp-Intent`.
2. On 428, verify that `operation` matches the path, `digest` is the SHA-384 byte string of the body, and `challenge` consists of 64 lowercase hex characters. Show the request and full fingerprint to the admin.
3. If they confirm, resend the same bytes with the same login and path within 60 seconds of issue. Include `Chirp-Intent: <challenge>`. If they cancel, stop at step two.

A tunnel holds one outstanding challenge. A new one replaces it. An attempted confirmation consumes it. After a timeout or lost reply, refresh the request list before asking the admin to confirm again. [Admin handler](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/adminhttp/admin.go#L34)

## Decide what to do after an error {#errors}

Check status and response type first. Inner errors usually return a CBOR text value. A 428 or `ROUND_REPLACED` carries a map. A stream can fail with only a status or plain text at startup, or simply end later. Outer chunk requests may return JSON errors or gateway responses.

| HTTP | Result and next step |
| --- | --- |
| 400 | `INVALID` means check encoding, size, field combinations and voice profile. Change the name on `RESERVED_NICKNAME`. Oversized requests can get an empty response |
| 403, 404 | For `DENIED`, check authorization, password and admission before assuming a ban. For `NOT_FOUND`, check path, object and version |
| 409 | On `PROFILE_REQUIRED`, check the first request. On `PROFILE_MISMATCH`, stop and check both versions |
| 409 | Follow [reconnection steps](#reconnect) on `LOGIN_EXPIRED`. Preserve an available admin on `LAST_ADMIN`. Refresh invitations on `SAS_PEER_BUSY` |
| 409 | Wait for a slot on `ROOM_FULL`. Recheck stage and revision on `CONFLICT`. Handle `ROUND_REPLACED` during permit renewal as described below |
| 413 | Check space and record counts on `ATTACHMENT_QUOTA`. Contact the admin on `DIRECTORY_LIMIT`. Never discard part of the directory to proceed |
| 415, 428 | Check the media type for 415. Follow [admin confirmation](#intent) for 428 |
| 429 | `BUSY` can indicate rate limits or a full queue. Slow down and check deadlines |
| 503 | `BUSY` can mean password or avatar processing is busy. Back off. For `MAINTENANCE`, check the maintenance window |
| 500 | On `INTERNAL`, check site health and keep a sanitized record of the time, version and steps |

**`ROUND_REPLACED` during permit renewal.** Discard an old reply if you’ve already switched. For a reply to the current renewal, require that the client has sent `accept` for the candidate and still trusts the roster and authorization. Match `session, entry_id, round` against the current session, entry and active round. Match `replacement` and the 48-byte `hash` against the local candidate ID and confirmation digest. Treat mismatches as invalid replies.

If all checks pass, stop sending on the old round immediately. Wait for the ordered switch decision on your room stream. Verify it, activate without a permit and request a new one. Other 409 responses mustn’t trigger this path. [Windows handling](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/permit.go#L405) · [Apple handling](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/GroupSession.swift#L1003)

**Limits are grouped.** Per tunnel, preflight, reservation and room snapshots share a refill rate of 32 per second with a burst of 48. Using requests per second followed by maximum burst, the limits are 8/16 for reports, 4/8 for heartbeats and 2/10 for signed-in `/sas/open` calls. `/account/delete/challenge` allows a burst of three, refilling one every five seconds. Group setup, permits and chat share a separate 32/48 budget per room stream. The last tokens below three are reserved for permits and chat.

[Error mapping](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go#L487) · [Look up client errors](/en/reference/error-codes) · [Diagnostic logs](/en/reference/chirplog)

## Signed identity objects {#cose}

Chirp uses [COSE_Sign1](https://www.rfc-editor.org/rfc/rfc9052.html#section-4.2) with tag 18. The protected header is the deterministic encoding of `{1: -50}`. The unprotected header is `{}` and external associated data is an empty byte string. Each payload starts with `[6, kind, sid, origin, …]`. The remaining elements appear below in order. Times are Unix seconds, and `H` is SHA-384 of the original bytes.

| Kind and issuer | Remaining elements |
| --- | --- |
| `delegation`, site root | Generation, start, expiry, online signing public key |
| `manifest`, online key | Generation, `H(full delegation)` |
| `device`, account root or parent device | Account ID, device ID, parent digest, public keys for signing, login and peer exchange |
| `revoke`, another device on this account | Account ID, issuer certificate digest, target device ID, target certificate digest |
| `device-status`, online key | Generation, challenge, issue time, refresh time, expiry, account revision, account ID, account root, device ID, certificate chain, ban flag, revocation flag, evidence |

The first device certificate uses the account root public key digest as its parent digest. Subsequent certificates use the full parent certificate digest. [Identity format](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/protocol.go) · [Authorization and trust](/en/reference/identity-and-pki)

## Calling the shared Rust core from C {#abi}

Use a separate `ChirpMLSContext` per site session. Check operation numbers, argument order and ownership against the [matching header](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h). `CHIRP_FRAME_ABI = 2` defines a local calling convention, independent of the application profile.

- `chirp_mls_call` borrows input for the call. A return of 0 means success, −1 rejection and −2 an internal voice failure or panic. On −2, stop and clean up this entry. Return each nonempty output buffer unchanged to `chirp_mls_buffer_free` exactly once. Free the context after all calls finish.
- Operations 1–12 cover identity and backups, 20–28 tunnels, login and status, 30–38 short codes and pairing. Use 40–46 for rooms and handshakes, 50–54 and 60 for group creation and confirmation, 57–59 for chat and 63–69 for rounds, permits, authorization, switching and suspension.
- Operations 70–73 set the local verification mask, prepare reports, recheck before acceptance and read the current view. Operations 74–76 create a rotation challenge, prepare additional reports and switch rounds with an unchanged roster. Reading the view doesn’t grant sending rights.

**Real-time voice uses `chirp_voice_*`.** Transmit input takes 1–4,096 bytes with 30 extra bytes for output. The Apple, Android and Windows clients all cap transmit input at 1,070 bytes. [Check for oversized frames](/en/reference/chirplog#voice). Receive input takes 31–4,126 bytes and output is 30 bytes shorter. Pass the actual capture round for transmit and `NULL` for receive. Never overlap the input and output buffers.

| `chirp_voice_frame` | Host action |
| --- | --- |
| `0 OK` | Check bytes written. Recheck the platform binding and local receipt before handoff. Never send the receipt over the network |
| `1 STALE` | Drop duplicates, expired frames and frames outside the window |
| `2 DENIED` | Drop and check binding, intent, capture round and permit |
| `3 AUTH` | Drop on authentication failure or ambiguous source round |
| `4 BUFFER` | Check input and capacity. Never reuse an allocated frame number |
| `5 TX_EXHAUSTED` | All 65,536 frame numbers allocated. Wait for the next regular round |
| `6 INTERNAL` | The core closed the voice session. Stop all directions and clean up immediately |
| `7 BUSY` | Drop the frame when busy or over budget to avoid blocking other tracks |

**These receipt checks have different success values.** Before sending, check `chirp_voice_valid(...) == 1`. On receive, require `chirp_voice_valid_source(...) == CHIRP_FRAME_OK` (value 0), a valid source round and `remaining_ms > 0`. The source may be the current round or the previous one during grace. The check neither renews nor consumes the receipt. Drop on failure and never deliver old buffer contents.

Retain across threads, unbind on track changes, then revoke and drain callbacks on leave.

[Voice call boundary](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/ffi.rs) · [Per-frame audio](/en/reference/e2ee-v6#per-frame-voice) · [Build and test](/en/development/testing)
