---
createdAt: '2026-12-31T19:01:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Initialize a new site offline on a trusted Linux machine so only online data touches the server, or build the server image directly from the pinned Beta commit."
---

<script setup>
import SiteHandoff from '../../.vitepress/theme/components/SiteHandoff.vue'
</script>

# Offline initialization and source builds

If you just want to get a site running and call friends quickly, the [quick setup](/en/hosting/) initializes everything on the server for you. The two advanced options below address stricter trust requirements:

- [Initialize on a trusted computer](#offline) so the site root backup and password never touch the server.
- [Build the image yourself](#build) so you know the exact commit running in production.

Both walkthroughs start from an **empty new site**. For an existing deployment, see [upgrades and moves](/en/hosting/maintenance).

## Security option for a trusted computer {#offline}

You’ll need a trusted Linux x86_64 machine, a private removable drive that supports Unix permissions and reliable file/directory sync, and your deployment server. Both examples assume local Docker, standard user mapping and root shells on both machines.

<SiteHandoff />

**This isolates initial issuance.** Although the server receives only online data, it still holds the online private key and LiveKit credentials while running. Next year’s renewal will require the root backup and password again—and because the [renewal tool](/en/hosting/renewal#rotate) runs on the original deployment host against the stopped `app` container, an offline computer holding only initial artifacts lacks current site state and cannot renew on its own.

### 1. Prepare only the configuration and images on the server {#prepare}

On the server, [download the three deployment files](/en/hosting/#files) and save `.env` for your chosen entry point. Complete the [HTTP-01](/en/hosting/http-01) or [DNS-01](/en/hosting/dns-01) prerequisites if using bundled HTTPS, or configure two services for an [existing Nginx](/en/hosting/existing-nginx#start).

**Stop as soon as the images are pulled and verified—do not run `sh deploy/start.sh`.** Without your offline data in place, running the startup script would initialize a completely separate site. Note the exact public origin (such as `https://voice.example.org`, including any nonstandard port).

### 2. Create the site on the trusted computer {#create}

Confirm you meet the [machine, drive and shell requirements](#offline) and that both hosts have GNU tar. Before going offline, check that the trusted machine has Python 3 with SQLite support for STRICT tables and WAL in case you ever need to inspect an interrupted run. Pull and verify the same image on the trusted machine; once the final line includes both `2027.1.1.B1-beta` and `"schema":102`, you can disconnect from the network.

<<< @/.vitepress/snippets/offline-image.sh

Mount the private drive at `/mnt/chirp-offline`. Edit only the value after `origin=`—keep the safeguard check against the example hostname intact—using the exact origin from step 1 with no path, query string or trailing slash, and confirm both clocks are accurate. The script creates `/root/chirp-first` and `site/` on the drive, aborting if either directory already exists.

<<< @/.vitepress/snippets/offline-init.sh

Enter the same strong password twice when prompted. Length is measured in UTF-8 **bytes** (16 to 1,024 bytes), and input is hidden; keep the password out of `.env`, command arguments and shell history.

Wait for the temporary container to exit, and **leave the drive mounted for now**:

- **You saw `Initialized` and `OK`** — Verify `site/server-root.chirproot` is written to the drive, make a protected offline copy and **store the password separately**.
- **Initialization exited early** — Leave both directories untouched and check how far setup progressed before taking any further action.

::: details Did setup create a site before it stopped?
Verify mounts and paths first—a database query error by itself never proves a site is empty.

1. For an unused new site where you are certain the run stopped before opening the database (for instance, mismatched passwords), inspect `/root/chirp-first/data/` and `site/` on the drive. Only if both contain zero site artifacts may you move the newly created `/root/chirp-first/` and `site/` aside to private storage and restart [step 2](#create).
2. If a database exists or you aren’t certain how far it got, do not run `init` again. On the trusted machine, run the [read-only database check](/en/hosting/maintenance#readonly-db-check) with `cd /root/chirp-first` instead of `cd /data/chirp`. If generation 1 is recorded, verify the origin, root backup, online files and media credentials before proceeding; if no site record is present, follow the [interrupted setup check](/en/hosting/maintenance#interrupted). Because offline setup has no automatic staging directory, keep the files in both locations intact.
:::

Confirm nothing still holds open handles on the drive, leave its directory and unmount cleanly before unplugging. Proceed to step 3 only after confirming the site was created cleanly.

```sh
umount /mnt/chirp-offline
```

### 3. Transfer only the online data {#transfer}

Package the online data on the trusted machine and record the SHA-256 digest to verify on the server.

<<< @/.vitepress/snippets/offline-bundle.sh

Copy `/root/chirp-first/site-data.tar` from the trusted machine to `/root/site-data.tar` on the server over an authenticated, encrypted channel—stop and inspect if that target file already exists. You do not need to enable remote root SSH login.

::: details My SSH account can’t write to /root
1. Sign in to the server with your regular admin account and run `mkdir -m 700 "$HOME/chirp-transfer"`. If the directory already exists, inspect it first so you don’t overwrite anything.
2. From the trusted computer, send the archive into that private directory over a host-verified SSH connection (replace the username and hostname below):

```sh
scp -o StrictHostKeyChecking=yes /root/chirp-first/site-data.tar \
  admin@voice.example.org:chirp-transfer/site-data.tar
```

3. Back in the regular account’s shell on the server, use your existing `sudo` privileges to install the archive at `/root/site-data.tar` and hash it:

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

Compare the digest character-for-character against the trusted machine’s output. Once it matches, delete the temporary copy from the regular account; if anything fails or mismatches, keep the original and investigate.
:::

Back in the server’s root shell, tighten permissions and verify the digest again:

```sh
chmod 600 /root/site-data.tar
sha256sum /root/site-data.tar
```

Extract into the empty deployment directory only when you have a **trusted archive, matching digests and the exact origin and port used during signing**. Confirm there are no conflicting projects, leftover containers or volumes, pause other deployments and ensure `flock` is installed. The block below holds the deployment lock from extraction through startup, launches your prepared images and prints the invite and QR code.

<<< @/.vitepress/snippets/offline-up.sh

If extraction succeeded but startup timed out, **do not extract or initialize again**. Inspect `docker compose ps -a` in `/data/chirp` and [check the logs](/en/hosting/troubleshooting#startup); once data and configuration check out with no concurrent deployments or interruption markers, [start the restored services](/en/hosting/maintenance#start-restored) in the original directory and [fetch the invite](/en/hosting/verification#invite).

Record `sid`, `root` and the full origin from the first invite off the server alongside the [generation 1 delegation digest and expiry](/en/hosting/renewal#dates). Because UID 65532 wrote the root backup, prepare a controlled root-owned `0600` copy when you run the renewal tool next year while leaving the original offline.

If you use an existing Nginx, [configure the proxy](/en/hosting/existing-nginx#proxy) next; then [verify the public endpoint and activate the first administrator](/en/hosting/verification#compare-discovery). Finally, take a [full backup](/en/hosting/maintenance#backup-and-check) and clean up temporary copies on both machines—remember that the transfer archive contains a private key and should be handled accordingly.

## Build from the Beta commit {#build}

Start in a clean directory with Git, Docker and Buildx available, plus network access to GitHub, Go modules, base images and Alpine package repositories. Keep all site data, offline media and passwords outside the build context.

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-beta-src &&
  cd chirp-beta-src &&
  git switch --detach 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7 &&
  git status --short &&
  docker buildx version
```

Confirm the checkout succeeded and `git status --short` produces no output. The [Dockerfile](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile) runs the short Go tests and `go vet`, and the command below passes `VERSION` as a build argument—without it, the binary reports `0.14.0-dev` regardless of the image tag.

<<< @/.vitepress/snippets/build-app.sh

Record both the resulting image ID and commit hash. If you built on another host, move the image with `docker image save` and `docker image load` and confirm the IDs match on both sides. A locally built image has its own digest, so the published image’s digest check does not apply.

### Use the quick setup with your own image {#local-image}

1. [Download the three deployment files](/en/hosting/#files) on the server, generate `.env` as usual and replace `CHIRP_IMAGE` with `CHIRP_IMAGE=chirp-local:2027.1.1.B1-beta`.
2. In `/data/chirp`, run `docker compose config --images` to verify your local image, LiveKit and any HTTPS service, then confirm the ID with <code v-pre>docker image inspect -f '{{.Id}}' chirp-local:2027.1.1.B1-beta</code>.
3. Skip the prebuilt pull commands. Once you’ve confirmed this is a fresh site and the local image is present on the host, run `sh deploy/start.sh`—it pulls only missing images and initializes the site on the server. [Take the root backup offline](/en/hosting/#backup) immediately afterward.

### Why is there another Compose file? {#source-compose}

[`deploy/compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.yaml) is designed for custom builds, standalone LiveKit tuning and an external reverse proxy. Both Compose files default to the project name `chirp`, so pick one per host unless you intentionally isolate them.

::: details Use the source configuration under deploy
**Pick one deployment layout—skip this if you already used the previous option.** Working as root on the deployment server with a clean checkout of the same commit (plus Compose, Buildx, Python 3 and `flock`), start at the repository root. The launcher below rebuilds the app locally and initializes on this host rather than reusing the image built above; stop and inspect if config files already exist. Site data lives under `deploy/data/` inside this working tree, so back it up regularly and never delete or reset the checkout to upgrade.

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

Verify every command succeeded and that you are now inside `deploy/`. Set `CHIRP_PUBLIC_ORIGIN` in `.env` to your permanent full HTTPS address, and **never put the public media IP in `CHIRP_HTTP_PUBLISH_IP`**. Leave it as `127.0.0.1` for Nginx on the same host; for a remote proxy, bind only a protected private address and restrict plaintext TCP 18115 to that proxy (see [choosing the right upstream](/en/hosting/existing-nginx#upstream)).

Put the media host’s public IPv4 address in `rtc.node_ip` inside `livekit.yaml`, keep `bind_addresses` at `0.0.0.0` and verify external reachability on UDP 7882. Ensure UID 65532 can read the config and start the stack:

```sh
chown 65532:65532 livekit.yaml &&
  chmod 600 livekit.yaml .env &&
  docker compose config -q && sh start.sh
```

In this layout, `start.sh` invokes `docker compose build app` with the Dockerfile’s default version argument, mounts a separate `attachments` volume and omits the quick setup’s LiveKit health check.

**For every subsequent shutdown, handoff, backup and verification command—including every `cd /data/chirp` inside scripts—substitute the absolute path to this server’s `deploy/` directory.**

[Verify, separate and store the root backup](/en/hosting/#backup), then delete the handoff files and empty `deploy/root-backup/` directory from the server. Return here afterward to [configure your external proxy](/en/hosting/existing-nginx#proxy) and [generate an invite](/en/hosting/verification#invite).

When backing up, run from this host’s `deploy/` directory and update the `tar` file list in the [backup script](/en/hosting/maintenance#backup-and-check) to `.env compose.yaml start.sh site.sh livekit.yaml data`. Archive your images, proxy configuration and source commit separately.
:::
