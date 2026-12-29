---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Deploy Chirp V6 with the bundled SWAG (Nginx + Certbot) https profile using Let's Encrypt HTTP-01 verification.
---

# Bundled Nginx · HTTP-01

If your Linux x86_64 host does not already run Nginx, your domain points directly to the host, and **`80/TCP`** + **`443/TCP`** are publicly reachable, enable the `https` profile in the root [`compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) (`linuxserver/swag:5.10.0-ls503`) for automated Let's Encrypt issuance, renewal, and V6 proxying.

## Prerequisites

1. Your domain's `A` record points directly to the host without a proxy that intercepts ACME HTTP-01 or disrupts WebSockets.
2. `80/TCP`, `443/TCP`, and `7882/UDP` are free on the host and open in cloud security groups and firewalls.
3. Docker Engine, Docker Compose v2, `python3`, and `flock` are installed.

## Step 1: Create `.env`

In the directory containing root `compose.yaml` and `deploy/`, create `.env`:

<<< @/.vitepress/snippets/http-01.env

| Variable | Description |
| --- | --- |
| `COMPOSE_PROFILES=https` | Activates the bundled `nginx` (SWAG) service |
| `CHIRP_DOMAIN` | Real site hostname without `https://` (`app` builds `CHIRP_PUBLIC_ORIGIN=https://${CHIRP_DOMAIN}` and rejects example placeholder domains) |
| `CHIRP_ACME_EMAIL` | Let's Encrypt notification email |
| `CHIRP_RTC_NODE_IP` | Public IPv4 address for LiveKit `7882/UDP` |
| `CHIRP_ACME_METHOD=http` | Selects ACME HTTP-01 validation |

::: tip Minimal Route Exposure
To minimize public surface, the bundled SWAG `nginx_site` config exposes **only** `/livez`, `/healthz`, `/.well-known/chirp/v6`, `/v6/tunnel`, and `/v6/transfers/{64-hex}/chunks/{index}`. Requests to `/` return `404` by design and do not affect clients.
:::

## Step 2: Launch & Auto-Initialize

Run from the directory containing `compose.yaml`:

```sh
sh deploy/start.sh
```

The script validates non-symlink paths and empty-site safety, pulls `chirp-server`, `livekit-server:v1.14.1`, and `linuxserver/swag:5.10.0-ls503`, initializes an empty site inside a `--network none` container (writing the encrypted root backup and generated password into `root-backup/`), prepares `log/` (`65532:65532`, `0700`), and waits for `app`, `livekit`, and `nginx` to become `healthy` (up to 5 minutes for initial ACME issuance).

### Built-In Renewal Pre-Hook (`20-wait-for-nginx`)

Root `compose.yaml` mounts `nginx_http_pre_hook` to `/defaults/etc/letsencrypt/renewal-hooks/pre/20-wait-for-nginx`. During HTTP-01 renewal, it waits up to 30 seconds (`s6-svc -wd -T 30000 -d`) for Nginx to release port `80/TCP` cleanly before Certbot binds it.

## Step 3: Retrieve & Delete `root-backup/`

As soon as startup completes (or even if ACME timed out), verify and download the generated root backup handoff:

```sh
ls -la root-backup/
sha256sum root-backup/server-root.chirproot root-backup/root-password.txt
```

1. Copy both files over a secure channel and verify SHA-256 digests match.
2. Store `server-root.chirproot` and `root-password.txt` **separately offline** (required when rotating the 1-year online certificate).
3. Delete both files and the directory from the server:

```sh
rm -f root-backup/server-root.chirproot root-backup/root-password.txt
rmdir root-backup
```

## Step 4: Inspecting ACME Logs (If Needed)

While `app` and `livekit` use `logging: { driver: none }` (writing JSONL under `./log/`), the bundled `nginx` container uses `json-file` (`10m × 3`) so you can inspect certificate issuance directly:

```sh
docker compose logs --tail 100 nginx
```

Once `docker compose ps` shows all three services `healthy`, continue to [Verification & First Admin](/en/hosting/verification).

---

**Source references**: [`compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) · [`deploy/start.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/start.sh) · [`deploy/site.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh)
