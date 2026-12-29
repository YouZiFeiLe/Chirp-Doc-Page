---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: "Symptom-based Chirp V6 troubleshooting: startup failures, directory locks, logging driver none, 503 discovery, 60-second expiry cutoff, waiting-room stalls, silent UDP audio, and chunk failures."
---

# Troubleshooting

Isolate which layer failed first: outer HTTPS discovery, inner post-quantum WebSocket tunnel, authorization snapshots, direct `7882/UDP` voice media, and `1 MiB` attachment chunks each follow distinct paths.

::: danger Do Not "Fix" by Re-Initializing or Wiping
**Never** run `chirp init` again, delete `chirp.db`, or wipe client local identities to troubleshoot a connection issue — doing so breaks monotonic generation/revision histories or strands clients permanently.
:::

## Quick Symptom Index

| Symptom | Start Here |
| --- | --- |
| Missing containers or immediate crash loop | [Service Won't Start](#not-running) |
| `docker logs` prints nothing for `app` or `livekit` | [Where Are the Logs?](#where-are-logs) |
| Schema or key generation mismatch after upgrade | Stop immediately; check [V6 Clean-Slate Rules](/en/hosting/) and [Read-Only Check](/en/hosting/maintenance#readonly-db-check) |
| `/livez` returns `200`, `/healthz` or discovery returns `503` | [Web OK, App Cannot Connect](#cannot-connect) |
| Lobby works, but stuck in waiting room or no audio | [Room or Audio Issues](#room-and-audio) |
| Chat works, attachments fail to upload or download | [Attachment Issues](#attachment-issues) |
| Init or certificate rotation aborted with error | Follow [Interrupted Ops Forensics](/en/hosting/maintenance#interrupted-ops) before touching files |

## 1. Service Won't Start {#not-running}

```sh
docker compose ps -a
docker compose config --quiet
ls -ldn data data/keys log
ls -ln data/chirp.db* data/keys/livekit.keys
```

1. **No containers found**: Confirm working directory and Compose project name (`chirp`). Manual deployments require running `chirp init` before `up`. If data vanished, inspect disk mounts first.
2. **`app` restart loop**: Verify UID/GID `65532:65532` can read `data/keys/` and `livekit.keys` and write `data/` (plus WAL/SHM), `log/`, and attachments. Check for symlinks, loose permissions, clock skew, or missing active-generation files. Errors like `unexpected key directory` or `unfinished key issuance` indicate leftover rotation state — follow [Interrupted Ops Forensics](/en/hosting/maintenance#interrupted-ops).
3. **`lock data directory for serve`**: [`cmd/chirp/lock_unix.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/lock_unix.go) enforces one `serve` process per data directory even on different ports. Stop duplicate processes cleanly; never launch a second `serve` just to run `chirp invite`.
4. **Only `livekit` fails**: Verify `CHIRP_RTC_NODE_IP` / `rtc.node_ip` is a valid public IPv4 (no placeholder), `7882/UDP` is free, and `data/keys/livekit.keys` is `0600` readable by `65532:65532`. `app` healthchecks do not probe LiveKit.

## 2. Where Are the Logs? {#where-are-logs}

Official Compose files set **`logging: { driver: none }`** on both `app` and `livekit` so container engines do not duplicate sensitive signaling or SDP logs. **`docker logs app` and `docker logs livekit` intentionally return empty.**

Read daily JSONL files under `./log/` (`Asia/Hong_Kong`, retaining today + 6 prior days):

```sh
ls -lt log/
tail -n 50 "log/chirp-$(TZ=Asia/Hong_Kong date +%F).log"
```

- Errors occurring before log initialization write to stderr.
- The bundled SWAG `nginx` container keeps `json-file` (`10m × 3`), so `docker compose logs --tail 100 nginx` works for ACME troubleshooting.

| JSONL `event` | Meaning |
| --- | --- |
| `logging.configured`, `http.listening` | Normal `info`-level startup sequence |
| `service.failed` | Check `operation`: `listen`, `gateway.initialize`, or `serve` |
| `media.cleanup.failed` | Inspect `pending`, `failed_checks`, `oldest_failure_ms` (LiveKit cleanup failures; clears with `media.cleanup.recovered`) |
| `database.prune.failed` / `database.maintenance.failed` | Check disk space, write permissions, and SQLite health |
| `tunnel.cleanup_failed` | Tunnel teardown failure; correlate with timestamp and DB state |

LiveKit logs `error` only by default (even errors can contain SDP or temporary ICE credentials; raising to `info` exposes room names, aliases, and IPs — reproduce in an isolated test site if verbose logs are needed).

## 3. Web OK, App Cannot Connect {#cannot-connect}

Run the [Direct vs Public Discovery Check](/en/hosting/verification#compare-discovery) using `GET` (never `curl -I`):

- **`/livez` `200`, `/healthz` or `/.well-known/chirp/v6` `503`**: Check host clock, online cert expiry, or an un-restarted `app` after `rotate-online-key` (online keys do not hot-reload).
- **Direct upstream OK, public domain returns `301`/`302`, `404`, HTML, or mismatched bytes**: Fix Nginx `server_name`, TLS certs, caching, or redirects. V6 clients **do not follow discovery redirects** and strictly require `200 application/cbor`.
- **Discovery matches, tunnel fails**: Check `/v6/tunnel` WebSocket `Upgrade` / `Connection`, `proxy_http_version 1.1`, disabled buffering, and `3600s` timeouts. If the client reports root or generation conflict, **isolate immediately and perform the [Three-History Audit](/en/hosting/maintenance#three-histories)**.
- **Discovery matches, tunnel immediately fails with `409 PROFILE_MISMATCH` or `PROFILE_REQUIRED`**: Client and server are on different protocol generations (`schema 102` requires locking `chirp-room-security-v1` on the first request). Upgrade both sides to matching releases.
- **Self-service account deletion reports an uncertain receipt (`CLIENT_ACCOUNT_DELETION_UNCERTAIN`)**: Clients require an exact 1-byte CBOR `null` (`0xf6`) receipt from `200 /account/delete` before erasing local identity. If the server has not been upgraded to `2026.12.26+` (older gateways returned an empty `{}` map) or the network dropped mid-request, the client preserves local identity and disables auto sign-in; upgrade the gateway or ask an administrator to confirm account state before retrying.
- **Tunnel connects, login, directory, or auth refresh fails**: Confirm approval, first-device activation, unbanned/undeleted status, and no takeover by another device. On `413 DIRECTORY_LIMIT` or `DIRECTORY_INVALID`, verify the directory has not exceeded stream limits (`> 2,048` accounts / `8,192` devices / `8 MiB`) or been truncated by a proxy. Also check online cert expiry: within the **final 60 seconds**, full-TTL snapshots cannot be signed even while `/healthz` reports `200`—perform [Online Certificate Rotation](/en/hosting/maintenance#rotate-online-key).

## 4. Room or Audio Issues {#room-and-audio}

1. **Nobody can join any room after maintenance/upgrade**: Confirm the admin manually clicked **End Maintenance** (timers and restarts never end maintenance).
2. **Some members talk, a newcomer stays stuck waiting (`checking` / `queued`)**: Verify the 10-slot limit (admitted + waiting), recent password changes (clears waiting reservations), and peer eligibility—`chirp-room-security-v1` no longer blocks entry on manual SAS, but expired authorization (`unavailable`), bans/revocations, or pinned identity conflicts (`blocked`) still block staging.
3. **Status is “E2EE Ready” but no sound**: Confirm speaker mic is ON and OS mic permission is granted (note: closing the desktop main window and locking the screen or switching audio peripherals on Android auto-mute the mic, whereas on iOS/iPadOS locking the screen keeps the mic active while an incoming/outgoing cellular or system call or microphone takeover leaves the room automatically), and confirm the listener enabled audio output on the right device. On a downgrade from Fully Verified to Restricted, mic uplink is held up to `300 ms` while the warning plays. Expand **Local Voice Reception** or inspect a client [`.chirplog`](/en/reference/chirplog) if only one track is silent.
4. **All audio fails while text works**: If `/room/signal` returns **`400`**, verify that the Go gateway (`app`) and `livekit/livekit-server:v1.14.1` were upgraded before distributing `2026.12.26+` clients (older gateways reject the new `Chirp-Media-SDK: swift | android | windows` header). Otherwise, verify internal `app → livekit:7880` connectivity, identical `data/keys/livekit.keys` on both containers, correct public IPv4 in `rtc.node_ip`, and bidirectional **`7882/UDP`** through firewall and NAT (no TCP/TURN fallback).

## 5. Attachment Issues {#attachment-issues}

- **`413` or only files > 1 MiB fail**: Check request-body limits on **every** proxy/WAF hop (`client_max_body_size 1m` minimum for `1 MiB` chunks), preserving exact `Content-Length`, path, body, and `Range` header.
- **`404`, auth failure, or aborted chunk**: Verify `Authorization: Bearer` pass-through, room membership, and original recipient scope. Chunk tickets are **single-use** — retries must request fresh tickets via the tunnel.
- **Card visible but download never completes**: Confirm sender is still uploading, recipient received the encrypted descriptor, disk space and server quotas (`100 MiB`/file, `512 MiB`/sender, `1 GiB`/room, `4 GiB`/site) are not exceeded, and the fixed **15-minute TTL from initial reservation** has not expired.

---

::: tip Sanitize Before Filing an Issue
Include sanitized timestamps, versions, error codes, and minimal repro steps. Inspect any exported [`.chirplog`](/en/reference/chirplog) first and **never attach** real connection codes, Request IDs, raw `chirp.db`, private keys, `.chirpkey` / `.chirproot`, passwords, chunk Bearer tickets, or raw signaling.
:::

**Source references**: [`cmd/chirp/lock_unix.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/lock_unix.go) · [`internal/logging/daily.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/logging/daily.go) · [`internal/logging/failure.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/logging/failure.go) · [`Client/apple/Shared/ClientError.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientError.swift)
