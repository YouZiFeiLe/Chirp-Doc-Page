---
createdAt: '2026-12-31T19:01:00+08:00'
updatedAt: '2027-01-01T02:17:33+08:00'
description: "Initialize a new site on a trusted computer, transfer only the online data, or build a server image from the exact Beta commit."
---

<script setup>
import SiteHandoff from '../../.vitepress/theme/components/SiteHandoff.vue'
</script>

# Offline initialization and source builds

For a first call with friends, the [quick setup](/en/hosting/) can initialize everything on the server. These two options serve different needs.

- [Initialize on a trusted computer](#offline) to keep the root backup and password under your control from the start.
- [Build the image yourself](#build) to know exactly which commit you’re running.

Both examples assume an **empty new site**. If you already have one, see [upgrades and moves](/en/hosting/maintenance).

## Security option for a trusted computer {#offline}

Use a trusted Linux x86_64 computer, a private removable drive that supports Unix permissions and file and directory synchronization, and your deployment server. Both machines use local Docker with standard user mapping and root shells.

<SiteHandoff />

**This covers initial issuance.** The server receives only the online data, which still includes the online private key and LiveKit credentials. Next year, you’ll need the root backup and its password again. The [renewal tool](/en/hosting/renewal#rotate) runs on the original deployment host and checks the stopped `app` container. A computer with only the initial data lacks the current site state and can’t renew from that copy.

### 1. Prepare only the configuration and images on the server {#prepare}

[Download the three files](/en/hosting/#files) and save the `.env` for your setup. For bundled HTTPS, follow the preparations for [HTTP-01](/en/hosting/http-01) or [DNS-01](/en/hosting/dns-01). With [existing Nginx](/en/hosting/existing-nginx#start), you need just two services.

**Stop after pulling and verifying the images.** Running `sh deploy/start.sh` in an empty installation would create a different site. Record the complete public address such as `https://voice.example.org`, including a nonstandard port if needed.

### 2. Create the site on the trusted computer {#create}

Check the [computer, drive and shell requirements](#offline) and make sure both machines have GNU tar. Before going offline, check that the trusted computer has Python 3 with SQLite support for STRICT tables and WAL. You may need it to check progress after an interruption. On that computer, pull and check the same image. Once the last line shows `2027.1.1.B1-beta` and `"schema":102`, you can disconnect from the network.

<<< @/.vitepress/snippets/offline-image.sh

Mount the private drive at `/mnt/chirp-offline`. Edit only the value after `origin=`. Keep the later check against the example address. Use the exact address from step 1 with no path, query or trailing slash. Check both clocks. The command stops if `/root/chirp-first` or the drive’s `site/` directory already exists.

<<< @/.vitepress/snippets/offline-init.sh

Enter the same strong password twice at the prompts. The limit is 16 to 1024 UTF-8 **bytes**. The terminal won’t echo the password. Keep it out of `.env`, command arguments and shell history.

Wait for the temporary container to exit. **Keep the drive connected for now.**

- **You saw `Initialized` and `OK`.** Check for `site/server-root.chirproot` on the drive. Make a protected offline copy and **store the password separately**.
- **Setup stopped early.** Keep both directories and check how far setup got before continuing.

::: details Did setup create a site before it stopped?
Check the mounts and paths first. A database error alone can’t tell you the site is empty.

1. For an unused new site, if you’re certain the command stopped before opening the database (for example, the passwords didn’t match), check `/root/chirp-first/data/` and `site/` on the drive. Only if both contain no site material, move the newly created `/root/chirp-first/` and `site/` to private locations and repeat [step 2](#create).
2. If a database exists or you’re unsure what happened, don’t repeat `init`. On the trusted computer, [inspect the database read-only](/en/hosting/maintenance#readonly-db-check). Replace `cd /data/chirp` with `cd /root/chirp-first`. If generation 1 exists, verify the address, root backup, online files and media credentials before continuing. If you find no site record, [check the interrupted setup](/en/hosting/maintenance#interrupted). This procedure has no automatic staging directory. Preserve the files in both locations.
:::

Check that nothing is using the drive, leave its directory and unmount it before disconnecting. Continue to step 3 only if you’ve confirmed the site was created.

```sh
umount /mnt/chirp-offline
```

### 3. Transfer only the online data {#transfer}

Make the archive on the trusted computer and record the SHA-256 for comparison on the server.

<<< @/.vitepress/snippets/offline-bundle.sh

Use an authenticated, encrypted channel to transfer `/root/chirp-first/site-data.tar` from the trusted computer to `/root/site-data.tar` on the server. Stop if that path is occupied. You can leave remote root login disabled.

::: details My SSH account can’t write to /root
1. Sign in to the server with your usual admin account. Run `mkdir -m 700 "$HOME/chirp-transfer"`. If the folder exists, check what it contains before continuing.
2. On the trusted computer, copy the archive to that private folder over a verified SSH connection. Replace the account and hostname below.

```sh
scp -o StrictHostKeyChecking=yes /root/chirp-first/site-data.tar \
  admin@voice.example.org:chirp-transfer/site-data.tar
```

3. In the regular account’s terminal on the server, use your existing sudo privileges to install the archive.

```sh
(
  set -eu
  cd "$HOME/chirp-transfer"
  test -f site-data.tar && test ! -L site-data.tar || exit 1
  test -s site-data.tar
  sudo test ! -e /root/site-data.tar
  sudo test ! -L /root/site-data.tar
  sudo install -o root -g root -m 0600 site-data.tar /root/site-data.tar
  sudo sha256sum /root/site-data.tar
)
```

Compare the checksum with the one on the trusted computer. After a match, remove the temporary copy from the regular account. If anything fails or differs, keep the original and investigate.
:::

Back in the server’s root shell, restrict access and check the digest again.

```sh
chmod 600 /root/site-data.tar
sha256sum /root/site-data.tar
```

Proceed only with a **trusted archive, matching digests and the exact address and port used for signing**. Check the empty deployment for conflicting projects, containers or volumes. Pause other deployments and make sure `flock` is available. The next block holds the deployment lock from extraction through startup. It starts the images you prepared and prints an invite and QR code.

<<< @/.vitepress/snippets/offline-up.sh

If extraction finished but startup timed out, **don’t extract or initialize again**. Check `docker compose ps -a` in `/data/chirp` and [read the logs](/en/hosting/troubleshooting#startup). Verify the data and configuration. If there are no concurrent deployments or interruption markers, [run just the startup block](/en/hosting/maintenance#start-restored) in the original directory and [get the invite](/en/hosting/verification#invite).

Record the invite’s `sid`, `root` and full address off the server with the [generation 1 delegation digest and expiry](/en/hosting/renewal#dates). UID 65532 created the root file. For the renewal tool, prepare a controlled copy owned by root with mode `0600` and keep the original offline.

With existing Nginx, [configure your proxy](/en/hosting/existing-nginx#proxy) next. [Check the public endpoint and activate the first admin](/en/hosting/verification#compare-discovery). Make a [full backup](/en/hosting/maintenance#backup-and-check) and account for temporary copies on both machines. The transfer archive contains a private key.

## Build from the Beta commit {#build}

Start in a clean directory with Git, Docker and Buildx. Allow access to GitHub, Go modules, base images and Alpine packages. Keep all site data, offline media and passwords outside the build context.

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-beta-src &&
  cd chirp-beta-src &&
  git switch --detach 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7 &&
  git status --short &&
  docker buildx version
```

Check that the switch succeeded and `git status --short` is empty. The [Dockerfile](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile) runs the short Go tests and `go vet`. This command passes `VERSION` as a build argument. Without it, the program reports `0.14.0-dev` even if the image tag says otherwise.

<<< @/.vitepress/snippets/build-app.sh

Keep the image ID and commit. If building elsewhere, transfer the image with `docker image save` and `docker image load` and compare the IDs. Your build has its own digest, so the published image’s digest check doesn’t apply.

### Use the quick setup with your own image {#local-image}

1. [Get the three deployment files](/en/hosting/#files) on the server. In the generated `.env`, replace the image setting with `CHIRP_IMAGE=chirp-local:2027.1.1.B1-beta`.
2. From `/data/chirp` run `docker compose config --images` and check your local image, LiveKit and any HTTPS service. Compare the image ID with <code v-pre>docker image inspect -f '{{.Id}}' chirp-local:2027.1.1.B1-beta</code>.
3. Skip the prebuilt pull commands. Verify that this is a new site and the built image is available locally. Run `sh deploy/start.sh`. It pulls missing images and initializes on the server. [Take the root backup offline](/en/hosting/#backup) immediately.

### Why is there another Compose file? {#source-compose}

[`deploy/compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.yaml) supports custom builds, separate LiveKit settings and an external proxy. Both Compose files use the project name `chirp` by default. Choose one per host unless you explicitly isolate them.

::: details Use the source configuration under deploy
**Choose one configuration. Skip this if you already used the previous one.** As root on the deployment server, use a clean full checkout of the same commit with Compose, Buildx, Python 3 and `flock` installed. Start at the repository root on this server. The launcher below rebuilds the app locally and initializes the site on this machine. Check for existing settings before proceeding. The site data will live under `deploy/data/` in this working tree. Back it up and avoid resetting or deleting the working tree to upgrade.

```sh
test "$(git rev-parse HEAD)" = 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7 &&
  changes=$(git status --porcelain) && test -z "$changes" &&
  test -f deploy/compose.yaml &&
  test ! -e deploy/.env && test ! -L deploy/.env &&
  test ! -e deploy/livekit.yaml && test ! -L deploy/livekit.yaml &&
  cd deploy &&
  cp -n .env.example .env &&
  cp -n livekit.yaml.example livekit.yaml
```

Check that all the commands succeeded and you’re in `deploy/`. In `.env`, set `CHIRP_PUBLIC_ORIGIN` to the full, long-term HTTPS address. **Keep the public media IP out of `CHIRP_HTTP_PUBLISH_IP`.** Leave it at `127.0.0.1` for Nginx running directly on the same host. For another host, bind only to a protected private address. Permit only the proxy to reach plaintext TCP 18115. [Choose the right upstream](/en/hosting/existing-nginx#upstream)

Set `rtc.node_ip` in `livekit.yaml` to the media host’s public IPv4 address and leave `bind_addresses` at `0.0.0.0`. Check that UDP 7882 is reachable from outside. UID 65532 must be able to read the file.

```sh
chown 65532:65532 livekit.yaml &&
  chmod 600 livekit.yaml .env &&
  docker compose config -q && sh start.sh
```

Here `start.sh` runs `docker compose build app` with the Dockerfile’s default version argument. This configuration uses a separate `attachments` volume and omits the quick setup’s LiveKit health check.

**Throughout the shutdown, backup, handoff and verification steps, replace `/data/chirp` with the absolute path to the server’s `deploy/` directory, including every `cd /data/chirp` inside scripts.**

[Verify and separate the backups](/en/hosting/#backup), then remove the handoff files and empty directory from the server. Here they’re in `deploy/root-backup/`. Return here after the handoff to [configure the external proxy](/en/hosting/existing-nginx#proxy), then [get an invite](/en/hosting/verification#invite).

For a backup, also change to the server’s `deploy/` directory in the [backup script](/en/hosting/maintenance#backup-and-check). Replace the `tar` file list with `.env compose.yaml start.sh site.sh livekit.yaml data`. Save the images, proxy configuration and source commit separately.
:::
