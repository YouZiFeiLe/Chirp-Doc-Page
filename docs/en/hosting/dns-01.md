---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-13T19:13:46+08:00'
description: Deploy Chirp V6 with bundled SWAG using DNS-01 automated Let's Encrypt certificates without exposing port 80/TCP publicly.
---

# Bundled Nginx · DNS-01

When your cloud provider blocks `80/TCP` or you want to avoid exposing port 80 publicly, configure the bundled SWAG `https` profile for **DNS-01** validation. Certbot publishes temporary TXT records via your DNS provider API, leaving only **`443/TCP`** and **`7882/UDP`** open to the internet.

## Step 1: Create `.env`

In the directory containing root [`compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) and `deploy/`, create `.env`:

<<< @/.vitepress/snippets/dns-01.env

| Variable | Description |
| --- | --- |
| `COMPOSE_PROFILES=https` | Activates the bundled `nginx` (SWAG) service |
| `CHIRP_DOMAIN` | Real site hostname without `https://` |
| `CHIRP_ACME_EMAIL` | Let's Encrypt notification email |
| `CHIRP_RTC_NODE_IP` | Public IPv4 address for LiveKit `7882/UDP` |
| `CHIRP_ACME_METHOD=dns` | Switches SWAG to DNS-01 verification |
| `CHIRP_DNS_PLUGIN` | SWAG DNS plugin name (default `cloudflare`; supports `route53`, `alidns`, `dnspod`, etc.) |
| `CHIRP_NGINX_HTTP_BIND` | Binds container port 80 to loopback (e.g. `127.0.0.1:8080`) so host `80/TCP` is neither required nor exposed |

## Step 2: Provision Scoped DNS API Credentials

SWAG mounts `./secrets/swag` at `/config` under `PUID=65532` / `PGID=65532`. Create the plugin INI file before launch (Cloudflare example):

```sh
install -d -m 0700 -o 65532 -g 65532 secrets/swag/dns-conf
cat > secrets/swag/dns-conf/cloudflare.ini <<'EOF'
dns_cloudflare_api_token = REPLACE_WITH_SCOPED_ZONE_DNS_EDIT_TOKEN
EOF
chown 65532:65532 secrets/swag/dns-conf/cloudflare.ini
chmod 0600 secrets/swag/dns-conf/cloudflare.ini
```

::: tip Least Privilege & Other Providers
- Always issue an API token scoped strictly to `Zone:DNS:Edit` for the target zone rather than a global account key.
- For other DNS plugins, you may start once so SWAG generates template files under `./secrets/swag/dns-conf/`, fill in `<plugin>.ini`, and run `docker compose restart nginx`.
:::

## Step 3: Launch & Auto-Initialize

```sh
sh deploy/start.sh
```

Wait for `app`, `livekit`, and `nginx` to turn `healthy` (DNS propagation typically takes 30–120 seconds; SWAG healthcheck allows a 5-minute `start_period`). Monitor progress if needed:

```sh
docker compose logs -f nginx
```

## Step 4: Retrieve & Delete `root-backup/`

Immediately verify, copy offline, separate the password from the backup file, and remove `root-backup/` from the host:

```sh
ls -la root-backup/
sha256sum root-backup/server-root.chirproot root-backup/root-password.txt
# After verifying offline copies and separating password from backup:
rm -f root-backup/server-root.chirproot root-backup/root-password.txt
rmdir root-backup
```

Verify `443/TCP` and `7882/UDP` are reachable externally, then continue to [Verification & First Admin](/en/hosting/verification).

---

**Source references**: [`compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) · [`deploy/start.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/start.sh) · [`deploy/site.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh)
