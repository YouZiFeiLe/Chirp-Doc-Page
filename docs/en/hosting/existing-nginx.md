---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Put Chirp behind an existing Nginx and HTTPS certificate: pick the right upstream, proxy WebSockets and attachment chunks, and verify public access."
---

<script setup>
import DeploymentPicker from '../../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# Connect an existing Nginx server

Already terminating HTTPS on your own Nginx? Keep using it for TCP 443 and certificate renewal—and if that certificate renews over HTTP-01, keep public TCP 80 routed to the proxy with its challenge path intact. In this layout, Chirp runs only `app` and `livekit`; voice traffic goes straight to UDP 7882 without passing through Nginx.

## 1. Choose the upstream {#upstream}

| Where Nginx runs | Upstream for `proxy_pass` |
| --- | --- |
| Installed directly on the Docker host | Keep `http://127.0.0.1:18115`, matching the template below |
| Inside another container | Attach the proxy to the controlled Compose network and use `http://app:18115` (`127.0.0.1` inside a container refers to itself) |
| On another host | Bind a protected private address reachable only from the proxy, and update `CHIRP_HTTP_PUBLISH_IP` and firewall rules to match |

The hop from Nginx to `app` uses plain HTTP and attachment requests carry access credentials, so lock down which hosts, containers and log collectors can observe that path. Never expose TCP 18115 or 7880 to the public internet.

## 2. Pull the images and start {#start}

