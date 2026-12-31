---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Obtain and renew an HTTPS certificate on a fresh server with bundled Nginx and HTTP-01, check required ports and inspect SWAG logs."
---

<script setup>
import DeploymentPicker from '../../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# Use HTTP-01 when port 80 is available

This is the default [quick setup](/en/hosting/) path for a clean server: it bundles Nginx and handles HTTPS certificate issuance and renewal automatically. If your site is already running, skip ahead to [validation and renewal](#renew).

## Before starting {#prepare}

1. Pick a long-term hostname and point it directly at your server. Initial setup writes the full HTTPS origin into the database, so changing `.env` alone will not move the site later. Because the example binds port 80 to IPv4 only (`0.0.0.0`), if you keep an AAAA record you must verify separately that IPv6 also reaches the same endpoint on ports 80 and 443. Keep CDN proxies off the challenge path during setup.
2. Open TCP 80, TCP 443 and UDP 7882 in both your cloud security group and host firewall—and forward them if the server sits behind a router. Confirm nothing else is already bound to 80 or 443.
3. If the host already serves HTTPS sites, [connect your existing Nginx](/en/hosting/existing-nginx) instead. If public port 80 is unavailable, use [DNS-01](/en/hosting/dns-01).
4. Once you’ve settled on HTTP-01, complete the [download steps](/en/hosting/#files) for `/data/chirp` if you haven’t already.

As root, run `cd /data/chirp && vi .env`, press `i` to insert and paste the configuration generated below. Press Esc, type `:wq` and hit Enter to save.

<DeploymentPicker />

## Pull and start {#start}

<<< @/.vitepress/snippets/pull.sh

Verify that SWAG appears in the image list and that the final JSON line reports `2027.1.1.B1-beta`. If anything is off, check the image name, digest and `.env` before starting the stack.

**Initializing on your own computer instead?** Stop here and [create the site offline](/en/hosting/manual#create)—or [transfer its data](/en/hosting/manual#transfer) if you already did. The startup script below is strictly for automatic initialization on the server.

<<< @/.vitepress/snippets/start.sh

The script initializes the site first, then lets Compose wait up to 600 seconds for every service to report healthy. **[Retrieve the root backup](/en/hosting/#backup) even if HTTPS issuance fails.** If `.initializing` is present—even alongside `root-backup`—follow the [interrupted setup procedure](/en/hosting/maintenance#interrupted) and do not wipe the directory.

## Validation and renewal {#renew}

[SWAG](https://docs.linuxserver.io/images/docker-swag/) bundles Nginx and Certbot into a single container. During both initial issuance and renewal, the certificate authority fetches a temporary URL on your domain to prove you control it. Because [HTTP-01 requires public port 80](https://letsencrypt.org/docs/challenge-types/), keep that port reachable after the first certificate succeeds.

Nginx may pause briefly while renewing; the repository’s [`20-wait-for-nginx` hook](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) waits for it to release port 80 so Certbot can complete validation. Monitor your HTTPS certificate expiry separately from [Chirp’s annual online certificate](/en/hosting/renewal), as the two follow independent schedules.

```sh
cd /data/chirp && docker compose ps -a
cd /data/chirp && docker compose logs --tail=100 nginx
```

- After any startup error or timeout, run the two commands above separately and [check the app and LiveKit](/en/hosting/troubleshooting#startup) first—never reinitialize the site.
- If `nginx` shows `Exited`, `unhealthy` or stays stuck in `starting`, inspect the logs for DNS, port or certificate errors before triggering another issuance attempt.
- Once everything is up, [send an external GET request](/en/hosting/verification#compare-discovery) to `https://your-hostname/healthz` and expect HTTP 200. Returning 404 on `/` is expected with the bundled proxy.
- Don’t see `nginx` in the list? [Confirm whether the proxy was ever created](/en/hosting/troubleshooting#add-proxy) before adding one.

If both upstream services are healthy and only certificate validation failed, fix the DNS record, port rules or validation settings and [retry based on what changed](/en/hosting/operations#proxy-only).

[Check the manifest and get an invite](/en/hosting/verification) · [Sign-in works but calls fail](/en/hosting/troubleshooting#media)
