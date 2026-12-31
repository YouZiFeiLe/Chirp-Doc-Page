---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Triage Chirp startup, HTTPS, sign-in, voice, and file-transfer failures—and know when it’s safe to retry versus when to freeze writes and preserve the site."
---

# Server troubleshooting

[Startup](#startup) · [Logs](#logs) · [Connection](#https) · [Sign-in](#login) · [No sound](#media) · [File transfer](#files)

Before running commands, ask two quick triage questions: **is this affecting one device or everyone, and what was the last thing that worked?** Those two answers usually cut troubleshooting in half—if one person can’t hear, check [that device’s audio settings](/en/guide/help#sound) first; if everyone in a room can chat over text yet nobody hears voice, jump straight to the media network.

::: warning When to stop
If a site’s data directory suddenly looks empty, a root fingerprint changes, the generation moves backward, or two different certificates appear for the same generation, stop immediately—isolate the public endpoint, halt all writes, preserve the directory and off-server records, and [verify the site history](/en/hosting/maintenance#three-histories). Never re-run `init`, wipe the directory, issue another certificate, or tell members to delete their local identities.
:::

## Setup fails or a service won’t start {#startup}

Work from a root shell on the server. If a first-time launch times out, wait for the launcher to exit on its own—**initialization may already have succeeded even if the public endpoint isn’t reachable yet**. The read-only check below surfaces state markers in the deployment directory before inspecting mounts and containers, so you still see critical markers even when `.env` or Compose has a syntax error.

If you deployed from source, replace `/data/chirp` with your actual `deploy/` path across the check, log, and handoff commands on this page. On a phone, swipe sideways to read full lines.

<<< @/.vitepress/snippets/inspect.sh

Check the markers printed at the top first, then match any remaining symptoms against the table below:

- **`FOUND · .initializing`** — Follow [interrupted setup](/en/hosting/maintenance#interrupted) even if `root-backup` is also present.
- **`FOUND · .renew-incomplete`** — Keep `app` stopped and [check the last renewal](/en/hosting/renewal#interrupted).
- **Only `root-backup` is present** — Setup reached handoff; [collect and verify both files](/en/hosting/#backup) and store them separately.
- **You see `SYMLINK` or an expected directory is missing** — Double-check your working directory and disk mounts first. `ABSENT` simply means the path wasn’t found, and a missing `chirp.db-wal` on its own does not mean the database is damaged.

| Symptom | What to check next |
| --- | --- |
| Existing containers, volumes, files or `.initializing` | The [launcher](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh) is protecting you from overwriting an existing site. Check the project name, disk mounts, and [where setup stopped](/en/hosting/maintenance#interrupted)—never wipe volumes just to see what happens |
| No containers | Confirm which `compose.yaml` and project name you’re targeting (the default is `chirp`), and verify that the images were pulled and the launcher actually ran |
| `app` keeps restarting | [Check directory permissions](/en/hosting/operations#paths)—`app` needs write access to the database, logs, and temporary attachments, plus read access to the current private key and `livekit.keys`. Check host time, settings, and logs as well |
| `STOP · .deploy.lock` or “另一个发布仍在执行。” | A deployment command couldn’t acquire the file lock. Wait for the active task to finish, then check `flock` and directory permissions—the lock file sitting on disk is completely normal, so leave it alone |
| `lock data directory for serve` | Read the end of the error carefully: if the directory couldn’t open, check mounts and permissions; if it’s already locked, track down the process holding it and cleanly stop any duplicate instance. Always [get invites](/en/hosting/verification#invite) from the running container |
| `unexpected key directory`, `unexpected private key` or `unfinished key issuance` | Keep the site stopped and [determine whether renewal committed](/en/hosting/renewal#interrupted)—never guess from directory numbers alone |
| Only LiveKit fails | Top-level Compose waits for `app` to become healthy first. After that, check whether UDP 7882 is already bound, whether the media IP is still a placeholder, and whether LiveKit can read the exact same `data/keys/livekit.keys` |
| Bundled Nginx is absent or unready | Never created the proxy? [Check whether the profile was omitted](#add-proxy). For an existing proxy, verify `COMPOSE_PROFILES=https` and the health of `app` and LiveKit, then inspect certificate logs, DNS, port 443, and `CHIRP_NGINX_HTTP_BIND` ([HTTP validation](/en/hosting/http-01) uses 80; the [DNS example](/en/hosting/dns-01) uses loopback 8080) |

### Only nginx is missing on a new site {#add-proxy}

In `/data/chirp`, run `docker compose --profile https ps -a` so stopped containers appear too, then follow the matching case:

- **You see `nginx`, even if it exited.** Read the [certificate and proxy logs](#logs), fix the issue, and [retry the existing proxy](/en/hosting/operations#proxy-only) according to what changed.
- **The proxy used to exist, or you aren’t sure.** Compare against the [original project and mounts](/en/hosting/verification#mounts); if a container was genuinely lost, follow [recovery with missing containers](/en/hosting/maintenance#missing).
- **The new site never created an `nginx` container.** If you planned to [use your own reverse proxy](/en/hosting/existing-nginx#ready), `app` and `livekit` are all you need; run the recovery block below only if you meant to enable bundled HTTPS and missed the profile.

::: details How do I add just the proxy after the quick setup?
1. Confirm this is a fresh `chirp` project using the single top-level `compose.yaml` from the quick setup. [Rule out interrupted setup or renewal](#startup), [collect the root backup](/en/hosting/#backup), and verify that images, mounts, and your original hostname are right while both `app` and `livekit` report healthy.
2. Add `COMPOSE_PROFILES=https` to your existing `.env`, leaving the site address and other service settings unchanged. Double-check the hostname, email, validation method, and credentials for [HTTP validation](/en/hosting/http-01#prepare) or [DNS validation](/en/hosting/dns-01#credentials), and confirm port 443 and your configured HTTP port are free.
3. From a root shell on the server, run the block below—it pulls and starts only `nginx` without touching initialization.

<<< @/.vitepress/snippets/first-nginx.sh

Once all three services report `healthy`, [verify public access](/en/hosting/verification#compare-discovery). If the command exits early, list the containers again—if `nginx` now exists, follow the first case above and check its logs.
:::

## Find the logs {#logs}

Both Compose files intentionally disable Docker’s container log driver for `app` and `livekit`. Instead, the official app image writes daily JSON logs into `log/` inside your deployment directory, keeping today plus the six previous days by Hong Kong date.

<<< @/.vitepress/snippets/app-logs.sh

If your host doesn’t have Hong Kong time zone data installed, simply pick the dated file from the directory listing. Also remember that `app` can exit on an invalid flag, key error, or permission failure before it ever opens a log file—check launcher output and container status first, and reproduce in isolation if needed rather than launching a second `app` against live data.

With bundled HTTPS, check `cd /data/chirp && docker compose logs --tail=100 nginx` as well, and keep raw logs local.

::: details Read the event field
| Event | Where to look |
| --- | --- |
| `logging.configured`, `http.listening` | At the default `info` level, these confirm the logger initialized and the HTTP listener came up |
| `service.failed` | Check `operation`: `listen` points to port bindings, `gateway.initialize` to startup initialization, and `serve` to runtime failures |
| `media.cleanup.failed` | Inspect `pending`, `failed_checks`, `oldest_failure_ms`, and connectivity to LiveKit; recovery logs `media.cleanup.recovered` |
| `database.prune.failed`, `database.maintenance.failed` | Check disk space, write permissions, and [database integrity](/en/hosting/maintenance#readonly-db-check), stopping writers before inspecting the DB |
| `tunnel.cleanup_failed` | Cleanup errored when a tunnel closed—correlate the timestamp with disconnect time and database state |
:::

## The website responds but the app can’t connect {#https}

A browser loading something at `/` only proves a web server answered—in fact, bundled HTTPS returns 404 at `/` by design. For a real check, open [external checks](/en/hosting/verification#compare-discovery) and expand **Compare the upstream and public discovery manifests**, making sure to use GET requests rather than `curl -I`. If even the upstream `/livez` doesn’t respond, inspect the [containers](#startup) and [actual bind address](/en/hosting/verification#mounts) first.

1. **`/livez` returns 200, while `/healthz` or discovery returns 503.** The process is alive, so look at the host clock, [online certificate expiry](/en/hosting/renewal#dates), and active database generation. If the certificate is still valid and 503 persists, stop writes and [inspect a database copy](/en/hosting/maintenance#readonly-db-check); if you just finished renewing, verify you followed the [restart steps](/en/hosting/renewal#resume). Note that during the final 60 seconds before expiry, issuing fresh device status proofs can fail even while `/healthz` still returns 200.
2. **Upstream works, but the public URL redirects, serves HTML, or differs.** Check TLS certificates, hostname matching, proxy paths, and caching—`/.well-known/chirp/v6` must return `200 application/cbor` directly, and you should never rely on HTTP redirects to paper over a mismatched site address.
3. **Discovery matches, yet the tunnel won’t connect.** Check the WebSocket upgrade on `/v6/tunnel`—HTTP/1.1, `Upgrade`, and `Connection` headers all have to pass through cleanly—and match the [proxy template](/en/hosting/existing-nginx#proxy) for disabled buffering and long timeouts. Re-verify the invite and root fingerprint too.
4. **A single device fails its network time check.** Enable automatic date and time on that device and test on a network with reachable NTP servers. Clients tolerate up to ±2 seconds of drift and need outbound UDP 123 with replies allowed back—no new inbound ports are needed on your Chirp server.

## Connected, but sign-in or account changes fail {#login}

- **Approved, yet still locked out** — Check which [request type](/en/hosting/admin-console#approval) was approved: a new registration must [check status, activate, and sign in](/en/hosting/verification#activate) on the original applying device, whereas recovery signs in on the requesting device and should be followed by [reviewing older devices](/en/guide/devices#recover). Check device status and whether the account just signed in elsewhere too.
- **`409 PROFILE_REQUIRED` or `PROFILE_MISMATCH`** — The first means an application request arrived before the profile declaration completed; the second usually points to malformed or mismatched declaration content. Reconnect first, and if it repeats, verify both ends support [the same profile](/en/reference/error-codes#profile), `chirp-room-security-v1`.
- **`413 DIRECTORY_LIMIT`** — The [authorization directory](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) caps out at 2,048 accounts and 8,192 devices. Activated accounts that were banned and revoked devices remain in the directory so peers can verify signed denials, which means banning never frees up slots. [Encoding limits](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) also apply per item, per chunk, and at 8 MiB overall.
- **`DIRECTORY_INVALID`** — Reconnect and retry; if it fails every time, check whether the directory payload is being truncated or corrupted in transit.
- **Account deletion wasn’t confirmed** — Keep the local identity for now. If the network dropped right before the receipt arrived, the server may already have completed deletion—ask an administrator to check the account status, then [follow the deletion guidance](/en/guide/devices#delete-account) (developers can check for a CBOR `null` success receipt).

## Can’t join or can’t hear anyone {#media}

1. **Can’t join a room** — Check whether maintenance mode is still active, whether the room is full, or whether the password recently changed. Rooms hold up to 10 people (including waiting reservations), and a password change requires re-requesting entry. If you’re waiting to be admitted, keep both sides online and [check room status](/en/guide/rooms-and-friends)—you don’t need to verify as friends before entering.
2. **Only one person is silent** — Have the speaker check microphone permission, mute state, and input device, while the listener checks playback, output device, and that person’s per-user volume. Always recheck after switching headsets, backgrounding the app, or taking a phone call. [Audio settings](/en/guide/audio-and-profile)
3. **Everyone can chat over text, but voice never connects** — Test from a second network for comparison, then verify that `CHIRP_RTC_NODE_IP` (or `rtc.node_ip` in `livekit.yaml`) points to the media server’s public IPv4 address and that cloud security rules, the host firewall, and NAT allow bidirectional UDP 7882—there is no TCP or TURN fallback in the default setup. [See the two routes](/en/hosting/operations#ports)

Updated the media address and nothing changed? With top-level Compose, [apply the new config](/en/hosting/operations#config) because merely restarting an existing container won’t reload `.env`; with source Compose, verify the `livekit.yaml` bind mount and reload LiveKit. Verify two-way voice across two external networks once it’s back.

::: details Diagnosing /room/signal
This [signaling endpoint](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) lives inside the encrypted tunnel. A `400` points to the room ID, entry ID, initial frame, or its five-second read deadline (the optional `Chirp-Media-SDK` header may appear at most once with `swift`, `android`, or `windows`). A `415` means `Content-Type` isn’t `application/vnd.chirp.signal`. For `403`, check sign-in and room admission—and if several users hit `403` together, [check service health](#https), since an expired certificate or failed generation check triggers it too. A `502` points to `livekit:7880` reachability or mismatched shared credentials. Keep this route private and never include signaling payloads in bug reports.
:::

## File transfer stalls or fails {#files}

| Where it fails | What to check |
| --- | --- |
| Rejected as too large at selection | Plaintext files cap at 100 MiB—compress or split the file before sending |
| `413 ATTACHMENT_QUOTA` at reservation | Active ciphertext caps at 512 MiB per room and 4 GiB site-wide, and record counts cap at 256 per room and 4,096 site-wide (including completed transfers until cleanup). Because the first upload ticket is issued during reservation too, check the ticket cap below if space and counts look healthy |
| `413 ATTACHMENT_QUOTA` when requesting a chunk ticket | The site allows at most 4,096 unused tickets at once—retry once existing tickets are consumed or expire |
| Chunk PUT returns `400 ATTACHMENT_INVALID` | Compare the actual bytes sent and `Content-Length` against the expected chunk size (especially on the final chunk), and confirm `Content-Type: application/octet-stream` |
| Chunk PUT returns 413 | Inspect every proxy and gateway along the path—each chunk body can reach 1 MiB, which the official template allows via `1m`, and the exact path, body, and `Content-Length` must pass through unaltered |
| Chunk request returns 404 | Preserve the original path, `Authorization`, and download `Range`. On downloads, also check that the room admission is still valid and the recipient hasn’t been marked `skipped`. Tickets are single-use, so the client requests a fresh ticket whenever a retry is still allowed |
| File card appears, but download stalls | Check disk space, upload progress, and [recipient status](/en/reference/attachments#receipts). Even while someone remains in the room, losing `/room/events` for around six seconds can mark a pending recipient `skipped`, and the 15-minute transfer window runs from reservation without resetting after upload. If skipped, expired, or returning after a rejoin, have the sender verify current room members and resend |

[File transfers](/en/reference/attachments) · [Error lookup](/en/reference/error-codes) · [Export diagnostics](/en/reference/chirplog)

**When asking for help publicly**, share only the timestamp and time zone, versions, error code, and the shortest steps to reproduce—never attach raw logs, invites, request IDs, databases, private keys, recovery files, passwords, chunk tickets, or signaling payloads.
