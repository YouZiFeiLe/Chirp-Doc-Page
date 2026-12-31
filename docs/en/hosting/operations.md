---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:17:33+08:00'
description: "Look up server commands, ports, configuration and backup paths for the two Compose files and the standalone binary."
---

# Commands, settings and ports

[Get an invite](/en/hosting/verification#invite) · [Approve the first admin](/en/hosting/verification#bootstrap) · [Annual renewal](/en/hosting/renewal) · [Back up a site](/en/hosting/maintenance#backup-and-check) · [Find the logs](/en/hosting/troubleshooting#logs)

For quick setup, use the original root shell on the server. A regular account may lack access to `/data/chirp`. Keep the permissions in place and check which Docker host you’re using. **For a source deployment, replace `cd /data/chirp` in the command block below** with the absolute path to the original `deploy/` directory, for example `cd /srv/Chirp/deploy`. Check that it contains the Compose file you used to start the site. Both configurations use the project name `chirp` by default. Avoid switching between them on the same host.

## Common commands {#commands}

Running the entire block lists the containers and app version, then displays the invite. The health check is silent on success and stops the block on failure. Scroll sideways for long commands. **Share the invite privately.** Keep terminal screenshots out of public support posts.

```sh
(
  set -eu
  cd /data/chirp
  docker compose ps -a
  docker compose exec -T app \
    /usr/local/bin/chirp version
  docker compose exec -T app \
    /usr/local/bin/chirp healthcheck
  docker compose exec app \
    /usr/local/bin/chirp invite
)
```

In those examples, `docker compose exec app` selects the running application container. The `chirp` program inside it handles the rest of the command.

| Command | When to use it |
| --- | --- |
| `chirp help`, `chirp version` | Show usage, version, protocol, required schema and target SQLite version. To check the actual database, [stop writes and inspect it read-only](/en/hosting/maintenance#readonly-db-check). Version output alone says nothing about service health |
| `chirp healthcheck` | Check `127.0.0.1:18115/healthz` with a two-second timeout. This address stays fixed even with a custom listener. Test external media separately |
| `chirp invite` | Display the same connection code and QR code again. Requires access to the site database |
| `chirp admin bootstrap --request ID` | Accept a pending registration. [Check the full fingerprint on the applicant’s device](/en/hosting/verification#bootstrap) and enter it at the prompt. Use the client for subsequent approvals |
| `chirp init`, `chirp serve` | [Create a site manually](/en/hosting/manual#offline) and start the app. Running without arguments also starts `serve`. Automatic setup handles both |
| `chirp rotate-online-key --root FILE` | Stop the app and check the site history first. [Issue the next generation](/en/hosting/renewal#manual), retaining the same site identity. Old sessions end |
| `chirp init-demo`, `chirp serve --demo` | For a [dedicated review site](/en/hosting/app-review) only. Pass both `--origin` and `--out` explicitly at setup |

::: details Entering the site root backup password
`init`, `init-demo` and `rotate-online-key` accept 16 to 1,024 bytes. A character can take multiple bytes. Terminal input is hidden. Enter the password twice at setup and once for renewal. If you omit `--root` on `init` or renewal, the command uses `server-root.chirproot` in the working directory.

Nonterminal input reads one line, strips trailing LF and CR, and skips confirmation. Use this only with controlled standard input. Keep passwords out of arguments, environment variables, scripts and logs.
:::

## Which ports need public access? {#ports}

<NetworkTopologyDiagram />

| Port | Who connects where |
| --- | --- |
| TCP 443 | Clients reach the HTTPS proxy for discovery, the tunnel and file chunks. Include any nonstandard port in the site address at initialization |
| UDP 7882 | Clients reach **the host running LiveKit** directly. Behind NAT, forward the same UDP port to this host. The supplied settings disable TCP media fallback and TURN |
| TCP 80 | [HTTP-01](/en/hosting/http-01) needs public access for validation and renewal. With [DNS-01](/en/hosting/dns-01), bind to `127.0.0.1:8080` instead. Existing Nginx installations depend on their own validation method |
| TCP 18115 | Nginx connects to the app. The host publishes it on loopback by default. Bundled Nginx uses `app:18115`. [Choose an external upstream](/en/hosting/existing-nginx#upstream) |
| TCP 7880 | The app reaches the management and signaling interfaces at `livekit:7880` privately. Keep `/rtc` and `/admin` off the public proxy |

## Why a change to .env had no effect {#config}

Compose passes only the settings in the service definition. The regular launcher doesn’t load an extra `.image.env`. Restarting an existing container preserves its old environment. **The database stores the site address. Changing a domain variable won’t move the site.**

For a configuration change on the **same version**, follow these steps. To change versions, begin with [upgrade planning](/en/hosting/maintenance#upgrade).

In the original deployment directory, [verify the project, images and mounts](/en/hosting/verification#mounts). Run `docker compose config --services`, record the service list and keep a copy of the original configuration. Compare image IDs before scheduling downtime.

### Same tag, same image? {#same-images}

`config --images` lists names only. Before recreating containers, run this read-only check in the original deployment directory to compare image IDs. It works with stopped containers too. It checks `app`, `livekit` and, if enabled in the current configuration, `nginx`.

<<< @/.vitepress/snippets/check-images.sh

Look for one line per expected service, followed by `OK`. If a container or local image is missing or an ID differs, stop and locate the original settings and images. For a planned change of version, [follow the upgrade steps](/en/hosting/maintenance#upgrade).

**Came here just to check IDs?** Return to the instructions that brought you here. If [switching to your own proxy](/en/hosting/existing-nginx#start), expand “Switch an existing site from bundled HTTPS to your own Nginx” and continue at item 4. To repair the bundled proxy alone, see the next section. For app or media changes, [recreate the stack](#recreate).

### Retry just the bundled HTTPS proxy {#proxy-only}

Check `docker compose ps -a` for all three original containers. Verify that `app` and `livekit` are healthy and no [setup or renewal markers](/en/hosting/troubleshooting#startup) remain. For a new site that never had an `nginx` container, [add the proxy](/en/hosting/troubleshooting#add-proxy). If an existing container is missing or an upstream service is unhealthy, [troubleshoot startup](/en/hosting/troubleshooting#startup). On a site with members, agree on downtime first and wait for calls and transfers to finish.

- **Only DNS, external port access or the plugin credentials file changed.** If the endpoint works again, you’re done. If you still need to retry, run `cd /data/chirp && docker compose restart nginx`.
- **Only the proxy’s validation settings in `.env` changed.** Keep the original site address and service list. After saving, [compare image IDs](#same-images) again. Once you see `OK`, run the next command to recreate only `nginx`.
- **You also changed the media IP or app configuration.** Skip this command and [follow the full procedure](#recreate).

```sh
cd /data/chirp &&
  docker compose up -d --no-deps --no-build --pull never \
    --force-recreate --wait --wait-timeout 600 nginx
```

Run `docker compose ps -a`, check that all three services are healthy and [test public access](/en/hosting/verification#compare-discovery). On failure, check the logs for [HTTP-01](/en/hosting/http-01#renew) or [DNS-01](/en/hosting/dns-01#ready). Don’t initialize again.

### Recreate the stack using the original images {#recreate}

Use this only with the original project, Compose file and service list. **Stop at the previous section for proxy-only changes.**

1. For an existing group, [start maintenance](/en/hosting/admin-console#maintenance). Ask members to save files, finish pairing and leave. Restarting the app interrupts sessions and transfers. On a new site without an administrator, restrict public access and skip the in-app switch.
2. [Stop writes and back up](/en/hosting/maintenance#stop). For source deployments, [adapt the paths and file list](/en/hosting/manual#source-compose). Confirm you can restore the site, then edit and save `.env`. Keep the original site address.
3. Compare `docker compose config --services` with the original list and [check image IDs](#same-images) again. Run the command below only if everything matches and you see `OK`. If the check fails, restore the old settings, confirm the original containers and mounts, then [restart as after a backup](/en/hosting/maintenance#readonly-db-check).

```sh
docker compose up -d --no-build --pull never \
  --force-recreate --wait --wait-timeout 600
```

Verify the version and [public endpoint](/en/hosting/verification#compare-discovery). If a proxy forwards requests by service name, check that it resolves the new address. On an existing site, sign in with the original account, end maintenance manually and [test calls and attachments before reopening](/en/hosting/maintenance#reopen). On a new site, [activate the first administrator](/en/hosting/verification#bootstrap). If startup fails, [troubleshoot it](/en/hosting/troubleshooting#startup). Don’t initialize the site again.

### What the app reads {#app-env}

| Variable | Standalone default and meaning |
| --- | --- |
| `CHIRP_DATABASE_PATH` | `data/chirp.db`, a local path relative to the working directory. Rejects `file:` and `:memory:`. Both Compose files specify `/data/chirp.db` |
| `CHIRP_LISTEN_ADDR` | `127.0.0.1:18115`. The image uses `0.0.0.0:18115`. Host publishing is a separate setting |
| `CHIRP_PUBLIC_ORIGIN` | Empty. Regular `init` prefers `--origin`. Root Compose can form an HTTPS address from `CHIRP_DOMAIN`. Replace the example address in the source setup |
| `CHIRP_LOG_LEVEL` | `info`. Use `debug` briefly for diagnosis or choose `warn` or `error`. An invalid level prevents startup |
| `CHIRP_ROOM_WAIT_IDLE` | `5m`. How long a waiting request can go without progress while peers report their status |
| `CHIRP_ROOM_WAIT_BUILD` | `3m`. Inactivity limit while queued or preparing to join. The first candidate also has a reservation deadline |

Both timeouts use Go duration syntax with a minimum of `2s`. **Only the source Compose file forwards these two variables to the container.** Adding them to the quick setup’s `.env` alone has no effect. See [waiting states and deadlines](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/waiting.go).

### What Compose reads {#compose-env}

| Applies to | Variables and purpose |
| --- | --- |
| Quick setup | `CHIRP_IMAGE` defaults to `latest`. The [quick setup](/en/hosting/#start) requires a specific version tag and checks the digest separately after pulling. An `@sha256:…` reference won’t pass that example’s tag check |
| Source | `CHIRP_IMAGE` names the [locally built image](/en/hosting/manual#source-compose). It defaults to `chirp-server:0.14.0`. The commit and build arguments determine what’s in that image |
| Both | `CHIRP_HTTP_PUBLISH_IP` defaults to `127.0.0.1` |
| Root | Set `CHIRP_RTC_NODE_IP` to the media server’s public IPv4. LiveKit is pinned to `v1.14.1` |
| Bundled HTTPS | `COMPOSE_PROFILES=https` enables SWAG. Set `CHIRP_DOMAIN` and a contact email in `CHIRP_ACME_EMAIL`. `CHIRP_ACME_METHOD` defaults to `http`. For `dns`, `CHIRP_DNS_PLUGIN` defaults to `cloudflare` |
| Bundled HTTP listener | `CHIRP_NGINX_HTTP_BIND` defaults to `0.0.0.0:80`. Change this mapping to free port 80 even when using DNS validation |
| Source | `CHIRP_LIVEKIT_IMAGE` defaults to `livekit/livekit-server:v1.14.1`. Put the public IPv4 in `rtc.node_ip` in `livekit.yaml` |

## Files and permissions {#paths}

Paths are relative to your chosen `compose.yaml`. The standard setup runs the app and media services as `65532:65532`. Avoid symbolic links in persistent paths. For a permission error, check the owner and mount before changing access.

| Path | What lives here |
| --- | --- |
| `data/` | Mounted at `/data`. Directory mode `0700`, `chirp.db` mode `0600`. Back up the database, WAL and keys together at one point in time |
| `data/keys/` | Read-only for the app. Each generation has `root.der`, `online.der`, `delegation.cose` and `manifest.cose`. Only the current one should retain `online.key` |
| `data/keys/livekit.keys` | Private credentials shared by the app and LiveKit. Mounted read-only at `/etc/livekit.keys` in LiveKit |
| `data/attachments/` | Temporary ciphertext in root Compose. The source setup uses an `attachments` volume. Both appear at `/data/attachments`. **Automatic cleanup runs here. Store nothing else in it** |
| `log/` | The app writes to `/app/log`. The official image rotates `chirp-YYYY-MM-DD.log` on Hong Kong dates and keeps today and the previous six days |
| `secrets/swag/` | Bundled HTTPS certificates and DNS credentials. Secure and back them up separately |
| `root-backup/` | Temporary root-owned handoff for the site root backup and password. [Check both and store them separately](/en/hosting/#backup), then remove the server copies |

The optional `tmpfs` in the source Compose comments is 2 GiB. If enabled, it can fill up before the 4 GiB site limit for active attachment ciphertext.

## Run the binary directly {#binary}

Use this path if you already manage processes, a proxy and LiveKit independently. The app must be able to reach `livekit:7880` privately. Run the following steps separately as one dedicated service account. Put `chirp` on `PATH`, prepare an empty private `/srv/chirp` for that account and mount a separate writable drive at `/mnt/chirp-offline`.

**1. Initialize a new site just once.** Enter the final HTTPS address and the password twice. On success, check the root backup, store its password separately and unmount the drive.

<<< @/.vitepress/snippets/binary-init.sh

If initialization stops, preserve `/srv/chirp/data` and `/mnt/chirp-offline/site`. Confirm all writers have stopped. If there’s a database, replace `cd /data/chirp` with `cd /srv/chirp` in the [read-only check](/en/hosting/maintenance#readonly-db-check). If a site record exists, don’t initialize again. A failed check doesn’t prove that the site is empty. Preserve both originals while you establish what completed and what’s missing.

**2. Start LiveKit before the app.** The [media template](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/livekit.yaml.example) assumes a container. Adapt three settings before starting a standalone service.

- Set `rtc.node_ip` to the media host’s public IPv4 address. Clients need direct access on UDP 7882.
- The template listens on all IPv4 addresses. **Restrict TCP 7880 to the Chirp app** before starting LiveKit. Keep it off the public internet. Configure the app host to [resolve the name `livekit`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) to a private address. Loopback works if both services share a host.
- Set `key_file` to the file path visible to LiveKit. Keep the original `data/keys/livekit.keys` at `0600`. If the processes use separate accounts, provide an identical copy readable only by the LiveKit account. Give LiveKit read-only access to just that file. Chirp needs read-only access to the full `data/keys` directory and write access to its database and log directories.

Once LiveKit is running, start Chirp in the first terminal.

```sh
cd /srv/chirp && CHIRP_DATABASE_PATH=/srv/chirp/data/chirp.db chirp serve
```

**3. Open another terminal.** Check the service and get an invite under the same account. Even the invite command opens the database and needs write access to it and its WAL.

```sh
chirp healthcheck && CHIRP_DATABASE_PATH=/srv/chirp/data/chirp.db chirp invite
```

[Set up the proxy](/en/hosting/existing-nginx#proxy) and [test external access](/en/hosting/verification#compare-discovery). On the first device, [save and check the recovery file and password](/en/guide/first-call#backup) before submitting the registration request. After you get the receipt, run the command below on the server. Enter the 64-character request ID. Check the applicant and copy the full 96-character fingerprint from the applying device. Once approved, use that same device to [activate the account and sign in](/en/hosting/verification#activate).

<<< @/.vitepress/snippets/binary-bootstrap.sh

[Command implementation](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) · [Root Compose](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) · [Source Compose](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.yaml)
