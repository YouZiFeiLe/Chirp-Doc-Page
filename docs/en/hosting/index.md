---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Deploy Chirp on a Linux server using prebuilt images: fetch the compose files, configure the site, save the root key offline, and activate the first administrator."
---

<script setup>
import DeploymentPicker from '../../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# Run Chirp on your own server

[Get an invite](/en/hosting/verification#invite) · [Approve the first admin](/en/hosting/verification#bootstrap) · [Renew the online certificate](/en/hosting/renewal) · [Update an existing site](/en/hosting/maintenance)

The fastest way to bring up a new site is to pull three files from GitHub alongside the prebuilt image on Docker Hub. Once you fill in your hostname, email, and public IP, running `sh deploy/start.sh` initializes the database, generates your site keys on the server, and starts the full stack in one pass.

Use this path on a **fresh server you trust**. If you already have a site—even if you just swapped out a disk—head to [migration and recovery](/en/hosting/maintenance#restore) first so you don’t initialize a second site over it. If you’d rather keep the site root key off the server from day one, follow the [more secure setup](/en/hosting/manual#offline) instead.

## 1. Choose a hostname and HTTPS setup {#prepare}

The default deployment runs on a single Linux x86_64 host. Point a hostname you plan to keep long-term at the server’s public IPv4 address, verify that your data disk is mounted, and make sure both the server and client devices can sync their clocks—once initialized, Chirp binds its identity to that full public HTTPS address.

Pick the ingress option that matches your host:

- **Fresh host** — Open TCP 80 and 443 plus UDP 7882; the steps below use the bundled Nginx to obtain and renew an HTTPS certificate automatically. [How HTTP-01 works](/en/hosting/http-01)
- **Can’t open port 80** — Open TCP 443 and UDP 7882, then switch to [DNS-01](/en/hosting/dns-01) right after step 2.
- **Already running Nginx with a certificate** — By default Chirp needs TCP 443 and UDP 7882, plus TCP 80 if your existing certificate renews over HTTP-01. After step 2, jump to [connect your existing Nginx](/en/hosting/existing-nginx).

You need both protocols because sign-in and call setup travel over TCP 443 while real-time voice media travels separately over UDP 7882. If the host sits behind a router, forward both ports—and when using HTTP-01, forward TCP 80 to the Nginx instance handling ACME challenges so future renewals keep working. If your reverse proxy runs on a separate machine, point the hostname at the proxy and route UDP 7882 directly to the media server. Keep `18115` and `7880` private.

## 2. Download three files from GitHub {#files}

Start by installing [Docker Engine](https://docs.docker.com/engine/install/) and the [Compose plugin](https://docs.docker.com/compose/install/linux/), using a Compose version that supports [inline configs](https://docs.docker.com/reference/compose-file/configs/) (2.23.1 or newer). Run everything below in a root shell on the server—the only step that touches your local machine is pulling the root backup in step 5. On a phone, swipe sideways to inspect long lines; **Copy** grabs the entire block.

Before downloading anything, take ten seconds to make sure your shell targets the local Docker daemon and doesn’t carry stray overrides pointing at another host or project:

```sh
uname -m
docker context inspect -f '{{.Endpoints.docker.Host}}'
env | sed -nE 's/^((DOCKER|COMPOSE|CHIRP)_[[:alnum:]_]+)=.*/\1/p'
```

Verify that the architecture is `x86_64` and Docker points locally (usually `unix:///var/run/docker.sock`). If the third command prints any variable names, check whether they override the host, project, or site address before moving on. From a clean root shell, check Docker, Compose, and the host utilities the scripts rely on:

```sh
docker info >/dev/null && docker compose version
for tool in python3 flock curl sha256sum sha384sum openssl; do
  command -v "$tool" || echo "Missing $tool"
done
```

Once Docker responds, Compose meets the minimum version, and every tool resolves to a path, run the block below. It creates `/data/chirp`, downloads and verifies the [Compose file](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml), [startup script](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/start.sh), and [site setup script](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh), and refuses to run if the directory already exists so it can’t clobber an older site.

<<< @/.vitepress/snippets/get-site.sh

**All three checksums must pass before you move on.** If a download gets interrupted, inspect the directory first—only if it holds nothing but that partial download and no site has been initialized should you rename it to preserve the files and download fresh. If you spot `data`, `root-backup`, or `.initializing`, stop and read [interrupted setup](/en/hosting/maintenance#interrupted).

Change into `/data/chirp` with `cd /data/chirp`. If another deployment guide sent you here to fetch the files, head back to it now; if you need [DNS validation](/en/hosting/dns-01) or want to wire up an [existing proxy](/en/hosting/existing-nginx), switch over here. Keep in mind that the DNS example needs API access to your DNS provider and an unused loopback port 8080.

## 3. Fill in .env {#config}

The steps below configure the bundled HTTPS path. On first launch the script generates a site root key and a random backup password automatically, so all you need to prepare up front is `.env`. Use whichever editor you prefer—here’s the flow with `vi`:

1. On the server, run `cd /data/chirp && vi .env` and press `i` to enter insert mode.
2. Fill out the form below, click **Copy .env**, and paste the result into your editor.
3. Press Esc, type `:wq`, and press Enter to save.

<DeploymentPicker />

Enter only the bare hostname, such as `voice.example.org`—Compose builds `https://voice.example.org` from it. For the media IP, use the address your friends can actually reach from the public internet. Double-check DNS records, cloud security groups, and your host firewall before starting the stack.

## 4. Pull the images and start the site {#start}

This step pulls the enabled services and checks the Chirp image digest. For the bundled HTTPS setup you should see the Chirp `app` image, LiveKit `v1.14.1`, and the SWAG image. While the root Compose file defaults to `latest`, this command pins an exact version so you always know what you’re putting into production.

<<< @/.vitepress/snippets/pull.sh

**Wait for the final version line before starting the site**—it should include `2027.1.1.B1-beta`, `"protocol":6`, `"schema":102`, and `chirp-room-security-v1`.

No version line? Stop here rather than pushing through. Check `.env`, the [image tag and digest](https://hub.docker.com/r/youzifeile/chirp-server/tags), and the [GitHub releases](https://github.com/YouZiFeiLe/Chirp/releases)—the container image and release notes can occasionally publish on different days. If the pinned image isn’t available or its digest doesn’t match, don’t fall back to `latest` and don’t skip verification.

Once everything checks out, start the stack:

<<< @/.vitepress/snippets/start.sh

Wait for `app`, `livekit`, and `nginx` to report `healthy`—Compose gives the services up to 600 seconds to come up in the final step. **As soon as you see 请立即备份 (back up now), move straight to step 5.** Even if startup times out or errors out later, initialization may already have succeeded and written site data, so always check for a root backup before jumping into [startup troubleshooting](/en/hosting/troubleshooting#startup).

## 5. Store the root key backup offline {#backup}

Your site root key signs the annual online certificate, so you’ll need it again next year when it’s time to renew. Right after setup, both the encrypted root key and its unlock password sit side by side on the server—anyone who grabs both can sign certificates as your site. Move them off the server right away, starting by recording their checksums **on the server**. If the check reports `.initializing`, stop and follow [interrupted setup](/en/hosting/maintenance#interrupted) first.

```sh
(
  set -eu
  cd /data/chirp
  if [ -e .initializing ] || [ -L .initializing ]; then
    echo 'STOP · .initializing'
    exit 1
  fi
  cd root-backup
  sha256sum server-root.chirproot root-password.txt
)
```

Transfer `server-root.chirproot` and `root-password.txt` from `/data/chirp/root-backup/` to a trusted workstation over your existing secure management channel. That directory is locked down to root on purpose, so it’s normal for an ordinary SFTP login not to see it.

::: details I normally sign in as a regular user and use sudo. How can I get the files?
If you’ve already verified the SSH host key and your account **already has permission** to read both files via `sudo -n`, you can pull them from a terminal on **your own Mac or Linux machine**. Replace `admin@voice.example.org` with your regular SSH user and host (or SSH alias), and make sure your home directory isn’t synced to cloud storage.

<<< @/.vitepress/snippets/fetch-backup.sh

The script creates a private `~/chirp-handoff/` folder and stops if it already exists. If a previous transfer failed, leave the server originals intact, verify that the local folder contains only that failed attempt’s files, rename it in place while keeping it private, and retry—then clean up the failed copies once verification succeeds.

If `sudo` requires an interactive password, use an existing admin-capable file transfer tool instead. Don’t enable remote root login, loosen file permissions, or paste passwords into a shell command.
:::

Once the files land on your workstation, complete these three steps in order:

1. **Compare both SHA-256 checksums** against the server’s output—the helper prints them automatically, or you can run `sha256sum` on Linux and `shasum -a 256` on macOS. If the transfer fails or either checksum differs, keep the originals on the server and figure out why before retrying.
2. **Store the two files separately.** Keep the encrypted root backup on offline media and the password in a separate password vault, and make sure you can retrieve each one independently later.
3. **Only after verification succeeds**, manually remove the two temporary files and the empty `root-backup` directory from the server, along with any temporary copies on your workstation—while keeping `data/keys` untouched. If your host takes disk snapshots, check whether any snapshot captured both files.

Back in the **root shell on the server**, record the generation number, expiry date, and delegation digest somewhere off the server. A new site starts at generation 1; set a calendar reminder for a month before expiry so renewal never sneaks up on you.

```sh
cd /data/chirp && openssl x509 -inform DER -in data/keys/1/online.der -noout -dates
cd /data/chirp && sha384sum data/keys/1/delegation.cose
```

**Verify that the public endpoint works before sharing an invite.** If you’re using your own Nginx, head back to [check the two services](/en/hosting/existing-nginx#ready) to finish the proxy setup; if bundled HTTPS isn’t healthy yet, run the checks for [HTTP-01](/en/hosting/http-01#renew) or [DNS-01](/en/hosting/dns-01#ready). Once all three bundled services are healthy, move on to step 6.

## 6. Get an invite and activate your admin account {#next}

```sh
cd /data/chirp &&
  docker compose exec app /usr/local/bin/chirp invite
```

The first line is your connection code, followed by its QR code. Use it yourself first and save a copy off-server as a record of your site identity, then head over to [check the public endpoint, register, and approve your first account](/en/hosting/verification). Once you’re signed in as the administrator, you can share that exact same invite with friends.

::: tip Why renew a certificate each year?
Automatic renewal handles your domain’s HTTPS certificate, while Chirp uses a separate online certificate so client devices can verify your server’s identity. You’ll use the offline root backup you just stored to sign each annual replacement. [Bookmark the annual renewal commands](/en/hosting/renewal)
:::

For day-to-day operational details or source builds, see the [network and command reference](/en/hosting/operations) or [build from source](/en/hosting/manual#build).
