---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Self-host Chirp V6 on a single Linux x86_64 server — two-path network topology, three HTTPS integration options, automated vs offline-media initialization.
---

# Self-Hosting Chirp V6

Chirp V6 runs on a single **Linux x86_64** host combining the Go core server `app` (outer gateway, inner ML-KEM-1024 / ML-DSA-87 TLS 1.3 tunnel, and single SQLite database `chirp.db`), the LiveKit media SFU (`v1.14.1`, supporting WebRTC **DTLS 1.3 + `X25519MLKEM768`** hybrid post-quantum key agreement), and an HTTPS reverse proxy (either bundled SWAG/Nginx or your existing Nginx).

Going from a clean host to your first encrypted call takes three steps: **initialize and start the site → register and verify a backup on a client → approve the first administrator on the host**. Once active, member approvals, rooms, bans, and maintenance windows move entirely inside the native client's **Space Management** panel — no public web admin console is exposed.

::: danger No In-Place Upgrade from V5 or Schema 100/101
Latest Chirp V6 uses single-database SQLite **`schema 102`** and mandatory application profile pinning **`chirp-room-security-v1`** (incompatible with V5 Passkeys, separate `authorization.db`, and earlier schema `100`/`101` databases).

- **Never overwrite an old database, hand-edit `PRAGMA user_version`, or reuse old authorization keys.**
- To preserve an older site, isolate and back it up first, then deploy in a fresh directory, Compose project, volume set, and origin that does not collide with existing client trust records.
- Members must upgrade to matching clients, register with the new connection code, save their new `.chirpkey` and 20-char recovery password, and verify peers in-room as desired.
:::

## Two-Path Network & Component Topology

V6 sharply narrows the public attack surface: **every identity, approval, friend sync, room, chat, file control, Space Management, and WebRTC signaling call runs inside the inner post-quantum TLS 1.3 tunnel**. Neither `/rtc` nor `/admin` is exposed publicly.

<NetworkTopologyDiagram />

Confirm two addresses and four ports before deployment:

| Port | Direction | Requirements |
| --- | --- | --- |
| `443/TCP` | Client → Nginx | Point your site domain here with a system-trusted public HTTPS certificate. Non-standard ports must match the origin, listener, and firewall |
| `7882/UDP` | Client ↔ LiveKit | Direct encrypted voice frames over DTLS-SRTP (prefers **DTLS 1.3 + `X25519MLKEM768`** with `X25519` fallback, independently layered under OpenMLS E2EE). Cloud security groups, host firewall, and NAT must allow bidirectional UDP with matching internal/external port `7882`. TCP media fallback, built-in TURN, and external STUN auto-detection are disabled by default — a working login does not prove UDP media works |
| `18115/TCP` | Nginx → `app` | Plaintext HTTP/WebSocket upstream accessible **only** to your reverse proxy (`app:18115` inside Docker or `127.0.0.1:18115` on the same host) |
| `7880/TCP` | `app` → LiveKit | Private Compose network only. Go connects directly to `livekit:7880` (`protocol 16` signaling proxy with short-lived internal JWTs); never publish `/rtc` publicly |

::: tip Site Origin Format Rules
`CHIRP_PUBLIC_ORIGIN` must begin with lowercase `https://`, use an ASCII hostname or IP (bracketed for IPv6), optional port `1–65535`, and **no** path, trailing slash, query string, or userinfo. The verbatim origin string is cryptographically bound into site root issuance (even writing `:443` explicitly changes the binding) and cannot be changed after initialization.

`CHIRP_RTC_NODE_IP` / `rtc.node_ip` must be a reachable **public IPv4** address for the LiveKit host.
:::

## Choose an HTTPS Entry Route

Click any option below to preview its `.env` snippet and jump to the full guide:

<DeploymentPicker />

## Quick Prebuilt Deployment vs Source / Offline-Media Initialization

