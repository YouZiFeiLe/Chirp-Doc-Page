---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: Integrate Chirp V6 with an existing host or containerized Nginx installation and trusted TLS certificates, including exact V6 allowlisted routes.
---

# Existing Nginx & Certificates

If your host already terminates HTTPS with Nginx and a system-trusted certificate, keep the bundled SWAG profile disabled, bind `app` to a proxy-only interface on `18115/TCP`, and forward only the V6 outer routes.

## Step 1: Configure `.env` and Start Services

In the deployment directory containing root [`compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml), `deploy/start.sh`, and `deploy/site.sh`, create `.env`:

<<< @/.vitepress/snippets/existing-nginx.env

Replace the three placeholders:
- `CHIRP_PUBLIC_ORIGIN`: Your real lowercase `https://` origin without path or trailing slash (`deploy/start.sh` rejects example domains such as `https://voice.example.org` or `https://chirp.example.org`).
- `CHIRP_RTC_NODE_IP`: Public IPv4 address reachable for LiveKit `7882/UDP`.
- `CHIRP_HTTP_PUBLISH_IP`: Keep `127.0.0.1` for same-host native Nginx so plaintext `18115/TCP` is never exposed publicly.

Launch and auto-initialize:

```sh
sh deploy/start.sh
```

::: warning Retrieve and Remove `root-backup/` Immediately
On first initialization, `root-backup/server-root.chirproot` and `root-backup/root-password.txt` are created. Download both, verify SHA-256 checksums, store them **separately offline**, and delete `root-backup/` from the server.
:::

## Step 2: Choose the Upstream Topology

| Reverse Proxy Location | `CHIRP_HTTP_PUBLISH_IP` | Nginx `proxy_pass` | Notes |
| --- | --- | --- | --- |
| **Native Nginx on same host** (Recommended) | `127.0.0.1` | `http://127.0.0.1:18115` | Simplest and safest; verify firewall rules do not forward 18115 publicly |
| **Containerized Nginx on same host** | `127.0.0.1` (or unexposed) | `http://app:18115` | Inside a container `127.0.0.1` is loopback to itself; attach Nginx to the controlled Compose network and keep untrusted containers off it |
| **Remote Nginx on another host** | Private/VPN interface IP only | `http://<private-ip>:18115` | Single-use attachment Bearer tickets traverse this link after TLS termination — use a protected private/encrypted link |

## Step 3: Add the V6 Allowlisted Nginx Configuration

V6 exposes only **7 explicit route classes**. Every other path — including legacy `/rtc` and `/admin` — must return `404`.

Place the snippet below (from [`deploy/nginx-upstreams.example.conf`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/nginx-upstreams.example.conf)) inside your `http` block, replacing `server_name`, certificates, and upstream targets as needed:

```nginx
map $http_upgrade $chirp_connection_upgrade {
    default upgrade;
    '' close;
}

server {
    listen 443 ssl;
    server_name voice.example.org;
    ssl_certificate /path/to/chirp/fullchain.pem;
    ssl_certificate_key /path/to/chirp/privkey.pem;

    access_log off;
    proxy_http_version 1.1;
    proxy_buffering off;
    proxy_request_buffering off;

    # Optional bilingual landing page; omit both lines if you prefer / to return 404
    location = / { proxy_pass http://127.0.0.1:18115; }
    location /assets/ { proxy_pass http://127.0.0.1:18115; }

    # Health & liveness checks (GET only; HEAD returns 404)
    location = /livez { proxy_pass http://127.0.0.1:18115; }
    location = /healthz { proxy_pass http://127.0.0.1:18115; }

    # Post-quantum site discovery manifest (non-empty application/cbor)
    location = /.well-known/chirp/v6 { proxy_pass http://127.0.0.1:18115; }

    # Outer WebSocket carrier for inner ML-KEM-1024 / ML-DSA-87 TLS 1.3 + HTTP/2
    location = /v6/tunnel {
        proxy_pass http://127.0.0.1:18115;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $chirp_connection_upgrade;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }

    # Encrypted room attachment chunks (64-hex transfer ID, non-negative chunk index, max 1 MiB)
    location ~ "^/v6/transfers/[0-9a-f]{64}/chunks/(0|[1-9][0-9]*)$" {
        limit_except GET PUT { deny all; }
        client_max_body_size 1m;
        proxy_pass http://127.0.0.1:18115;
    }

    # Deny everything else including /rtc and /admin
    location / { return 404; }
}
```

### Proxy Checklist

| Outer Route | Required Forwarding Behavior |
| --- | --- |
| `GET /`, `HEAD /`, `/assets/*` | Preserve `Accept-Language` and `Vary` (serves the bilingual Coast architecture & Developer’s Note page; allowlisted assets: `coast.css`, `chirp.png`, `app-icon.png`, `horizon*.webp`, `cape*.webp`) |
| `GET /livez`, `GET /healthz` | `GET` only (`curl -I` / `HEAD` returns `404`) |
| `GET /.well-known/chirp/v6` | **Never cache or redirect.** Native clients refuse redirects on discovery and require `200 application/cbor` |
| `GET /v6/tunnel` | HTTP/1.1 WebSocket `Upgrade` + `Connection`, long idle timeouts (`3600s`), buffering disabled in both directions |
| `GET` / `PUT /v6/transfers/{id}/chunks/{i}` | Preserve verbatim path, `Authorization: Bearer`, `Range`, and exact `Content-Length`; max chunk is `1 MiB` (`client_max_body_size 1m`) across every hop |
| Log hygiene | Keep `access_log off` and verify upstream proxies or collectors do not log transfer URLs, Bearer tokens, or request bodies |

Test and reload Nginx:

```sh
sudo nginx -t && sudo nginx -s reload
```

## Step 4: Firewall & Verification

Verify firewall rules:
- Open `443/TCP` to Nginx and bidirectional `7882/UDP` to LiveKit (matching external and host port `7882`).
- Block public access to `18115/TCP` and `7880/TCP`.

Proceed to [Verification & First Admin](/en/hosting/verification).

---

**Source references**: [`deploy/nginx-upstreams.example.conf`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/nginx-upstreams.example.conf) · [`internal/httpserver/tunnel.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go) · [`internal/httpserver/home.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/home.go) · [`internal/httpapi/attachments.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/attachments.go)
