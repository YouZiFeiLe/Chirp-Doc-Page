---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:03:42+08:00'
description: "Start a Chirp site from prebuilt images, save the site root, get an invite and activate the first administrator on a Linux server."
---

<script setup>
import DeploymentPicker from '../../.vitepress/theme/components/DeploymentPicker.vue'
</script>

# Run Chirp on your own server

[Get an invite](/en/hosting/verification#invite) · [Approve the first admin](/en/hosting/verification#bootstrap) · [Renew the online certificate](/en/hosting/renewal) · [Update an existing site](/en/hosting/maintenance)

The quickest way to start is to get three files from GitHub and use the prebuilt image on Docker Hub. Fill in your hostname, email and public IP. Running `sh deploy/start.sh` once creates the database and site keys on your server and starts the services.

Use this route on a **fresh server you trust**. Moving an existing site to another disk? Start with [migration and recovery](/en/hosting/maintenance#restore). To keep the site root on your own computer from day one, follow the [more secure setup](/en/hosting/manual#offline).

## 1. Choose a hostname and HTTPS setup {#prepare}

For the default single-host setup, point a long-term hostname at the public IPv4 address of a Linux x86_64 server. Mount the data disk and check that the server and clients can sync their clocks. Chirp saves the full public HTTPS address when you create the site.

- **Fresh host** — Open TCP 80 and 443, and UDP 7882. The steps below use the bundled Nginx to get an HTTPS certificate. [How HTTP-01 works](/en/hosting/http-01)
- **Can’t open port 80** — Open TCP 443 and UDP 7882. After step 2, switch to [DNS-01](/en/hosting/dns-01).
- **Already running Nginx with a certificate** — By default Chirp needs TCP 443 and UDP 7882. Keep TCP 80 open if the existing certificate uses HTTP-01 renewal. After step 2, [connect your existing Nginx](/en/hosting/existing-nginx).

Sign-in and call setup use TCP 443. Voice travels separately over UDP 7882. Forward both if the server sits behind a router. With HTTP-01, also forward TCP 80 to the Nginx instance handling the challenge for issuance and renewals. If the proxy runs elsewhere, point the hostname at the proxy and direct UDP 7882 to the media server. Keep `18115` and `7880` private.

## 2. Download three files from GitHub {#files}

Install [Docker Engine](https://docs.docker.com/engine/install/) and the [Compose plugin](https://docs.docker.com/compose/install/linux/). Use a recent Compose version with [inline configs](https://docs.docker.com/reference/compose-file/configs/) (at least 2.23.1). Run the commands in a root shell on the server, except when retrieving the backup in step 5. On a phone, scroll sideways to read long lines. **Copy** copies the whole block.

```sh
uname -m
docker context inspect -f '{{.Endpoints.docker.Host}}'
env | sed -nE 's/^((DOCKER|COMPOSE|CHIRP)_[[:alnum:]_]+)=.*/\1/p'
```

Check for `x86_64` and a Docker endpoint on this host (usually `unix:///var/run/docker.sock`). If you see variable names, check whether they override the host, project or site address. Use a clean root shell to check versions and tools.

```sh
docker info >/dev/null && docker compose version
for tool in python3 flock curl sha256sum sha384sum openssl; do
  command -v "$tool" || echo "Missing $tool"
done
```

Make sure Docker is available, the Compose version meets the requirements and every tool has a path.

The next command creates `/data/chirp` and downloads the [Compose file](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml), [startup script](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/start.sh) and [site setup script](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh). It stops if the directory already exists.

<<< @/.vitepress/snippets/get-site.sh

**All three checks must pass.** After a failed download, inspect the directory first. Only if it contains just this incomplete download and you haven’t initialized a site, rename it to keep the partial files and start the download again. If you find `data`, `root-backup` or `.initializing`, see [interrupted setup](/en/hosting/maintenance#interrupted).

Run `cd /data/chirp`. If another setup guide sent you here, return to it now. For [DNS validation](/en/hosting/dns-01) or an [existing proxy](/en/hosting/existing-nginx), switch guides here. The DNS example requires access to your DNS provider’s API and an available local port 8080.

## 3. Fill in .env {#config}

This example uses bundled HTTPS. On first startup the script generates a site root key and a random backup password. All you need to prepare is the configuration file. Use any text editor. The steps below use `vi`.

1. On the server, run `cd /data/chirp && vi .env` and press `i` to enter insert mode.
2. Fill in the form below, select **Copy .env** and paste the contents into the editor.
3. Press Esc, type `:wq` and press Enter to save.

<DeploymentPicker />

Enter just the hostname, such as `voice.example.org`. Compose derives `https://voice.example.org` from it. The media IP must be reachable from outside your network. Check DNS, cloud security groups and your firewall.

## 4. Pull the images and start the site {#start}

This pulls the enabled services and checks the Chirp image digest. For this setup you should see the Chirp version, LiveKit `v1.14.1` and the SWAG image for HTTPS. The root Compose file defaults to `latest`, so the example pins a specific version.

<<< @/.vitepress/snippets/pull.sh

**Wait for the final version line.** Look for `2027.1.1.B1-beta`, `"protocol":6`, `"schema":102` and `chirp-room-security-v1`.

No version line? Stop here. Check `.env`, the [image tag and digest](https://hub.docker.com/r/youzifeile/chirp-server/tags) and the [GitHub releases](https://github.com/YouZiFeiLe/Chirp/releases). The image and the release can appear on different days. If the image is unavailable or the digest differs, don’t switch to `latest` or bypass the check.

<<< @/.vitepress/snippets/start.sh

Wait for `app`, `livekit` and `nginx` to show `healthy`. In the last step, Compose waits up to 600 seconds for the services to be ready. **If you see 请立即备份 (back up now), go straight to step 5.** Even a failed or timed-out startup can leave an initialized site. Check for the backup before [troubleshooting startup](/en/hosting/troubleshooting#startup).

## 5. Store the root key backup offline {#backup}

The site root key signs the online certificate. You’ll need it next year to renew. Both files start out on the same host. Anyone with both can use the key. Record the two checksums **on the server** first. If you see `.initializing`, follow [interrupted setup](/en/hosting/maintenance#interrupted) before proceeding.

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

Transfer `server-root.chirproot` and `root-password.txt` from `/data/chirp/root-backup/` to a trusted computer through your existing secure management channel. Only root can access this directory. An ordinary SFTP login won’t work.

::: details I normally sign in as a regular user and use sudo. How can I get the files?
This example assumes you’ve verified the SSH host key and your account **already has permission** to read both files with `sudo -n`. On **your own Mac or Linux computer**, replace `admin@voice.example.org` with your usual SSH account and host or an SSH alias. Make sure your home directory isn’t synced to the cloud.

<<< @/.vitepress/snippets/fetch-backup.sh

The command creates a private folder at `~/chirp-handoff/` and stops if it already exists. If a previous transfer failed, keep the server originals. Check that the local folder contains only that attempt’s files, then rename it in place, keeping it private, and try again. Once verified, clean up the partial copies too.

If sudo requires an interactive password, use an existing administrator file transfer tool. Don’t enable remote root login, relax permissions or put a password in a command.
:::
1. **Compare both SHA-256 checksums** with the server’s output. The example prints them. To check manually, use `sha256sum` on Linux or `shasum -a 256` on macOS. If a transfer fails or a checksum differs, keep the originals on the server and investigate before retrying.
2. **Store them separately.** Keep the encrypted file on offline media and the password in a separate vault. Make sure you can retrieve each one.
3. **Only after verification**, manually remove the two temporary files and the empty `root-backup` directory from the server. Remove temporary copies on the computer too. Keep `data/keys`. Check whether any snapshots contain both files.

Back in the **root shell on the server**, record the generation, expiry date and delegation digest somewhere off the server. A new site starts at generation 1. Set a calendar reminder for a month before expiry.

```sh
cd /data/chirp && openssl x509 -inform DER -in data/keys/1/online.der -noout -dates
cd /data/chirp && sha384sum data/keys/1/delegation.cose
```

**Check the public endpoint before sharing an invite.** With your own Nginx, [check the two services](/en/hosting/existing-nginx#ready) and finish the proxy setup. If bundled HTTPS isn’t ready, follow the checks for [HTTP-01](/en/hosting/http-01#renew) or [DNS-01](/en/hosting/dns-01#ready). When all three bundled services are healthy, continue with step 6.

## 6. Get an invite and activate your admin account {#next}

```sh
cd /data/chirp &&
  docker compose exec app /usr/local/bin/chirp invite
```

The first line is the connection code, followed by a QR code. Use it yourself first. Save a copy as a record of your site identity. [Check the public endpoint, register and approve your first account](/en/hosting/verification). Once you can sign in as the administrator, share the same invite with friends.

::: tip Why renew a certificate each year?
Automatic renewal covers the HTTPS certificate for your domain. Chirp uses a separate online certificate so devices can recognize your site. You’ll need the root backup to sign its replacement. [Bookmark the annual renewal commands](/en/hosting/renewal)
:::

See the [network and command reference](/en/hosting/operations) or [build from source](/en/hosting/manual#build) for other setups.
