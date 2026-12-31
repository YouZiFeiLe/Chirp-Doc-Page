---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Reference for Chirp server commands, required ports, environment variables and backup directories across both Compose setups and the standalone binary."
---

# Commands, settings and ports

[Get an invite](/en/hosting/verification#invite) · [Approve the first admin](/en/hosting/verification#bootstrap) · [Annual renewal](/en/hosting/renewal) · [Back up a site](/en/hosting/maintenance#backup-and-check) · [Find the logs](/en/hosting/troubleshooting#logs)

For a quick setup, stay in the server’s root shell that you used to initialize the site. A regular user account usually lacks access to `/data/chirp`—leave those permissions tightened and verify that Docker is talking to the right host. **For a source deployment, replace `cd /data/chirp` in the block below** with the absolute path to your original `deploy/` directory (for example, `cd /srv/Chirp/deploy`), and verify that it contains the `deploy/compose.yaml` you started the site with. Both Compose files default to the project name `chirp`, so avoid running both on the same host.

## Common commands {#commands}

Running the entire block below lists container status, prints the app version, runs the health check and outputs the site invite. The health check stays silent on success and aborts the block if anything fails. Swipe sideways on mobile to read longer lines. **Share invites privately** and keep full terminal screenshots out of public support threads.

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

These commands cross two layers: `docker compose exec app` enters the running application container, and the `chirp` binary inside executes the subcommand.

| Command | When to use it |
| --- | --- |
| `chirp help`, `chirp version` | Print usage, binary version, protocol version, required schema and target SQLite version. To inspect the live database itself, [stop writes and run a read-only check](/en/hosting/maintenance#readonly-db-check); version output alone does not mean the service is running |
| `chirp healthcheck` | Probe `127.0.0.1:18115/healthz` with a 2-second timeout. This target stays fixed even if you change the listen address, and it does not test external voice connectivity |
| `chirp invite` | Reprint the site’s connection code and QR code. Requires access to the site database |
| `chirp admin bootstrap --request ID` | Approve a pending registration request. [Verify the full fingerprint on the applicant’s device](/en/hosting/verification#bootstrap) and enter it when prompted; once the first admin is active, handle further approvals in the client |
| `chirp init`, `chirp serve` | [Initialize a site manually](/en/hosting/manual#offline) and start the server. Invoking `chirp` with no arguments also runs `serve`. The automated setup script handles both steps for you |
| `chirp rotate-online-key --root FILE` | Stop the app and verify site history first. [Issues the next generation](/en/hosting/renewal#manual) while preserving the site identity; all existing sessions are invalidated |
| `chirp init-demo`, `chirp serve --demo` | Reserved for a [dedicated review site](/en/hosting/app-review); initialization requires explicit `--origin` and `--out` flags |

::: details Entering the site root backup password
`init`, `init-demo` and `rotate-online-key` accept passwords between 16 and 1,024 bytes (non-ASCII characters and emoji can take multiple bytes). Terminal input is not echoed: initialization asks for the password twice, while renewal prompts once. If you omit `--root` during `init` or renewal, Chirp defaults to `server-root.chirproot` in the current working directory.

When reading from a non-terminal stdin, the command consumes a single line, strips any trailing LF or CR and skips confirmation. Use this only when you fully control standard input, and never place passwords in CLI arguments, environment variables, scripts or logs.
:::

## Which ports need public access? {#ports}

<NetworkTopologyDiagram />

| Port | Who connects where |
| --- | --- |
| TCP 443 | Clients connect to the HTTPS reverse proxy for site discovery, the encrypted tunnel and attachment chunks. If you use a nonstandard port, include it in the site origin at initialization |
| UDP 7882 | Clients connect directly to **the host running LiveKit**. Behind NAT, forward the same external UDP port to that host; the default configuration disables TCP media fallback and TURN |
| TCP 80 | Must be publicly reachable for [HTTP-01](/en/hosting/http-01) issuance and renewal. With [DNS-01](/en/hosting/dns-01), bind it locally to `127.0.0.1:8080` instead. An existing Nginx setup follows whichever validation method its certificate already uses |
| TCP 18115 | Internal hop from Nginx to the Chirp app. The host publishes this on loopback by default, while bundled Nginx connects over `app:18115`; see [choosing an external upstream](/en/hosting/existing-nginx#upstream) |
| TCP 7880 | Private management and signaling link from the app to `livekit:7880`. Never proxy `/rtc` or `/admin` to the public internet |

## Why a change to .env had no effect {#config}

Compose only injects variables explicitly mapped in the service definition, the standard launcher does not read an extra `.image.env`, and restarting an existing container reuses its old environment. In addition, **the site origin is recorded in the database at initialization**, so editing a domain variable will not move an existing site.

If you are only changing settings while staying on the **same version**, follow the steps below. If you also plan to change versions, start with [upgrade planning](/en/hosting/maintenance#upgrade).

First, work in the original deployment directory and [verify the project name, images and mounts](/en/hosting/verification#mounts). Run `docker compose config --services`, note the active service list and save a copy of your current configuration. Compare image IDs before scheduling any downtime.

### Same tag, same image? {#same-images}

`config --images` prints tags only, not the underlying image IDs. Before recreating containers, run this read-only check in the original deployment directory (it works on stopped containers too) to verify `app`, `livekit` and, when enabled, `nginx`.

<<< @/.vitepress/snippets/check-images.sh

Confirm that every expected service prints a matching line followed by `OK`. If a container or local image is missing—or an ID does not match—stop and recover the original configuration and images first. For a planned version change, follow the [upgrade procedure](/en/hosting/maintenance#upgrade).

**Only here to verify image IDs?** Head back to the section that sent you here. If you are [switching to your own Nginx](/en/hosting/existing-nginx#start), expand “Switch an existing site from bundled HTTPS to your own Nginx” and continue from item 4. If you only need to repair the bundled proxy, continue to the next section; for app or media changes, jump to [recreating the stack](#recreate).

### Retry just the bundled HTTPS proxy {#proxy-only}

Run `docker compose ps -a` to confirm all three original containers exist, `app` and `livekit` are healthy, and no [setup or renewal interruption markers](/en/hosting/troubleshooting#startup) are present. If a new site never had an `nginx` container in the first place, [add the proxy](/en/hosting/troubleshooting#add-proxy). If an original container is missing or either upstream is unhealthy, [troubleshoot startup](/en/hosting/troubleshooting#startup) first. On a live site, coordinate a maintenance window with members and wait for active calls and transfers to finish.

- **Only DNS records, firewall rules or the DNS plugin credentials file changed** — If public access is already working, nothing else is required. To force a retry, run `cd /data/chirp && docker compose restart nginx`.
- **Only the proxy’s validation options in `.env` changed** — Keep the original site address and service list intact. After saving, [compare image IDs](#same-images) again; once you see `OK`, recreate `nginx` alone with the command below.
- **Media IP or app settings also changed** — Skip this command and [recreate the full stack](#recreate) instead.

```sh
cd /data/chirp &&
  docker compose up -d --no-deps --no-build --pull never \
    --force-recreate --wait --wait-timeout 600 nginx
```

Afterward, run `docker compose ps -a` to verify all three services are healthy, then [test public access](/en/hosting/verification#compare-discovery). If validation still fails, inspect the logs under [HTTP-01](/en/hosting/http-01#renew) or [DNS-01](/en/hosting/dns-01#ready)—never reinitialize the site.

### Recreate the stack using the original images {#recreate}

Use this procedure only when keeping the original project, Compose file and service list. **If you only changed proxy settings, stop at the section above.**

1. On an active site, [enable maintenance mode](/en/hosting/admin-console#maintenance) and ask members to save files, finish device pairing and leave rooms, since restarting the app terminates active sessions and transfers. On a brand-new site without an admin yet, restrict public access and skip the in-app maintenance toggle.
2. [Stop writes and take a backup](/en/hosting/maintenance#stop); for source deployments, [adjust the paths and file list](/en/hosting/manual#source-compose). Once you know the backup is restorable, edit and save `.env` without altering the original site origin.
3. Verify that `docker compose config --services` still matches the original list and [check image IDs](#same-images) again. Run the command below only after everything matches and ends with `OK`. If the check fails, restore the previous configuration, re-verify containers and mounts, and [bring the site back up as after a backup](/en/hosting/maintenance#readonly-db-check).

```sh
docker compose up -d --no-build --pull never \
  --force-recreate --wait --wait-timeout 600
```

Verify the running version and [public endpoint](/en/hosting/verification#compare-discovery). If a containerized reverse proxy forwards by service name, confirm it resolved the new container address. On an existing site, sign in with your original account, end maintenance manually and [test calls and attachments before reopening](/en/hosting/maintenance#reopen); on a new site, proceed to [activating the first administrator](/en/hosting/verification#bootstrap). If startup fails, [troubleshoot it](/en/hosting/troubleshooting#startup) rather than reinitializing.

### What the app reads {#app-env}

| Variable | Standalone default and meaning |
| --- | --- |
| `CHIRP_DATABASE_PATH` | `data/chirp.db`, a local file path relative to the working directory; rejects `file:` and `:memory:`. Both Compose files pin this to `/data/chirp.db` |
| `CHIRP_LISTEN_ADDR` | `127.0.0.1:18115`. Inside the container image this is `0.0.0.0:18115`, while host-side publishing is configured separately |
| `CHIRP_PUBLIC_ORIGIN` | Empty by default. Standard `init` prefers `--origin`. Root Compose can derive an HTTPS origin from `CHIRP_DOMAIN`; the source setup’s example value must be replaced |
| `CHIRP_LOG_LEVEL` | `info`. Temporarily switch to `debug` when diagnosing issues, or use `warn` / `error`. Unrecognized values prevent startup |
| `CHIRP_ROOM_WAIT_IDLE` | `5m`. Maximum time a waiting room request can go without progress while peers report status |
| `CHIRP_ROOM_WAIT_BUILD` | `3m`. Inactivity limit while queued or preparing to join; the first candidate is also bound by its reservation deadline |

Both room-wait variables use Go duration syntax with a `2s` minimum. **Only the source Compose file forwards these two variables into the container**—setting them in the quick setup’s `.env` has no effect. See [waiting states and deadlines](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/waiting.go) for details.

### What Compose reads {#compose-env}

| Applies to | Variables and purpose |
| --- | --- |
| Quick setup | `CHIRP_IMAGE` defaults to `latest`. The [quick setup](/en/hosting/#start) pins a specific version tag and verifies the digest separately after pulling; passing an `@sha256:…` reference will fail that tag check |
| Source | `CHIRP_IMAGE` sets the [locally built image](/en/hosting/manual#source-compose) tag (default `chirp-server:0.14.0`); the actual binary depends on the checked-out commit and build arguments |
| Both | `CHIRP_HTTP_PUBLISH_IP` defaults to `127.0.0.1` |
| Root | Set `CHIRP_RTC_NODE_IP` to the media server’s public IPv4 address; LiveKit is pinned to `v1.14.1` |
| Bundled HTTPS | `COMPOSE_PROFILES=https` enables SWAG; configure `CHIRP_DOMAIN` and `CHIRP_ACME_EMAIL`. `CHIRP_ACME_METHOD` defaults to `http`, and when set to `dns`, `CHIRP_DNS_PLUGIN` defaults to `cloudflare` |
| Bundled HTTP listener | `CHIRP_NGINX_HTTP_BIND` defaults to `0.0.0.0:80`. Change this binding explicitly to free port 80 even when using DNS validation |
| Source | `CHIRP_LIVEKIT_IMAGE` defaults to `livekit/livekit-server:v1.14.1`; set the public IPv4 in `rtc.node_ip` inside `livekit.yaml` |

## Files and permissions {#paths}

All paths below are relative to the `compose.yaml` you run. Standard deployments execute both the app and media processes as `65532:65532`, and persistent directories must not use symbolic links. When troubleshooting permission errors, verify ownership and mount points first instead of opening directory permissions to everyone.

| Path | What lives here |
| --- | --- |
| `data/` | Mounted at `/data` (directory `0700`, `chirp.db` `0600`). Always back up the database, its WAL files and the keys directory together from the same point in time |
| `data/keys/` | Mounted read-only for the app. Each generation contains `root.der`, `online.der`, `delegation.cose` and `manifest.cose`; under normal operation, only the active generation retains `online.key` |
| `data/keys/livekit.keys` | Shared secret between the app and LiveKit, mounted read-only at `/etc/livekit.keys` inside LiveKit |
| `data/attachments/` | Temporary encrypted attachment chunks in root Compose (the source setup uses an `attachments` volume; both mount at `/data/attachments`). **Automatic cleanup runs here—do not store other files in it** |
| `log/` | Mounted at `/app/log`. The official image rotates `chirp-YYYY-MM-DD.log` on Hong Kong dates, keeping today plus the prior six days |
| `secrets/swag/` | Bundled HTTPS certificates and DNS plugin credentials; protect and back up separately |
| `root-backup/` | Temporary root-owned handoff folder for the site root backup and password. [Verify both and store them separately](/en/hosting/#backup), then delete the server-side copies |

The commented-out `tmpfs` option in the source Compose file is sized at 2 GiB. If you enable it, memory can fill up before reaching Chirp’s 4 GiB site-wide cap on active attachment ciphertext.

## Run the binary directly {#binary}

Choose this route only if you already manage services, a reverse proxy and LiveKit independently, and the app can reach `livekit:7880` over a private network. Run the three steps below under one dedicated service account: place `chirp` on `PATH`, create an empty private `/srv/chirp` owned by that account and mount a separate writable offline drive at `/mnt/chirp-offline`.

**1. Initialize a new site once.** Enter the final HTTPS origin and the root backup password twice. Once complete, verify the root backup, store its password separately and unmount the offline drive.

<<< @/.vitepress/snippets/binary-init.sh

If initialization is interrupted, leave `/srv/chirp/data` and `/mnt/chirp-offline/site` untouched and confirm no processes are still writing. If a database file exists, run the [read-only database check](/en/hosting/maintenance#readonly-db-check) with `cd /srv/chirp` in place of `cd /data/chirp`. If a site record already exists, do not run `init` again. Likewise, a failed check does not prove the site is empty—preserve both originals until you know exactly what finished and what is missing.

**2. Start LiveKit before the app.** Because the [media template](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/livekit.yaml.example) assumes a container environment, adjust three items before running LiveKit directly:

- Set `rtc.node_ip` to the media host’s real public IPv4 address so clients can reach UDP 7882 directly.
- Because the template listens on all IPv4 interfaces, **restrict TCP 7880 to the Chirp app** before starting LiveKit and never expose it publicly. Configure the app host so the hostname `livekit` [resolves to a private address](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) (loopback works when both services share a host).
- Point `key_file` to a path LiveKit can read while leaving the original `data/keys/livekit.keys` at `0600`. If the two processes run under different accounts, give LiveKit its own read-only copy readable solely by its account. LiveKit needs only that file, whereas Chirp needs read-only access to the full `data/keys` directory plus write access to its database and log directories.

Once LiveKit is up, launch Chirp in the first terminal:

```sh
cd /srv/chirp && CHIRP_DATABASE_PATH=/srv/chirp/data/chirp.db chirp serve
```

**3. Open a second terminal to verify health and print the invite.** Run this under the same service account—fetching an invite still opens the database and requires write access to the database and its WAL.

```sh
chirp healthcheck && CHIRP_DATABASE_PATH=/srv/chirp/data/chirp.db chirp invite
```

Next, [configure the proxy](/en/hosting/existing-nginx#proxy) and [verify external access](/en/hosting/verification#compare-discovery). On the first client device, [save and verify the recovery file and password](/en/guide/first-call#backup) before submitting the registration request. With the receipt in hand, run the command below on the server: paste the 64-character request ID, verify the applicant and enter the full 96-character fingerprint from the applying device. Once approved, return to that device to [activate the account and sign in](/en/hosting/verification#activate).

<<< @/.vitepress/snippets/binary-bootstrap.sh

[Command implementation](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) · [Root Compose](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) · [Source Compose](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.yaml)