**Already running `app` and `livekit` with the settings below?** If you just initialized the site, [take the root backup offline](/en/hosting/#backup) first. Then [check both services](#ready), confirm bundled `nginx` is off and double-check the site address and upstream binding before moving on to [step 3](#proxy).

::: details Switch an existing site from bundled HTTPS to your own Nginx
Use this procedure only when replacing the proxy on a site deployed with the repository’s root Compose file. **Preserve the original HTTPS address, site data and images, and skip the new-site form and initialization below.**

1. Prepare the new proxy’s certificate, renewal flow and [forwarding rules](#proxy), and record the existing origin and invite. From the original root shell, [verify the project and mounts, stop writes and back up the site](/en/hosting/maintenance#stop). Keep the original `.env` and leave the site stopped for now.
2. In the original deployment directory, stop the bundled proxy so port 443 and its HTTP port are free, then confirm the container has exited and the ports are released:

```sh
cd /data/chirp &&
  docker compose --profile https stop nginx &&
  docker compose --profile https ps -a nginx
```

3. Once the bundled proxy has stopped writing, take a separate private backup of the entire `secrets/swag/` directory. After confirming you can restore the site if needed, **edit the existing `.env`**: remove `COMPOSE_PROFILES=https`, set `CHIRP_PUBLIC_ORIGIN` explicitly to the original full address and verify `CHIRP_HTTP_PUBLISH_IP` against step 1. Clear any `COMPOSE_PROFILES` override in your current shell and validate the resulting config:

```sh
cd /data/chirp &&
  unset COMPOSE_PROFILES &&
  docker compose config -q &&
  docker compose config --services &&
  docker compose config --images
```

4. The service list should now show only `app` and `livekit`. [Run only the image ID check](/en/hosting/operations#same-images): once both match the original containers and end with `OK`, return here and skip the recreation command on that page. Confirm the data mounts are unchanged, then bring both services up:

```sh
cd /data/chirp &&
  docker compose up -d --no-build --pull never \
    --wait --wait-timeout 600 app livekit &&
  docker compose ps
```

When both report `healthy`, [enable your new proxy](#proxy) while keeping public access restricted until verification passes. If the cutover fails, stop the new proxy, verify the ports are free, restore the original config and bindings and confirm everything before restarting the original stack. Never clear site data, and never let two proxies contend for port 443.
:::

For a new site, configure `.env` and pull the images below. If you initialized the site offline elsewhere, transfer its data after pulling and skip automatic initialization.

If you completed step 2 of the quick setup, jump straight to configuration; otherwise [download the three deployment files](/en/hosting/#files) first. Because your own Nginx terminates HTTPS, leave `COMPOSE_PROFILES=https` unset.

1. As root, run `cd /data/chirp && vi .env` and press `i` to enter insert mode.
2. Fill in the client-facing hostname and the media host’s public IPv4 address below, click **Copy .env** and paste into the editor.
3. Double-check two edge cases before saving:
   - **Public port other than 443** — Include the port in `CHIRP_PUBLIC_ORIGIN` (for example, `https://voice.example.org:8443`) and match your Nginx `listen` directive and firewall rules.
   - **Nginx on another host** — Change `CHIRP_HTTP_PUBLISH_IP` from loopback to a protected private IP on the Docker host, and use that address with `:18115` in both your proxy config and the manifest check.
4. Press Esc, type `:wq` and hit Enter to save.

<DeploymentPicker mode="existing" />

<<< @/.vitepress/snippets/pull-app.sh

Only Chirp and LiveKit should appear in the image list, with the final line reporting `2027.1.1.B1-beta`.

**Initializing on your own computer instead?** Stop here and [create the site offline](/en/hosting/manual#create)—or [transfer its data](/en/hosting/manual#transfer) if you already did. The startup script below is strictly for automatic initialization on the server.

<<< @/.vitepress/snippets/start.sh

Compose waits up to 600 seconds in the final step for services to become ready. **If `.initializing` is present, [handle the interruption first](/en/hosting/maintenance#interrupted).** If `root-backup` exists with no interruption marker, [take the site root backup offline](/en/hosting/#backup) right away.

### After backup, check both services {#ready}

Even if startup exited with an error, run `docker compose ps -a` from the original Compose directory (`/data/chirp` for the quick setup, or your `deploy/` directory for a source build).

- **Quick setup** — Wait for both `app` and `livekit` to report `healthy`.
- **Source build** — Wait for `app` to report `healthy` and confirm `livekit` is running. Because `deploy/compose.yaml` does not define a LiveKit health check, verify voice with a [real test call](/en/hosting/verification#first-room) once the proxy is live.

If either service is missing or unhealthy, [diagnose startup](/en/hosting/troubleshooting#startup) before proceeding.

## 3. Configure a dedicated hostname {#proxy}

Include this [repository template](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/nginx-upstreams.example.conf) inside Nginx’s `http` block, substituting your hostname and both certificate paths (and updating `listen` if you use a port other than 443). Swipe sideways or copy the full block. Update **every** `proxy_pass` according to step 1—for a remote proxy, search for `127.0.0.1:18115` and verify all seven occurrences are updated. If this hostname already has a `server` block, merge the locations into it while keeping `map` at the `http` level.

<<< @/.vitepress/snippets/site.nginx

**Three details that are easy to miss**

- `/v6/tunnel` requires a [WebSocket upgrade](https://nginx.org/en/docs/http/websocket.html). A login gate or redirect in front of that path will stop clients from signing in even when the landing page loads cleanly.
- Never cache the discovery manifest or attachment requests. Chunk endpoints must allow both `GET` and `PUT` and forward the original path, `Authorization`, `Range` and upload `Content-Length` headers intact (each chunk is up to 1 MiB).
- The template disables access logging and buffering in both directions; also review upstream gateways, error logs and debugging proxies so credentials, transfer URLs and bodies aren’t logged elsewhere.

## 4. Check and reload {#reload}

Run this command on an **already running** Nginx instance. If your new proxy hasn’t been started yet, confirm the old proxy has released the ports, validate the syntax with `nginx -t` and then start Nginx via the host’s service manager. Fix any syntax errors before touching the active configuration.

```sh
nginx -t && nginx -s reload
```

If Nginx runs in a container, run the check and reload inside that container. When proxying to `app:18115`, remember that recreating `app` can change its container IP—reload Nginx as needed, or adopt dynamic resolution as in the [bundled configuration](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml).

From outside your network, [send a GET request to `/healthz`](/en/hosting/verification#compare-discovery) and expect HTTP 200 (the app answers `HEAD` with 404, so don’t test with `curl -I`). The template also proxies `/` and `/assets/` so the landing page loads in a browser, while 404 on `/admin` and `/rtc` is expected. If anything looks wrong, see [troubleshooting public access](/en/hosting/troubleshooting#https).

- **New site** — [Generate an invite](/en/hosting/verification#invite), save the first line, then check the discovery manifest and activate the first administrator.
- **Existing site** — Compare against the original invite and discovery manifest, sign in on an existing device, end maintenance manually and [test calls and files](/en/hosting/maintenance#reopen).
