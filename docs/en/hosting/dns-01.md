---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:17:33+08:00'
description: "Set up DNS-01 with bundled Nginx when public port 80 is blocked. Store a scoped Cloudflare token outside the Compose environment."
---

<script setup>
import DeploymentPicker from '../../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# Use DNS-01 when port 80 is blocked

The certificate authority checks a temporary TXT record to verify control of the domain. You still need TCP 443 and UDP 7882 open to the public. The example binds the HTTP port to `127.0.0.1:8080` on the host, leaving public port 80 free.

This example uses Cloudflare DNS with a **DNS only** record (gray cloud) pointing directly at the server. Check that `127.0.0.1:8080` is available. If you completed step 2 of the quick setup, go straight to configuration. Otherwise follow the [first two steps](/en/hosting/#prepare) to check the host and download the files. If another service already owns port 443, [use your existing Nginx](/en/hosting/existing-nginx).

## 1. Save the configuration {#config}

Choose a long-term hostname first. Setup saves your full HTTPS address in the database. The form only needs public connection details and a contact email. **Keep the API token out of this page.**

1. As root, run `cd /data/chirp && vi .env` and press `i` to enter insert mode.
2. Fill in the form below, select **Copy .env** and paste the contents into the editor.
3. Check the settings. Press Esc, type `:wq` and press Enter to save.

<DeploymentPicker mode="dns" />

## 2. Store the token separately on the server {#credentials}

::: details Using another DNS provider? Find the plugin and template first
Find the plugin name in [SWAG’s plugin list](https://docs.linuxserver.io/images/docker-swag/) and replace `cloudflare` in `CHIRP_DNS_PLUGIN=cloudflare` in your `.env`. Neither command below mounts your site directory. First list the template filenames in the image.

```sh
image=docker.io/linuxserver/swag:5.10.0-ls503
docker pull "$image" &&
  docker run --rm --network none --entrypoint ls \
    "$image" /defaults/dns-conf
```

Then read the sample credentials file. Replace `aliyun.ini` in this example with the filename you found.

```sh
docker run --rm --network none --pull never \
  --entrypoint cat docker.io/linuxserver/swag:5.10.0-ls503 \
  /defaults/dns-conf/aliyun.ini
```

Skip the Cloudflare token request and its specific fields. Replace `cloudflare.ini` in the remaining commands with your filename. Replace all example values as your plugin requires, keep the same directory and check permissions.
:::

Follow [Certbot’s Cloudflare instructions](https://certbot-dns-cloudflare.readthedocs.io/en/stable/). Grant `Zone:DNS:Edit` only for the required zone. This permission allows changes to DNS records in the zone, so limit access to the directory.

For a fresh setup, create an empty file as shown below. If the directory exists, stop and inspect the existing configuration. The path maps to `/config/dns-conf` inside [SWAG](https://docs.linuxserver.io/images/docker-swag/).

```sh
(
  set -eu
  umask 077
  cd /data/chirp
  mkdir secrets
  install -d -m 0700 -o 65532 -g 65532 secrets/swag secrets/swag/dns-conf
  install -m 0600 -o 65532 -g 65532 /dev/null secrets/swag/dns-conf/cloudflare.ini
)
```

In a private terminal, open `/data/chirp/secrets/swag/dns-conf/cloudflare.ini` with a text editor. Put the following line in the file, replacing the value with your token. Keep the token out of shell commands, `.env`, chats and support tickets.

```ini
dns_cloudflare_api_token = REPLACE_WITH_YOUR_TOKEN
```

Check permissions after saving. Expect the line to start with `65532:65532 600`. If the editor replaced the file, restore owner `65532:65532` and mode `600`. Renewal needs continued access to the token.

```sh
stat -c '%u:%g %a %n' /data/chirp/secrets/swag/dns-conf/cloudflare.ini
```

::: details How do I fix the file owner or permissions?
Check that the directory and file belong to this site first. The example affects just the regular Cloudflare file, leaving other files and directories alone.

```sh
(
  set -eu
  cd /data/chirp/secrets/swag/dns-conf
  test -f cloudflare.ini && test ! -L cloudflare.ini || exit 1
  chown 65532:65532 cloudflare.ini
  chmod 600 cloudflare.ini
  stat -c '%u:%g %a %n' cloudflare.ini
)

```
:::

## 3. Pull, start and verify {#start}

<<< @/.vitepress/snippets/pull.sh

Check for SWAG in the image list and `2027.1.1.B1-beta` in the final JSON line.

**Initializing on your own computer?** Stop here and [create the site offline](/en/hosting/manual#create). If you already did that, [transfer its data](/en/hosting/manual#transfer). The next command is for automatic setup on the server.

<<< @/.vitepress/snippets/start.sh

**[Retrieve the site root backup](/en/hosting/#backup) even if HTTPS validation fails.** If you see `.initializing`, follow the [interrupted setup guide](/en/hosting/maintenance#interrupted).

### After backup, check services and certificates {#ready}

The final Compose step waits up to 600 seconds for services to be ready and can exit earlier on error. A failure or timeout can skip the status listing. After dealing with the backup, run `cd /data/chirp && docker compose ps -a`. Look for `healthy` on `app`, `livekit` and `nginx`. If only `nginx` is missing, [check whether it was ever created](/en/hosting/troubleshooting#add-proxy). If either upstream is missing or unhealthy, [diagnose startup](/en/hosting/troubleshooting#startup) first.

If `nginx` stays unhealthy, run `cd /data/chirp && docker compose logs --tail=100 nginx`. Check token permissions, the file path and [TXT record propagation](https://letsencrypt.org/docs/challenge-types/).

If both upstream services are healthy and only the proxy needs a retry, [choose a restart or recreation based on what changed](/en/hosting/operations#proxy-only). A change to the credentials file alone doesn’t require recreating the app.

[Test external access and activate an admin](/en/hosting/verification) · [Renew Chirp’s online certificate annually](/en/hosting/renewal)
