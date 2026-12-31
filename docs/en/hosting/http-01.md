---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:17:33+08:00'
description: "Use bundled Nginx and HTTP-01 to obtain and renew an HTTPS certificate, check ports and inspect SWAG logs."
---

<script setup>
import DeploymentPicker from '../../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# Use HTTP-01 when port 80 is available

This is the default [quick setup](/en/hosting/) for a fresh server. It installs Nginx and handles the HTTPS certificate for you. Already running? Skip to [validation and renewal](#renew).

## Before starting {#prepare}

1. Choose a long-term hostname and point it directly at your server. Initial setup saves the full HTTPS address in the database. Editing `.env` alone won’t change it later. The example binds port 80 to IPv4 only (`0.0.0.0`). If you keep an AAAA record, separately verify that IPv6 reaches the same endpoint on ports 80 and 443. Keep CDN proxies out of the challenge path during setup.
2. Allow TCP 80 and 443 and UDP 7882 through your cloud and host firewalls. Forward the ports if you’re behind a router. Check that nothing else occupies 80 or 443.
3. For a host that already serves HTTPS, [use your existing Nginx](/en/hosting/existing-nginx). If public port 80 is unavailable, use [DNS-01](/en/hosting/dns-01).
4. For HTTP-01, follow the [download instructions](/en/hosting/#files) for `/data/chirp` if you haven’t downloaded the files yet.

As root, run `cd /data/chirp && vi .env`, press `i` and paste the configuration generated below. Press Esc, type `:wq` and press Enter to save.

<DeploymentPicker />

## Pull and start {#start}

<<< @/.vitepress/snippets/pull.sh

Check for SWAG in the image list and `2027.1.1.B1-beta` in the final JSON line. If it’s missing, check the image name, digest and `.env` before you start.

**Initializing on your own computer?** Stop here and [create the site offline](/en/hosting/manual#create). If you already did that, [transfer its data](/en/hosting/manual#transfer). The next command is for automatic setup on the server.

<<< @/.vitepress/snippets/start.sh

The script creates the site first. In the final step, Compose waits up to 600 seconds for services to become healthy. **[Retrieve the root backup](/en/hosting/#backup) even if HTTPS setup fails.** If `.initializing` exists, even alongside `root-backup`, follow the [interrupted setup procedure](/en/hosting/maintenance#interrupted). Keep the directory intact.

## Validation and renewal {#renew}

[SWAG](https://docs.linuxserver.io/images/docker-swag/) runs Nginx and Certbot in one container. For issuance and renewal, the certificate authority requests a temporary URL on your domain to verify that you control it. [HTTP-01 requires public port 80](https://letsencrypt.org/docs/challenge-types/). Leave it available after the first certificate is issued.

Nginx can pause briefly during renewal. The [`20-wait-for-nginx` hook](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) waits for the port to be released before Certbot uses it. Monitor HTTPS expiry separately from [Chirp’s annual online certificate](/en/hosting/renewal).

```sh
cd /data/chirp && docker compose ps -a
cd /data/chirp && docker compose logs --tail=100 nginx
```

- After any error or timeout, run the two commands above separately. [Check the app and LiveKit](/en/hosting/troubleshooting#startup) first. Don’t initialize the site again.
- If `nginx` has exited, reports `unhealthy` or stays in `starting`, check the logs for DNS, port and certificate errors before requesting another certificate.
- Once it’s running, [send a GET request from outside the network](/en/hosting/verification#compare-discovery) to `https://your-hostname/healthz`. Expect HTTP 200. A 404 on `/` is normal with the bundled proxy.
- No `nginx` in the list? [Check whether the proxy ever existed](/en/hosting/troubleshooting#add-proxy) before creating one.

If both upstream services are healthy and only certificate validation failed, correct DNS, ports or validation settings. [Retry based on what changed](/en/hosting/operations#proxy-only).

[Check the manifest and get an invite](/en/hosting/verification) · [Sign-in works but calls fail](/en/hosting/troubleshooting#media)