The [GitHub repository](https://github.com/YouZiFeiLe/Chirp) ships two Compose layouts:

| Aspect | Prebuilt Image + `sh deploy/start.sh` (Recommended) | Source Build + Offline-Media Manual Init |
| --- | --- | --- |
| Compose file | Root [`compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) | [`deploy/compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.yaml) |
| Server image | `docker.io/youzifeile/chirp-server:latest` | Locally built `chirp-server:0.14.0` ([`deploy/Dockerfile`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile)) |
| LiveKit config | Inline via `CHIRP_RTC_NODE_IP` (no separate `livekit.yaml`) | Copied from `deploy/livekit.yaml.example`, mounted `0400` read-only |
| First initialization | Automatically runs `chirp init` in a `--network none` container for empty sites; writes root backup & 64-hex password to `root-backup/` | Mount offline removable media (e.g. `/mnt/chirp-offline`) and run interactive `chirp init` with your own 16–1024 byte password |
| Bundled SWAG HTTPS | Optional via `COMPOSE_PROFILES=https` | Designed for existing Nginx; includes dedicated `attachments` volume or optional `tmpfs` |
| `/` landing route | Bundled SWAG config serves only required V6 routes (`/` returns 404) | With [`deploy/nginx-upstreams.example.conf`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/nginx-upstreams.example.conf), optionally serves the bilingual static home page |

### Host Prerequisites

- **OS & Architecture**: Linux `x86_64` (`amd64`) with accurate NTP time sync.
- **Tooling**: Docker Engine, Docker Compose v2 (supporting `--wait` and multiple `--env-file` flags), `python3` (used by `deploy/start.sh` and read-only DB audits), `curl`, `flock`.
- **Hardening**: Persistent paths (`data`, `data/keys`, `log`, `root-backup`, `.initializing`) **must not be symlinks**. Both `app` and `livekit` run as unprivileged UID/GID `65532:65532` with `read_only: true` and `cap_drop: [ALL]`.

### Critical Step: Retrieve & Destroy `root-backup/` After Auto-Init

When `sh deploy/start.sh` initializes an empty site via [`deploy/site.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh), it generates 32 bytes of randomness (64-hex password) inside private staging `.initializing/`, runs `chirp init` in a `--network none` container, and moves the handoff files to `root-backup/` (owner `0:0`, dir `0700`, files `0600`):

- `root-backup/server-root.chirproot`: Argon2id + AES-256-GCM sealed site root backup (Format v2, 48-byte ciphertext payload).
- `root-backup/root-password.txt`: The 64-hex password unlocking it.

::: warning Complete the Root Backup Handoff Immediately
Anyone holding both `server-root.chirproot` and `root-password.txt` can issue new online certificates for your site. Immediately after first startup:
1. Download both files over a trusted channel, verify matching SHA-256 checksums, and **store the backup file and password separately offline**.
2. Delete both files and the empty `root-backup/` directory from the server.
3. Even if the first run times out during certificate issuance or health checks, always inspect `root-backup/` and `.initializing/` first — never wipe the directory blindly.
:::

## Source Build & Offline-Media Initialization (Advanced)

If you never want a plaintext root password to touch the server disk and prefer building from source:

```sh
# 1. Build linux/amd64 image and verify protocol/schema
docker build --platform linux/amd64 -f deploy/Dockerfile --target app -t chirp-server:0.14.0 .
docker pull --platform linux/amd64 livekit/livekit-server:v1.14.1
docker run --rm --network none chirp-server:0.14.0 version
# Expect "protocol":6, "profile":"chirp-room-security-v1", and "schema":102

# 2. Prepare deployment directory outside the source tree
(
  set -eu
  umask 077
  install -d -m 0710 -o root -g 65532 /data/chirp
  install -m 0600 deploy/compose.yaml /data/chirp/compose.yaml
  install -m 0600 deploy/.env.example /data/chirp/.env
  install -m 0600 deploy/livekit.yaml.example /data/chirp/livekit.yaml
)
```

Edit `/data/chirp/.env` (set `CHIRP_PUBLIC_ORIGIN` and `CHIRP_HTTP_PUBLISH_IP`) and `/data/chirp/livekit.yaml` (replace `REPLACE_WITH_YOUR_PUBLIC_IP` with your LiveKit public IPv4), mount Unix-permission-capable removable media at `/mnt/chirp-offline`, then initialize:

```sh
(
  set -eu
  cd /data/chirp
  umask 077
  media=/mnt/chirp-offline
  image=chirp-server:0.14.0
  origin=$(sed -n 's/^CHIRP_PUBLIC_ORIGIN=//p' .env)
  mountpoint -q "$media"
  install -d -m 0700 -o 65532 -g 65532 data log "$media/site"
  chown 65532:65532 livekit.yaml && chmod 0400 livekit.yaml
  docker run --rm -it --pull never --user 65532:65532 \
    --read-only --network none --log-driver none \
    --cap-drop ALL --security-opt no-new-privileges \
    -e CHIRP_DATABASE_PATH=/data/chirp.db \
    --mount "type=bind,src=$PWD/data,dst=/data" \
    --mount "type=bind,src=$media/site,dst=/offline" \
    "$image" init --origin "$origin" --root /offline/server-root.chirproot
)
# Regardless of success or error, unmount removable media once the process exits
umount /mnt/chirp-offline
```

Enter and confirm a **16–1024 byte** root password when prompted (input is hidden). On `Initialized /data/chirp.db.`, verify generation 1 materials and bring up the stack:

```sh
cd /data/chirp
stat -c '%u:%g %a %n' data log data/chirp.db data/keys data/keys/livekit.keys data/keys/1 data/keys/1/*
sha384sum data/keys/1/delegation.cose
docker compose up -d --no-build --wait --wait-timeout 90
docker compose exec app chirp healthcheck
```

## Next Steps

Follow the guide matching your HTTPS setup:
- [Existing Nginx & Certificates](/en/hosting/existing-nginx)
- [Bundled Nginx · HTTP-01](/en/hosting/http-01)
- [Bundled Nginx · DNS-01](/en/hosting/dns-01)
- For an isolated sandbox or App Review site, see [Independent Demo & App Review Site](/en/hosting/app-review)

Then complete [Verification & First Admin](/en/hosting/verification).

---

**Source references**: [`compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) · [`deploy/compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.yaml) · [`deploy/start.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/start.sh) · [`deploy/site.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh) · [`deploy/Dockerfile`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile)
