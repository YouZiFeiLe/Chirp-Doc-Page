---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Use bundled Nginx with DNS-01 to issue and renew HTTPS certificates when public port 80 is blocked, storing a scoped Cloudflare API token separately."
---

<script setup>
import DeploymentPicker from '../../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# Use DNS-01 when port 80 is blocked

With DNS-01, the certificate authority verifies domain ownership by reading a temporary TXT record, removing the need for public port 80. You still need TCP 443 and UDP 7882 open to the public; this configuration binds the host’s HTTP listener to `127.0.0.1:8080` so public port 80 stays untouched.

The walkthrough below uses Cloudflare DNS with a **DNS only** record (gray cloud) pointing directly at the server, and assumes `127.0.0.1:8080` is free locally. If you already finished step 2 of the quick setup, go straight to configuration; otherwise complete the [first two steps](/en/hosting/#prepare) to check the host and download the deployment files. If another service already owns port 443, [connect your existing Nginx](/en/hosting/existing-nginx) instead.

## 1. Save the configuration {#config}

Choose a long-term hostname first—initialization writes your full HTTPS address into the database, so changing `.env` later will not move the site. The form below collects only public connection details and a contact email; **never enter your API token on this page.**

1. As root, run `cd /data/chirp && vi .env` and press `i` to enter insert mode.
2. Fill in the form below, click **Copy .env** and paste the output into the editor.
3. Review the values, then press Esc, type `:wq` and hit Enter to save.

<DeploymentPicker mode="dns" />

## 2. Store the token separately on the server {#credentials}

::: details Using another DNS provider? Find the plugin and template first
Look up your provider’s plugin name in [SWAG’s plugin list](https://docs.linuxserver.io/images/docker-swag/) and replace `cloudflare` in `CHIRP_DNS_PLUGIN=cloudflare` inside `.env`. Neither command below mounts your site directory—start by listing the credential templates shipped inside the image:

```sh
image=docker.io/linuxserver/swag:5.10.0-ls503
docker pull "$image" &&
  docker run --rm --network none --entrypoint ls \
    "$image" /defaults/dns-conf
```

Next, inspect the matching template (replace `aliyun.ini` with the filename you found):

```sh
docker run --rm --network none --pull never \
  --entrypoint cat docker.io/linuxserver/swag:5.10.0-ls503 \
  /defaults/dns-conf/aliyun.ini
```

Skip the Cloudflare token steps and fields below, substitute your own filename for `cloudflare.ini` in the remaining commands, replace every placeholder value required by your plugin and verify ownership and permissions in the same directory.
:::

Following [Certbot’s Cloudflare guide](https://certbot-dns-cloudflare.readthedocs.io/en/stable/), create an API token scoped to `Zone:DNS:Edit` for the target zone alone. Because that permission can modify DNS records across the zone, restrict who can access the credentials directory.

For a fresh deployment, create the empty credentials file with the commands below—if the directory already exists, stop and inspect what is there first. This path maps directly to `/config/dns-conf` inside [SWAG](https://docs.linuxserver.io/images/docker-swag/).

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

In a private terminal, open `/data/chirp/secrets/swag/dns-conf/cloudflare.ini` in a text editor and add the line below with your real token. Keep the token out of shell commands, `.env`, chat messages and support tickets.

```ini
dns_cloudflare_api_token = REPLACE_WITH_YOUR_TOKEN
```

Verify permissions after saving—the output should begin with `65532:65532 600`. If your editor replaced the file on save, restore owner `65532:65532` and mode `600`, since automatic renewal needs ongoing access to this file.

```sh
stat -c '%u:%g %a %n' /data/chirp/secrets/swag/dns-conf/cloudflare.ini
```

::: details How do I fix the file owner or permissions?
Verify that the directory and file belong to this site first. The snippet below updates only the regular `cloudflare.ini` file without touching anything else recursively.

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

Confirm that SWAG appears in the image list and that the final JSON line reports `2027.1.1.B1-beta`.

**Initializing on your own computer instead?** Stop here and [create the site offline](/en/hosting/manual#create)—or [transfer its data](/en/hosting/manual#transfer) if you already did. The startup script below is strictly for automatic initialization on the server.

<<< @/.vitepress/snippets/start.sh

**[Retrieve the site root backup](/en/hosting/#backup) even if HTTPS validation fails.** If `.initializing` is present, follow the [interrupted setup guide](/en/hosting/maintenance#interrupted) before touching anything else.

### After backup, check services and certificates {#ready}

Compose waits up to 600 seconds in the final step and may exit early on error, skipping the status table. Once you’ve secured the backup, run `cd /data/chirp && docker compose ps -a` and verify that `app`, `livekit` and `nginx` all report `healthy`. If only `nginx` is missing, [check whether it was ever created](/en/hosting/troubleshooting#add-proxy); if either upstream service is missing or unhealthy, [diagnose startup](/en/hosting/troubleshooting#startup) first.

If `nginx` stays unhealthy, run `cd /data/chirp && docker compose logs --tail=100 nginx` and check token permissions, the credentials path and [TXT record propagation](https://letsencrypt.org/docs/challenge-types/).

When both upstream services are healthy and only the proxy needs another attempt, [restart or recreate it based on what changed](/en/hosting/operations#proxy-only)—editing the credentials file alone does not require recreating the app.

[Test external access and activate an admin](/en/hosting/verification) · [Renew Chirp’s online certificate annually](/en/hosting/renewal)
