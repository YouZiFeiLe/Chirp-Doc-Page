---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:17:33+08:00'
description: "Diagnose startup, HTTPS, sign-in, audio and transfer failures. Know when to retry and when to preserve the site for recovery."
---

# Server troubleshooting

[Startup](#startup) · [Logs](#logs) · [Connection](#https) · [Sign-in](#login) · [No sound](#media) · [File transfer](#files)

Start with two questions. **Is one device affected, or everyone? What was the last thing that worked?** For one listener, check [the device first](/en/guide/help#sound). If everyone can send messages but nobody can hear anything, start with the media network.

::: warning When to stop
If the original site directory suddenly looks empty, a root fingerprint changes, the generation goes backwards or two different certificates appear for the same generation, isolate the public endpoint and stop all writers. Preserve the files and off-server records. [Check the site history](/en/hosting/maintenance#three-histories). Don’t run `init` again, empty the directory, issue another certificate or ask members to delete local identities.
:::

## Setup fails or a service won’t start {#startup}

Use a root shell on the server. If first startup times out, wait for the launcher to exit. **Setup may have finished even if the site is unreachable.** These commands show the markers in the deployment directory before checking mounts and containers, even if the configuration is invalid.

These checks are read-only. With source Compose, replace every `/data/chirp` in the checks, log commands and handoff steps with the actual `deploy/` path. On a phone, swipe across the code to read the full commands.

<<< @/.vitepress/snippets/inspect.sh

- **`FOUND · .initializing`** — [Check interrupted setup](/en/hosting/maintenance#interrupted) even if `root-backup` is present.
- **`FOUND · .renew-incomplete`** — Keep `app` stopped and [check the last renewal](/en/hosting/renewal#interrupted).
- **Only `root-backup` is present** — [Collect and verify both files](/en/hosting/#backup), then store them separately.
- **You see `SYMLINK` or an expected directory is missing** — Check the working directory and disk mounts first. `ABSENT` means the path wasn’t found. A missing `chirp.db-wal` alone doesn’t indicate damage.

| Symptom | What to check next |
| --- | --- |
| Existing containers, volumes, files or `.initializing` | The [launcher](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh) guards against creating a site over existing data. Check the project name, disk mounts and [where setup stopped](/en/hosting/maintenance#interrupted). Keep the volumes intact |
| No containers | Check which `compose.yaml` and project you’re using. A regular site defaults to `chirp`. Check whether the images were pulled and the launcher finished |
| `app` keeps restarting | [Check permissions](/en/hosting/operations#paths). The app writes the database, logs and temporary files. It needs to read the current private key and `livekit.keys`. Check the host clock, settings and logs |
| `STOP · .deploy.lock` or “另一个发布仍在执行。” | A deployment command couldn’t acquire the lock. Wait for other tasks to finish, then check `flock` and directory permissions. The lock file itself is normal. Leave it in place |
| `lock data directory for serve` | Read the end of the error. If the directory couldn’t open, check mounts and permissions. If it’s locked, identify the process and stop any duplicate service cleanly. [Get an invite](/en/hosting/verification#invite) from the running container |
| `unexpected key directory`, `unexpected private key` or `unfinished key issuance` | Keep the site stopped. [Find out whether renewal committed](/en/hosting/renewal#interrupted). Directory numbers alone can mislead |
| Only LiveKit fails | Root Compose waits for a healthy `app`. Then check UDP 7882 for conflicts, the media address for placeholders and access to the same `data/keys/livekit.keys` |
| Bundled Nginx is absent or unready | Never created the proxy? [Check the profile](#add-proxy). For an existing proxy, check `COMPOSE_PROFILES=https` and the health of `app` and LiveKit. Check certificate logs, DNS, port 443 and the binding in `CHIRP_NGINX_HTTP_BIND`. [HTTP validation](/en/hosting/http-01) uses 80. The [DNS example](/en/hosting/dns-01) uses 8080 on loopback |

### Only nginx is missing on a new site {#add-proxy}

In `/data/chirp`, run `docker compose --profile https ps -a` to include stopped containers.

- **You see `nginx`, even if it exited.** Check the [certificate and proxy logs](#logs), then [retry the existing proxy](/en/hosting/operations#proxy-only).
- **The proxy used to exist or you’re unsure.** Check the [original project and mounts](/en/hosting/verification#mounts). If you’ve lost a container, follow [the recovery steps](/en/hosting/maintenance#missing).
- **The new site never had an `nginx` container.** Two services are enough if you [use your own proxy](/en/hosting/existing-nginx#ready). Use the commands below only if you meant to enable bundled HTTPS and missed the profile.

::: details How do I add just the proxy after the quick setup?
1. Confirm this is a new `chirp` project with the single top-level `compose.yaml` from the quick setup. [Check for interrupted setup or renewal](#startup) and [collect the root backup](/en/hosting/#backup). Verify the images, mounts and original domain. Both `app` and `livekit` must be healthy.
2. Add `COMPOSE_PROFILES=https` to the original `.env`. Keep the site address and other service settings unchanged. Check the domain, email, validation method and any credentials for [HTTP validation](/en/hosting/http-01#prepare) or [DNS validation](/en/hosting/dns-01#credentials). Make sure 443 and the configured HTTP port are free.
3. In a root shell on the server, run the following block. It pulls and starts only `nginx` and skips initialization.

<<< @/.vitepress/snippets/first-nginx.sh

Once all three show `healthy`, [check public access](/en/hosting/verification#compare-discovery). If the command stops early, list the containers again. If `nginx` now exists, follow the first case above and read the logs.
:::
## Find the logs {#logs}

Both Compose files disable Docker logging for `app` and `livekit`. The official app image writes daily JSON logs in `log/`. It keeps today and the six previous days by Hong Kong date.

<<< @/.vitepress/snippets/app-logs.sh

If your host lacks Hong Kong time zone data, pick a dated file from the listing. The app can exit on an argument, key or permission error before it opens a log. Check launcher output and container status, then reproduce in isolation if necessary. Avoid starting another app on the same data.

For bundled HTTPS, also check `cd /data/chirp && docker compose logs --tail=100 nginx`. Review the raw logs locally.

::: details Read the event field
| Event | Where to look |
| --- | --- |
| `logging.configured`, `http.listening` | At the default `info` level, these mean the logger is ready and the service is listening |
| `service.failed` | Read `operation`. Check ports for `listen`, gateway startup for `gateway.initialize` and runtime errors for `serve` |
| `media.cleanup.failed` | Check `pending`, `failed_checks`, `oldest_failure_ms` and the link to LiveKit. Look for `media.cleanup.recovered` on recovery |
| `database.prune.failed`, `database.maintenance.failed` | Check disk space, write permissions and [database integrity](/en/hosting/maintenance#readonly-db-check). Stop writers before inspecting the database |
| `tunnel.cleanup_failed` | Cleanup failed at the end of a tunnel. Check the time of disconnection and the database state |
:::

## The website responds but the app can’t connect {#https}

Bundled HTTPS returns 404 at `/` by design. In [the external checks](/en/hosting/verification#compare-discovery), expand **Compare the upstream and public discovery manifests**. Use GET requests here and avoid `curl -I`. If the upstream `/livez` doesn’t respond, check the [containers](#startup) and [actual binding](/en/hosting/verification#mounts) first.

1. **`/livez` returns 200 but `/healthz` or discovery returns 503.** The process is alive. Check the system clock, [online certificate expiry](/en/hosting/renewal#dates) and current database generation. If the certificate is valid and the error persists, stop writes and [check a database copy](/en/hosting/maintenance#readonly-db-check). After a completed renewal, [follow the restart steps](/en/hosting/renewal#resume). In the final 60 seconds, issuing fresh device status proofs can fail while health still returns 200.
2. **The upstream works but the public URL redirects, returns HTML or differs.** Check certificates, hostname, routes and caching. `/.well-known/chirp/v6` must return `200 application/cbor` directly. Avoid redirects to correct the site address.
3. **Discovery matches but the tunnel fails.** Check the WebSocket upgrade on `/v6/tunnel`, HTTP/1.1, `Upgrade` and `Connection`. Follow the [proxy template](/en/hosting/existing-nginx#proxy) for buffering and long timeouts. Recheck the invite and root fingerprint.
4. **A device fails its network time check.** Enable automatic date and time. Try a network with working time servers. Clients allow a difference of ±2 seconds. Check that the device can send requests to UDP 123 and receive replies. Leave inbound ports on the Chirp server unchanged.

## Connected, but sign-in or account changes fail {#login}

- **Approved but locked out** — Check the [request type](/en/hosting/admin-console#approval). For a new registration, [check status, activate and sign in](/en/hosting/verification#activate) on the device that applied. For recovery, sign in on the requesting device and [review access on older devices](/en/guide/devices#recover). Check device status and recent sign-ins elsewhere too.
- **`409 PROFILE_REQUIRED` or `PROFILE_MISMATCH`** — The first means a request arrived before the profile declaration finished. The second can mean invalid content or format. Reconnect. If it keeps happening, check that both ends support [the same profile](/en/reference/error-codes#profile), `chirp-room-security-v1`.
- **`413 DIRECTORY_LIMIT`** — The [authorization directory](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) holds up to 2,048 accounts and 8,192 devices. It includes banned accounts that were activated and revoked devices so others can verify signed denials. Bans won’t free up space. [Encoding limits](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) apply to individual items, chunks and the total of 8 MiB.
- **`DIRECTORY_INVALID`** — Reconnect. If the error persists, check that the directory arrived in full and in the expected format.
- **Deletion wasn’t confirmed** — Keep the local identity. The server may have finished deleting the account before the connection dropped. Ask the administrator to check the account, then [review the deletion steps](/en/guide/devices#delete-account). Developers can check for a CBOR `null` success receipt.

## Can’t join or can’t hear anyone {#media}

1. **Can’t get in** — Check maintenance, capacity and the room password. Rooms hold up to 10 people and reservations count. After a password change, request entry again. While waiting, keep both parties online and [check room status](/en/guide/rooms-and-friends). You can join before verifying each other as friends.
2. **One person is silent** — Check microphone access, mute and input on the sending side. Check listening, output and that person’s volume at the other end. Recheck after changing headsets, backgrounding the app or taking a call. [Audio settings](/en/guide/audio-and-profile)
3. **Everyone can send text but voice fails** — Compare two networks. Confirm that `CHIRP_RTC_NODE_IP` or `rtc.node_ip` in `livekit.yaml` points to the media server’s public IPv4 address. Check cloud rules, the host firewall and NAT for UDP 7882 traffic in both directions. The default setup has no TCP or TURN fallback. [See the different routes](/en/hosting/operations#ports)

Changed the media address? With top-level Compose, [apply the new settings](/en/hosting/operations#config). Restarting an existing container won’t reload `.env`. With source Compose, verify the `livekit.yaml` mount and have LiveKit reload the file. Test voice in both directions from two external networks.

::: details Diagnosing /room/signal
This [signaling endpoint](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go) runs inside the tunnel. For a `400`, check the room ID, entry ID, first frame and its five-second read deadline. The optional `Chirp-Media-SDK` header may appear once, with `swift`, `android` or `windows`. A `415` means `Content-Type` must be `application/vnd.chirp.signal`. For `403`, check the login and room admission. If several people see `403` at once, [check service health](#https). An expired certificate or a failed generation check can cause it too. For `502`, check connectivity to `livekit:7880` and the shared credentials. Keep this route private and omit signaling payloads from reports.
:::

## File transfer stalls or fails {#files}

| Where it fails | What to check |
| --- | --- |
| File too large at selection | The plaintext limit is 100 MiB per file. Reduce the size or split the file before sending |
| `413 ATTACHMENT_QUOTA` at reservation | Active ciphertext is limited to 512 MiB per room and 4 GiB per site. The 256 records per room and 4,096 per site include finished entries until cleanup. The first upload ticket is requested here too. If space and record counts look fine, check the ticket limit below |
| `413 ATTACHMENT_QUOTA` when requesting a chunk ticket | The site holds up to 4,096 unused tickets at once. Retry after tickets are used or expire |
| A chunk PUT returns `400 ATTACHMENT_INVALID` | Compare the actual byte count and `Content-Length` with the expected chunk size, especially on the last chunk. Check for `Content-Type: application/octet-stream` |
| A chunk PUT returns 413 | Check every proxy and gateway. Each request body can be up to 1 MiB. The template allows `1m`. Forward the exact path, body and `Content-Length` |
| A chunk request returns 404 | Preserve the path, `Authorization` and download `Range`. For downloads, check that the same room admission is valid and the recipient hasn’t been marked `skipped`. Each ticket works once. If a retry is still possible, the client needs a new ticket |
| A file card appears but the download stalls | Check disk space, upload progress and [recipient status](/en/reference/attachments#receipts). Losing the room event stream `/room/events` for about six seconds can skip a pending recipient who’s still in the room. The 15 minutes start at reservation, with no reset after upload. If skipped, expired or back after rejoining, ask the sender to check the current members before resending |

[File transfers](/en/reference/attachments) · [Error lookup](/en/reference/error-codes) · [Export diagnostics](/en/reference/chirplog)

**For public reports**, include the time and time zone, versions, error code and shortest steps to reproduce the issue. Omit raw logs, invites, request IDs, databases, private keys, recovery files, passwords, tickets and signaling data.
