---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:17:33+08:00'
description: "Use an existing HTTPS server block, choose the correct upstream, proxy WebSockets and attachment chunks, and verify the public site."
---

<script setup>
import DeploymentPicker from '../../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# Connect an existing Nginx server

Already have Nginx and an HTTPS certificate? Keep using them for TCP 443 and certificate renewal. For HTTP-01 renewal, keep public TCP 80 routed to that proxy and preserve its challenge path. Start only `app` and `livekit`. Voice goes directly to UDP 7882.

## 1. Choose the upstream {#upstream}

| Where Nginx runs | Upstream for `proxy_pass` |
| --- | --- |
| Installed on the Docker host | Use `http://127.0.0.1:18115` as in the example below |
| A separate container | Join the trusted Compose network and use `http://app:18115`. Inside a container, `127.0.0.1` points to itself |
| Another host | Use a protected private address reachable only from the proxy. Adjust `CHIRP_HTTP_PUBLISH_IP` and firewall rules accordingly |

The hop from Nginx to `app` uses plain HTTP. Attachment requests carry access credentials. Restrict the hosts, containers and log collectors that can see this traffic. Keep TCP 18115 and 7880 off the public internet.

## 2. Pull the images and start {#start}

**Already running `app` and `livekit` with the settings below?** If you just initialized the site, [take the root backup offline](/en/hosting/#backup) first. [Check both services](#ready), the site address and the upstream binding. With the bundled `nginx` off, go to [step 3](#proxy).

::: details Switch an existing site from bundled HTTPS to your own Nginx
Use this procedure only to change the proxy for a site running the repository’s root Compose file. **Keep the original HTTPS address, data and images. Skip the new-site form and initialization below.**

1. Prepare the new certificate, renewals and [proxy rules](#proxy). Record the current address and invite. Use the original root shell to [check the project and mounts, stop writes and back up](/en/hosting/maintenance#stop). Keep the original `.env` and leave the site stopped.
2. In the original directory, stop the bundled proxy to release port 443 and its HTTP port. Confirm it has stopped and the ports you need are free.

```sh
cd /data/chirp &&
  docker compose --profile https stop nginx &&
  docker compose --profile https ps -a nginx
```

3. Once the bundled proxy stops writing, make a separate, private backup of all of `secrets/swag/`. Verify you can restore the site, then **edit the existing `.env`**. Remove `COMPOSE_PROFILES=https` and set `CHIRP_PUBLIC_ORIGIN` explicitly to the original full address. Check `CHIRP_HTTP_PUBLISH_IP` against step 1. Clear the profile override in this terminal and inspect the configuration.

```sh
cd /data/chirp &&
  unset COMPOSE_PROFILES &&
  docker compose config -q &&
  docker compose config --services &&
  docker compose config --images
```

4. Expect only `app` and `livekit`. [Run just the image ID check](/en/hosting/operations#same-images). When both match the original containers and you see `OK`, return here and skip the recreation command on that page. Verify the data mounts are unchanged, then start the services.

```sh
cd /data/chirp &&
  docker compose up -d --no-build --pull never \
    --wait --wait-timeout 600 app livekit &&
  docker compose ps
```

Once both are `healthy`, [enable your proxy](#proxy). Keep access restricted until you’ve tested the site. If the switch fails, stop the new proxy, check the ports are free, restore the original settings and bindings, then verify them before restarting the original services. Preserve the data and let only one proxy bind port 443.
:::

For a new site, configure the services and pull the images below. If you created the site elsewhere, transfer the data after the pull and skip automatic initialization.

If you completed step 2 of the quick setup, go straight to configuration. Otherwise [download the three deployment files](/en/hosting/#files). Your own Nginx handles HTTPS here. Leave `COMPOSE_PROFILES=https` unset.

1. As root, run `cd /data/chirp && vi .env` and press `i` to enter insert mode.
2. In the form below, enter the hostname clients will use and the public IPv4 address of the media host. Select **Copy .env** and paste the contents into the editor.
3. Check two settings before saving.
   - **Public port other than 443** — Include the port in `CHIRP_PUBLIC_ORIGIN`, for example `https://voice.example.org:8443`. Use that port for the Nginx listener and firewall.
   - **Nginx on another host** — Change `CHIRP_HTTP_PUBLISH_IP` to a protected private IP on the Docker host. Use that address with `:18115` in the proxy and the manifest check.
4. Press Esc, type `:wq` and press Enter to save.

<DeploymentPicker mode="existing" />

<<< @/.vitepress/snippets/pull-app.sh

You should see only Chirp and LiveKit in the image list. Check that the final line reports `2027.1.1.B1-beta`.

**Initializing on your own computer?** Stop here and [create the site offline](/en/hosting/manual#create). If you already did that, [transfer its data](/en/hosting/manual#transfer). The next command is for automatic setup on the server.

<<< @/.vitepress/snippets/start.sh

The final Compose step waits up to 600 seconds for services to be ready. **If `.initializing` exists, [handle the interruption first](/en/hosting/maintenance#interrupted).** If `root-backup` exists with no interruption marker, [take the site root backup offline](/en/hosting/#backup).

### After backup, check both services {#ready}

Even if startup failed, run `docker compose ps -a` in the original Compose directory. That’s `/data/chirp` for the quick setup or your `deploy/` directory for a source build.

- **Quick setup**　Wait for `healthy` on both `app` and `livekit`.
- **Source build**　Wait for `healthy` on `app` and check that `livekit` is running. There’s no LiveKit health check in `deploy/compose.yaml`. After configuring the proxy, [make a test call](/en/hosting/verification#first-room) to check audio.

For missing or unhealthy services, [diagnose startup](/en/hosting/troubleshooting#startup) first.

## 3. Configure a dedicated hostname {#proxy}

Include this [repository template](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/nginx-upstreams.example.conf) in the Nginx `http` context. Replace the hostname and both certificate paths. Update `listen` if you use a port other than 443. Scroll sideways or copy the full template. Update **every** `proxy_pass` as described in step 1. For a proxy on a different host, search for `127.0.0.1:18115` and check all seven replacements. If you already have a `server` block for this host, merge the rules into it and keep `map` at the `http` level.

<<< @/.vitepress/snippets/site.nginx

**Three settings worth checking**

- `/v6/tunnel` needs a [WebSocket upgrade](https://nginx.org/en/docs/http/websocket.html). A redirect or sign-in page in front of this path can block the app even when the landing page loads.
- Keep the discovery manifest and attachment requests out of caches. Allow `GET` and `PUT` on chunk URLs. Preserve the path, Authorization, Range and the upload Content-Length. A full chunk is 1 MiB.
- The template disables access logging and buffering in both directions. Check gateways, error logs and debugging tools for credentials, transfer URLs and bodies.

## 4. Check and reload {#reload}

Use this command for a **running** Nginx. If the new proxy hasn’t started yet, make sure the old proxy has released the port. Run `nginx -t`, then start Nginx with the host’s service manager if the check passes. Fix any errors before replacing the active configuration.

```sh
nginx -t && nginx -s reload
```

For a containerized proxy, run both commands inside that container. If you use `app:18115`, check that Nginx resolves the new address after recreating `app`. Reload if needed or use dynamic resolution as in the [bundled configuration](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml).

[Send a public GET request to `/healthz`](/en/hosting/verification#compare-discovery). Expect 200. The app returns 404 for HEAD, so avoid `curl -I` here. The template also forwards `/` and `/assets/` for the landing page. A 404 on `/admin` or `/rtc` is expected. [Troubleshoot public access](/en/hosting/troubleshooting#https)

- **New site** — [Get an invite](/en/hosting/verification#invite), save the first line, then check the manifest and activate the first admin.
- **Existing site** — Compare the original invite and discovery manifest, sign in on an existing device and end maintenance manually. [Test calls and files](/en/hosting/maintenance#reopen).
