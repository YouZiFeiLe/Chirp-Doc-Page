---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Complete Chirp V6 server CLI reference, direct binary operation, Go vs Compose environment variables, and host directory/permission layout.
---

# CLI, Config & Data Layout

The Chirp V6 container image builds `FROM scratch` ([`deploy/Dockerfile`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile)) with **no shell**, entrypoint `/usr/local/bin/chirp`, UID/GID `65532:65532`, and `TZ=Asia/Hong_Kong`.

- With `docker run ... <image> <subcommand>`, pass the subcommand directly (`version`, `init`, etc.).
- With `docker compose exec app chirp <subcommand>`, include the executable name `chirp`.

## `chirp` CLI Reference

| Command | Purpose | Preconditions & Notes |
| --- | --- | --- |
| `chirp help` / `-h` / `--help` | Show top-level usage | Does not open the database |
| `chirp version` | Print JSON with service name, build version, protocol (`6`), profile (`chirp-room-security-v1`), SQLite version, and schema (`102`) | Reports compiled target versions, not live DB contents |
| `chirp healthcheck` | `GET http://127.0.0.1:18115/healthz` (2s timeout), exits `0` silently on success | Run inside the server's network namespace; custom listen addresses do not change its target |
| `chirp init --origin URL --root FILE` | Create site identity, SQLite `schema 102`, generation 1 online keys, `livekit.keys`, and sealed `.chirproot` | **New sites only**; defaults `--root` to `./server-root.chirproot` in CWD |
| `chirp init-demo --origin URL --out DIR` | Initialize an **isolated demo / App Review site** with `Robin`/`Wren`/`Finch` kits & root-signed `demo-recovery` policy | **Isolated blank demo hosts only**; see [Independent Demo & App Review Site](/en/hosting/app-review) |
| `chirp serve [--demo]` | Load site & active online key, acquire exclusive data-dir lock, and run gateway | Default when invoked with no args; use `--demo` ONLY on `init-demo` sites, never production |
| `chirp invite` | Print `chirp://connect?...` URI and terminal QR code | Safe to run while `app` is serving |
| `chirp admin bootstrap --request ID` | Interactively verify 96-hex device certificate SHA-384 and approve the first administrator | **Succeeds only once** per site; pending registration requests only |
| `chirp rotate-online-key --root FILE` | Unlock offline `.chirproot`, issue generation `G+1`, and clear active logins | Stop `app` and verify history first; defaults `--root` to `./server-root.chirproot` |

::: tip Offline Root Password Input
Both `init` and `rotate-online-key` enforce **16–1024 UTF-8 bytes**:
- On an interactive TTY (`docker run -it`), input is hidden; `init` asks twice, `rotate-online-key` asks once.
- For automation (`docker run -i`), one line is read from stdin up to newline/EOF, stripping trailing LF/CR without confirmation. **Never place passwords in CLI args, env vars, repos, or logs.**
:::

## Environment Variables

**The Go binary reads only its process environment.** Compose expands `.env` (and optional `.image.env`) and passes selected keys into containers. Note that Compose hardcodes `CHIRP_DATABASE_PATH` (and `CHIRP_LISTEN_ADDR` in `deploy/compose.yaml`), so setting those keys in `.env` alone does not override them.

### Server Process Variables

| Variable | Direct Binary Default | Compose Behavior & Constraints |
| --- | --- | --- |
| `CHIRP_DATABASE_PATH` | `data/chirp.db` (relative to CWD) | `/data/chirp.db`. Local file paths only — **rejects `file:` URIs and `:memory:`** |
| `CHIRP_LISTEN_ADDR` | `127.0.0.1:18115` | `0.0.0.0:18115` inside container |
| `CHIRP_PUBLIC_ORIGIN` | Empty (`init` requires `--origin`) | Root Compose defaults to `https://${CHIRP_DOMAIN:-}`; explicit `--origin` wins. After init, serve/rotation use DB value |
| `CHIRP_LOG_LEVEL` | `info` | `debug`, `info`, `warn`, `error`; invalid values abort startup |
| `CHIRP_ROOM_WAIT_IDLE` | `5m` | Waiting-room idle timeout awaiting peer eligibility reports (`eligible`) (Go duration, min `2s`) |
| `CHIRP_ROOM_WAIT_BUILD` | `3m` | Waiting-room timeout awaiting group build after admission criteria met (Go duration, min `2s`) |

Restarting existing containers (`docker compose restart`) does **not** pick up modified `.env` values — recreate containers via [Upgrades](/en/hosting/maintenance).

