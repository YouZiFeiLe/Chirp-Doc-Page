---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:27:24+08:00'
description: "Upgrade the December source preview to Beta, back up the site, check a SQLite copy and decide whether a move or interrupted setup can resume."
---

# Upgrade, back up or move a site

[Upgrade to Beta](#upgrade) · [Back up](#backup-and-check) · [Interrupted setup](#interrupted) · [Move or restore](#restore)

**After a power loss, a missing disk or a change to your invite, pause before restarting.** Isolate the public endpoint, pause deployments and stop `app` and any other writers. Keep the entire directory, including the database’s `-wal` file. Locate the original data first. An empty mount point can look just like a fresh server.

## Upgrade the December preview to Beta {#upgrade}

These steps are for a site you manage by hand using the **top-level Compose file** on GitHub. The example uses `/data/chirp`. With `deploy/compose.yaml`, [build the new image from source](/en/hosting/manual#build) and adapt the same backup and acceptance checks to the actual mounts. For automated releases, update the configuration at its source so the next deployment keeps your changes.

The [December 24 preview](/en/changelog/2026-12-24-v6-room-security) and Beta both use protocol `6`, `chirp-room-security-v1` and schema `102`. The December gateway didn’t pass the client type to LiveKit. Some intermediate builds reject newer client types. **Upgrade the server and LiveKit first, then test before asking people to update.** This procedure doesn’t support schema `101`. Leave the stored schema number alone.

### 1. Record the current site and stop writes {#stop}

[Check the containers and mounts](/en/hosting/verification#mounts) to make sure you’re working on the right site. Record the image IDs, address, site ID, root fingerprint and issuance history. Use a clean root shell with local Docker. These steps assume the `chirp` project and a single `compose.yaml`. Check for exported `DOCKER_*`, `COMPOSE_*` and `CHIRP_*` variables that could select another host, project or image.

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml ps -a &&
  docker compose -p chirp -f compose.yaml exec app /usr/local/bin/chirp version &&
  docker compose -p chirp -f compose.yaml exec app /usr/local/bin/chirp invite
```

**First check who manages the deployment.** If you find `.image.env`, locate the release system that manages the images and arrange downtime and restarts there. The manual start commands here will stop at this file.

**Upgrading? Expand the check below and record each target image name and full ID before stopping the site.** Skip this image check for a backup or move.

::: details Check the images on the current server (Linux x86-64)
Use the site’s root shell. Stop on `STOP` or any error. If you find a setup or renewal marker, preserve the directory and [check what was interrupted](#interrupted-ops).

<<< @/.vitepress/snippets/upgrade-pull.sh

This pulls the app, LiveKit and the bundled proxy if enabled. It checks the Chirp digest and reads the version in a temporary container with no site data mounted. Check for `2027.1.1.B1-beta`, all expected services and a final `OK`. **Record each target image name and full ID.** If a pull or check fails, leave the original configuration and services in place. Wait for the target image to become available. Avoid `latest`.
:::

`version` reports what the program expects. Check the actual database separately. [Start maintenance](/en/hosting/admin-console#maintenance) in the app and wait for calls, transfers and pairing to finish. Restrict the public endpoint to your admin and test devices. Maintenance alone won’t close the site to all traffic.

The next block stops only `app`. Swipe across the code on a phone to read the full commands.

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml stop app &&
  docker compose -p chirp -f compose.yaml ps -a
```

Wait for `app` to exit and check for other writers before backing up. **A routine upgrade leaves the site identity in place. Keep the root backup offline and skip initialization.**

### 2. Make and verify a backup {#backup-and-check}

Here just for a backup? [Stop writes first](#stop). Check available space with `df -h /root /data/chirp`. You’ll need GNU tar, `flock` and the original quick setup files and containers. The commands write to a private, temporary directory under `/root/chirp-backup.` followed by a random suffix.

If another deployment holds the lock, wait for it to finish. If you see `STOP`, keep the markers and [investigate the interruption](#interrupted-ops) before trying again.

<<< @/.vitepress/snippets/sites-backup.sh

Look for two `OK` lines and the directory name. [Check the original site](#readonly-db-check). Encrypt the archive `site.tar`, `image-id`, checksum list and verification records, then store them off the server with restricted access. Verify a trusted copy and rehearse a restore before disposing of temporary copies.

- The archive includes `.env`, Compose, both scripts and all of `data/`, including the database, any matching WAL, the online private key and `livekit.keys`. Copying only a live `chirp.db` or mixing files from different times can lose changes.
- **Save separately** the proxy configuration, certificates, `secrets/swag/` for bundled HTTPS, custom files and image digests. Pause other services that write those files first. Restrict access to DNS tokens and online private keys. Account for every copy of retired keys after renewal.
- `image-id` is the app’s local image ID. Keep a pullable repository name and digest for each image. For local builds, use `docker image save` and restore with `docker image load`. Check the loaded ID against your records and the image selected by `docker compose -p chirp -f compose.yaml config --images`.
- Store `server-root.chirproot` and its password separately. They restore signing capability alone. A member’s `.chirpkey` helps with [personal account recovery](/en/guide/devices#recover). Logs and temporary attachments cannot reconstruct chat history.

#### Inspect the database read-only {#readonly-db-check}

The command copies the database and any WAL and checks integrity and foreign keys on the temporary copy. Use Python 3 with SQLite support for STRICT tables and WAL. Choose a trusted local temporary directory with space for the copy. Stop and investigate symlinks, a rollback journal or active writers first.

::: details Show the inspection command
<<< @/.vitepress/snippets/check-db.sh
:::

Look for `schema 102` and your site record. URL-decode the invite’s `origin` before comparing the address. Compare `sid` and `root` exactly. Check `generation` and the current `delegation.cose` SHA-384 against off-server records. Only the current generation under `data/keys/` should have `online.key`. A clean database check cannot establish issuance history.

**The database can pass these checks even if issuance stopped partway through.** A `NOTICE` means you should keep the site offline and preserve the entire directory, including the markers. For `.initializing`, [check the first setup](#interrupted). For `.renew-incomplete`, [check the last renewal](/en/hosting/renewal#interrupted). Don’t rely on this directory as a working backup yet.

**Just making a backup?** Verify the records and check for markers and other writers. If all is clear, start the original site as shown below and [test before reopening](#reopen). For a move or renewal, leave the site stopped.

::: details Restart the original containers
Make sure the original containers, mounts and configuration are intact. This won’t create missing containers. If you see `STOP · .deploy.lock`, wait for the other task to finish. For interruption markers, [check the instructions above](#readonly-db-check).

<<< @/.vitepress/snippets/backup-start.sh
:::

**Renewing?** Keep the site stopped. If you’re unsure of the outcome, [check whether the change took effect](/en/hosting/renewal#interrupted).

- **Original containers, renewal hasn’t started** — Continue with the [renewal tool](/en/hosting/renewal#rotate) or the [manual command](/en/hosting/renewal#manual), whichever you started with.
- **Original containers, database switched to the new generation and old private key removed** — Check and [back up the new generation](/en/hosting/renewal#restart). Once you have that backup, [start the original containers](/en/hosting/renewal#resume).
- **Some or all original containers missing.** Go to [isolated recovery](#missing). If the restore is complete and verified, the database has switched and the old private key is gone, [check the new generation](#after-issuance).

### 3. Update two image references {#images}

The change to the [top-level Compose file](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) between these two versions is the LiveKit image. Preserve your hostname, IP, mounts and certificates. Edit these two entries.

| File | Updated setting |
| --- | --- |
| `.env` | `CHIRP_IMAGE=docker.io/youzifeile/chirp-server:2027.1.1.B1-beta` |
| `livekit` in `compose.yaml` | `image: docker.io/livekit/livekit-server:v1.14.1` |

The next check uses the local images so you won’t need the registry while the site is down. Verify the Chirp digest and version. Compare every target image name and ID with the list you recorded earlier. **Continue only if they all match and the last line says `OK`.**

<<< @/.vitepress/snippets/upgrade-check.sh

If the check fails and you haven’t run `up` yet, you can restore the original `.env` and `compose.yaml`. Confirm all original containers and mounts are intact, no markers are present and renewal hasn’t started. [Restart and test the original containers as after a backup](#readonly-db-check).

If you replaced an individually mounted file like `livekit.keys`, add `--force-recreate` after `up` so both containers reload the mount. Keep the old and new copies from serving at the same time.

<<< @/.vitepress/snippets/upgrade-up.sh

### 4. Test and reopen {#reopen}

1. When the services are ready, check the [versions, mounts and public manifest](/en/hosting/verification#compare-discovery). [Get the invite again](/en/hosting/verification#invite). It should be identical. A proxy using a container name must resolve its new address.
2. Sign back in on the original admin device. [Gateway startup](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go) clears previous logins, unclaimed pairing data and active transfers. Registered devices remain on the account.
3. **End maintenance manually** if it’s active. [Test a call and file transfer with two accounts](/en/hosting/verification#first-room) before restoring public access and resuming deployments.

If the update fails, check `docker compose -p chirp -f compose.yaml ps -a` and the [startup logs](/en/hosting/troubleshooting#logs). Restore an earlier image and configuration only if they still support the current database, keys and clients. Keep new authorizations and revocations intact.

## Interrupted setup or renewal {#interrupted-ops}

### Setup stopped the first time {#interrupted}

The [setup script](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh) writes into `.initializing/` and moves the files in stages. Even if startup failed, the backup may already be in place.

| File | Temporary location | Final location |
| --- | --- | --- |
| Random password | `.initializing/root-password.txt`, then the staging `backup/` directory | `root-backup/root-password.txt` |
| Root backup | `.initializing/backup/server-root.chirproot` | `root-backup/server-root.chirproot` |
| Database and keys | `.initializing/data/` | `data/`, moved last |

Use `docker ps --no-trunc` to confirm that the one-off setup container has exited. Preserve all these directories and secure the root backup and password. If the database is still in staging, change `cd /data/chirp` to `cd /data/chirp/.initializing` in the [read-only check](#readonly-db-check) so it inspects both the database and the matching keys.

- **Generation 1 exists.** Treat setup as committed. Match the database, root backup, online keys, media credentials and permissions to this site before moving anything. If staging and final paths each have data, stop and identify both sets. Avoid overwrites. Don’t run `init` again. Once you have verified a single setup attempt, put the handoff files in place first. The handoff directory and the two files should belong to root with modes `0700` and `0600` respectively. Then move the whole staged `data/` directory only if its final path doesn’t exist. If an empty directory is in the way, first verify it is empty, not a mount or symlink, and remove only the empty directory with `rmdir`. Moving into an existing directory can leave you with `data/data/`.
  1. Account for everything left in `.initializing/`, then move it to a private location outside the deployment. Even an empty staging directory blocks the launcher.
  2. [Secure the root backup](/en/hosting/#backup). If logs have no directory yet, run `install -d -m 0700 -o 65532 -g 65532 log` in the deployment directory.
  3. Keep the endpoint isolated and [start the site](#start-restored). For a fresh site, [get an invite and activate the first admin](/en/hosting/verification#invite).
- **No instance record.** Check mounts first. Only start over in a fresh directory after proving this was an unused site and isolating everything from the attempt. For an existing site, [look for a consistent copy](#restore).

[Manual setup](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) reads and checks the password before opening the database. It writes the root backup and media credentials before the instance transaction commits. A single file on disk cannot tell you whether setup finished.

### Annual renewal stopped partway through {#rotate-online-key}

Stay offline. Check whether the database already selected the new generation, then compare the directories and issuance records. [Find your next step by stage](/en/hosting/renewal#interrupted) or read the [normal renewal procedure](/en/hosting/renewal).

## Move or restore the site {#restore}

**Planned move.** Notify members and pause deployments and automatic restarts. Verify the mounts, [stop `app` on the old server](#stop) and stop all other writers. Then [make and verify a final backup](#backup-and-check). Skip the restart for routine backups. Keep the original site offline so the same identity can’t accept writes on two servers.

**Recovering after a failure?** Isolate the old server and make sure it can’t restart automatically. Preserve the damaged site and locate the last verified backup and off-server issuance records.

On an isolated destination with no public access, check the source and checksums. Unpack into a new private directory, leaving the original untouched.

::: details Rehearse extraction on an isolated Linux host
As root, enter the trusted, decrypted backup directory and run this block. You’ll also need a `log/` directory for the real restore.

```sh
(
  set -eu
  umask 077
  sha256sum -c SHA256SUMS
  work=$(mktemp -d /root/chirp-restore.XXXXXXXX)
  tar --numeric-owner -xpf site.tar -C "$work"
  printf '%s\n' "$work"
)
```

Use the printed directory in place of `/data/chirp` in the read-only check. Keep production clients away and leave signing disabled during the rehearsal.
:::

### Why a readable backup may be too old {#three-histories}

You made a backup on Monday, revoked a lost phone on Tuesday and lost a disk on Wednesday. Monday’s database can pass every integrity check and still allow that phone to sign in. Verify three independent histories before serving the original site.

The read-only script checks the instance and current delegation only. For a planned move, compare checksums of the latest stopped source database and any matching WAL with their copies. After a disaster, compare with independent records of the latest known state.

| What to verify | What to compare |
| --- | --- |
| [Online certificates](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) | Compare issuance records, generation and every delegation digest. If the original site may have issued generation 5, never issue another 5 from a generation 4 backup |
| [Who can sign in](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) | For each remaining account, compare `members.revision`, account root, activation, admin and ban status, devices, public keys and revocations. Across the whole site, compare pending requests and the complete set of digests in [`retired_identifiers`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/schema.sql). Those digests no longer link to accounts. Equal counts can hide differences |
| [Friend verification history](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/trust_store.go) | Compare `account_sync.version` and the entire `sealed` ciphertext per account. A recovery file has no sync progress. An older device may never have seen later changes |

**If all three match**, restore the database, settings, keys and proxy files to the deployment directory. Keep the original public HTTPS address. If the IP changed, update DNS and the media address. Restore ownership and permissions and [prepare the log directory](/en/hosting/operations#paths). Both `app` and LiveKit must read the same `livekit.keys`.

**If history is incomplete or the same version has conflicting contents**, stay isolated and look for a newer consistent copy. If you cannot establish the old site’s state, [start a separate site](/en/hosting/) at a new address. Invite, approve and verify people again. Devices that already trust the old site will reject a different identity at the same host and port.

### If some or all containers are missing {#missing}

**Only the log directory is missing?** If all containers and site data are intact, check for missing mounts, disks and symlinks. If necessary, [create the log directory](#start-restored). Run only that directory command, then [recheck the original site](/en/hosting/renewal#inventory).

If part of the stack is missing, preserve the remaining containers. `start` won’t create missing services and the renewal command below refuses a project with any containers. Don’t delete the remaining ones to pass a check.

1. Isolate the original host, pause deployments and stop all writes. The standard backup script checks both `app` and `livekit`. If either is missing, independently snapshot the settings, database and sidecars, keys and mounts at the same point in time. Locate any missing originals.
2. [Check the backup and all three histories](#three-histories). Keep the site offline if you can’t establish which copy is current.
3. Restore a complete copy on **a separate, isolated host** without containers for this project. Keep the original offline and work only on the restored copy.

### When the original containers are gone {#without-container}

Check the full issuance and recovery history first. For `.initializing`, follow [interrupted setup](#interrupted). For `.renew-incomplete`, unexpected key directories or old private keys, [check the last rotation](/en/hosting/renewal#interrupted). Preserve all evidence. Resolve the interruption before starting or signing.

On **the restored host that will sign the certificate**, run `date -u` and compare it with a trusted UTC clock. Correct any drift before [checking the expiry date](/en/hosting/renewal#dates). **If the certificate is valid and all files are present, skip signing and [start the site](#start-restored).** An expired site needs renewal first. With all original containers still present, follow [offline renewal](/en/hosting/renewal#unavailable). Without it, neither `docker compose -p chirp -f compose.yaml start` nor the normal renewal helper can work.

::: details Verified Beta restores that need a new certificate
Use this only for a complete `2027.1.1.B1-beta` quick setup. Isolate the original host. Make sure no containers or other processes use the restored files. Keep a trusted, unmodified backup and work on a restored copy under `/data/chirp`. Verify the identity, root backup and issuance history. The next generation must exceed every generation that might have escaped. The command cannot skip ahead.

Have the verified Beta image available locally. Check that `docker compose -p chirp -f compose.yaml ps -aq` prints nothing. Mount a separate drive at `/mnt/offline` and give UID 65532 read-only access to a controlled temporary copy of `server-root.chirproot`. Keep the original offline. This block checks the image digest and uses the local image ID to sign once, without the original container. Enter the password only on a trusted host.

If you see `STOP · .deploy.lock`, wait for the other task to finish. [Check whether it already issued the certificate](/en/hosting/renewal#interrupted) before considering a retry.

<<< @/.vitepress/snippets/rotate-restore.sh
:::

#### Check the new generation {#after-issuance}

Unmount the medium after exit. [Check the database](#readonly-db-check) for exactly one generation increase. Only the current generation should hold `online.key`. Verify and record the delegation digest and dates. If anything failed, [check the commit status first](/en/hosting/renewal#interrupted). On success, while still offline, save a new backup of `.env`, Compose, scripts, all of `data/` and image records. Use a separate snapshot or manual archive because the earlier backup script needs an existing container.


### Start in isolation {#start-restored}

Work in the **restore directory on the isolated destination**. Check mounts, permissions, images and ports. If the quick setup is missing `log/`, run `install -d -m 0700 -o 65532 -g 65532 log` there. Have all matching images ready and run the next block in the same directory.

If you see `STOP · .deploy.lock`, wait for the other task to finish. For an interruption marker, stay isolated and [check what happened](#interrupted-ops).

<<< @/.vitepress/snippets/restore-up.sh

For a restored site, [test before reopening](#reopen). Only one instance should serve traffic.