### Compose-Only Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `CHIRP_IMAGE` | Root: `docker.io/youzifeile/chirp-server:latest`<br/>Source: `chirp-server:0.14.0` | `app` image tag or digest |
| `CHIRP_LIVEKIT_IMAGE` | `livekit/livekit-server:v1.14.1` | LiveKit image in `deploy/compose.yaml` (supports WebRTC DTLS 1.3 + `X25519MLKEM768`) |
| `CHIRP_HTTP_PUBLISH_IP` | `127.0.0.1` | Host interface binding `18115/TCP`; keep `127.0.0.1` for same-host Nginx |
| `CHIRP_RTC_NODE_IP` | Empty | Public IPv4 for inline `LIVEKIT_CONFIG` in root `compose.yaml` |
| `COMPOSE_PROFILES` | Empty | Set `https` in root `compose.yaml` to enable bundled SWAG |
| `CHIRP_DOMAIN` | Empty | Bundled SWAG hostname & default `CHIRP_PUBLIC_ORIGIN` |
| `CHIRP_ACME_EMAIL` | Empty | Let's Encrypt email for bundled SWAG |
| `CHIRP_ACME_METHOD` | `http` | `http` (HTTP-01) or `dns` (DNS-01) |
| `CHIRP_DNS_PLUGIN` | `cloudflare` | SWAG DNS plugin when `CHIRP_ACME_METHOD=dns` |
| `CHIRP_NGINX_HTTP_BIND` | `0.0.0.0:80` | Host bind for SWAG port 80 (set `127.0.0.1:8080` under DNS-01) |

## Host Directory & Permission Layout

Persistent paths **must never be symlinks**. Default container identity is `65532:65532`:

| Host Path | Container Path | Permissions & Retention |
| --- | --- | --- |
| `data/` | `app:/data` | Dir `0700`, `chirp.db` `0600`, alongside `-wal` / `-shm` (always back up consistently) |
| `data/keys/` | `app:/data/keys:ro` | Per-generation dirs (`1/`, `2/`, …) hold `root.der`, `online.der`, `delegation.cose`, `manifest.cose`; **only the active generation holds `online.key` (`0600`)** |
| `data/keys/livekit.keys` | `livekit:/etc/livekit.keys:ro` | Generated at `init` (`0600`), read-only by both `app` and `livekit` |
| `livekit.yaml` | `livekit:/etc/livekit.yaml:ro` | Used by `deploy/compose.yaml` (`0400`, `65532:65532`) |
| `attachments` volume / `/data/attachments` | `app:/data/attachments` | Ephemeral ciphertext chunks swept by the app — **never mix DBs, backups, or other files here** |
| `log/` | `app:/app/log` | Dir `0700`; daily JSONL `chirp-YYYY-MM-DD.log` (`Asia/Hong_Kong`, retains today + previous 6 days) |
| `secrets/swag/` | `nginx:/config` | Bundled SWAG state & `dns-conf/` (root `compose.yaml` with `COMPOSE_PROFILES=https`) |
| `root-backup/` | Never mounted into live containers | First-run handoff (`0:0`, dir `0700`, files `0600`) — **retrieve, verify, separate offline, and delete** |

::: tip Optional `tmpfs` for Attachments
In `deploy/compose.yaml`, you can replace the `attachments` volume with the commented `tmpfs` mount (`uid=65532,gid=65532,mode=0700`). Note that the `size=2g` example is smaller than the default `4 GiB` site-wide active attachment quota and may fill first under heavy concurrency; neither deletion nor `tmpfs` guarantees zero residual copies in swap or transit.
:::

## Direct Binary Execution (Without Docker)

Assuming `chirp` is on `PATH`, run under one dedicated service account with a reachable LiveKit instance at `livekit:7880` sharing `livekit.keys`:

```sh
# 1. Initialize new site (prompts for root password twice)
export CHIRP_DATABASE_PATH=/data/chirp/data/chirp.db
chirp init --origin https://voice.example.org --root /mnt/chirp-offline/site/server-root.chirproot

# 2. Run server (listens on 127.0.0.1:18115, writes logs to ./log/)
cd /data/chirp
export CHIRP_DATABASE_PATH=/data/chirp/data/chirp.db
chirp serve

# 3. In another terminal under the same service account:
export CHIRP_DATABASE_PATH=/data/chirp/data/chirp.db
chirp invite
chirp admin bootstrap --request '64_HEX_REQUEST_ID'
```

Every subcommand except `help`, `version`, and `healthcheck` runs the same SQLite open & schema validation pipeline, so even `chirp invite` needs read/write permissions on `chirp.db` and its WAL.

---

**Source references**: [`cmd/chirp/main.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) · [`internal/config/config.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/config/config.go) · [`internal/config/database.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/config/database.go) · [`internal/config/room.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/config/room.go) · [`internal/store/attachments.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/attachments.go) · [`internal/room/service.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/room/service.go)
