---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Upgrade a December preview site to Beta, take consistent offline backups, inspect a SQLite copy read-only, recover interrupted runs, and verify history before migrating or restoring."
---

# Upgrade, back up or move a site

[Upgrade to Beta](#upgrade) · [Back up](#backup-and-check) · [Interrupted setup](#interrupted) · [Move or restore](#restore)

**After an unexpected power loss, a missing data disk, or a sudden change to your invite link, don’t rush to restart.** Isolate the public endpoint, pause automated deployments, stop `app` and any other writers, and preserve the entire site directory—including the database’s `-wal` file—until you’ve located the original data. To a startup script, an unmounted empty directory looks indistinguishable from a brand-new server.

## Upgrade the December preview to Beta {#upgrade}

These steps cover sites managed manually with the **top-level Compose file** from GitHub, using `/data/chirp` as the example path. If you deploy with `deploy/compose.yaml` from source, [build the new image from source](/en/hosting/manual#build) and apply the same backup and verification steps to your actual mounts. For automated pipelines, make the change in your deployment source so the next release doesn’t revert it.

Both the [December 24 preview](/en/changelog/2026-12-24-v6-room-security) and Beta speak protocol `6`, `chirp-room-security-v1`, and schema `102`. However, the December gateway didn’t forward client types to LiveKit, and a few intermediate builds reject newer client types, so **upgrade the server and LiveKit first and verify everything before asking members to update their apps**. Sites still on schema `101` cannot use this path—and never hand-edit the stored schema number.

### 1. Record the current site and stop writes {#stop}

Before touching anything, check [containers and mounts](/en/hosting/verification#mounts) to confirm you’re on the right site, and record the current image IDs, address, site ID, root fingerprint, and issuance history. Use a clean root shell with local Docker (assuming the `chirp` project and one `compose.yaml`) and check for exported `DOCKER_*`, `COMPOSE_*`, or `CHIRP_*` variables that could silently redirect your commands to another host, project, or image.

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml ps -a &&
  docker compose -p chirp -f compose.yaml exec app /usr/local/bin/chirp version &&
  docker compose -p chirp -f compose.yaml exec app /usr/local/bin/chirp invite
```

**Verify who owns the deployment first.** If `.image.env` is present, an external release system manages the images—schedule downtime and restarts through that system instead, as the manual start commands on this page will intentionally stop when they detect it.

**If you’re upgrading, expand the pre-flight check below and pull the target images while the site is still online** so downtime stays brief, recording every target image name and full ID before stopping `app`. If you’re only taking a routine backup or migrating, skip this image check.

::: details Check the images on the current server (Linux x86-64)
Run this from the site’s root shell and stop on `STOP` or any error. If it uncovers a setup or renewal interruption marker, leave the directory intact and [investigate what stopped](#interrupted-ops) first.

<<< @/.vitepress/snippets/upgrade-pull.sh

This pulls the app, LiveKit, and the bundled proxy (when enabled), verifies the Chirp digest, and reads the version inside a throwaway container with no site data mounted. Confirm `2027.1.1.B1-beta`, all expected services, and a final `OK`, then **record each target image name and full ID**. If any pull or check fails, leave the running config and services untouched until the target image is available—never switch to `latest`.
:::

Keep in mind that `version` only tells you what the binary expects; you’ll check the actual database separately below. Next, [start maintenance](/en/hosting/admin-console#maintenance) in the app, wait for active calls, file transfers, and pairing to wrap up, and restrict the public endpoint to your admin and test devices (maintenance alone doesn’t block all network traffic).

The block below stops only `app` (swipe sideways on a phone to view the full commands):

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml stop app &&
  docker compose -p chirp -f compose.yaml ps -a
```

Wait until `app` exits cleanly and confirm no other writers are active before taking the backup. **A routine upgrade keeps your site identity untouched—leave the root backup offline and don’t re-run initialization.**

### 2. Make and verify a backup {#backup-and-check}

Here just for a routine backup? [Stop writes first](#stop), then run `df -h /root /data/chirp` to confirm you have room. The archive block below relies on GNU tar, `flock`, and the original quick-setup files and containers, writing into a private temporary folder under `/root/chirp-backup.` with a random suffix.

If another deployment holds the lock, wait for it to finish; if you see `STOP`, don’t force a backup or delete any markers—[investigate the interruption](#interrupted-ops) first.

<<< @/.vitepress/snippets/sites-backup.sh

Once you see two `OK` lines and the output directory path, run the [read-only site check](#readonly-db-check) next. After verification passes, encrypt `site.tar`, `image-id`, the checksum file, and your verification notes, move them off-server with tight access controls, and verify a trusted copy with a rehearsal unpack before discarding temporary files on the host.

Keep track of what this archive covers—and what you still need to save alongside it:

- The archive captures `.env`, Compose, both scripts, and all of `data/` (including the database, any matching WAL, the online private key, and `livekit.keys`). Never copy a live `chirp.db` on its own or stitch together files taken at different times.
- **Back up separately** your reverse proxy config, TLS certificates, `secrets/swag/` when using bundled HTTPS, any custom files, and all service image digests—pausing any other writers first. Keep DNS tokens and online private keys strictly access-controlled, and track down every copy of retired keys after each annual renewal.
- `image-id` records only the local ID of the app image; migrating across hosts also requires a pullable repository name and digest. For locally built images, export them with `docker image save`, import on the destination with `docker image load`, and verify the loaded ID matches both your records and `docker compose -p chirp -f compose.yaml config --images`.
- Keep `server-root.chirproot` and its unlock password stored separately offline—they restore signing capability alone, not site data. Likewise, a member’s `.chirpkey` only covers [personal account recovery](/en/guide/devices#recover), and logs or temporary attachments cannot reconstruct chat history.

#### Inspect the database read-only {#readonly-db-check}

This check copies the database and any matching WAL to a temporary location and runs SQLite integrity and foreign-key checks against the copy without touching the original. It requires Python 3 with SQLite support for STRICT tables and WAL, plus a trusted local temp directory with enough free space for the copy. Stop and investigate first if you see symlinks, a rollback journal, or active writers.

::: details Show the inspection command

<<< @/.vitepress/snippets/check-db.sh

:::

Expect `schema 102` and your site record. URL-decode the invite’s `origin` before comparing the address, compare `sid` and `root` verbatim, and verify `generation` plus the active `delegation.cose` SHA-384 against your off-server records. Under `data/keys/`, only the current generation should hold `online.key`. Remember that a clean database check alone doesn’t prove the full issuance history.

**A database can pass every integrity check even when a setup or renewal stopped halfway through.** Any `NOTICE` means you should keep the site stopped and preserve the whole directory along with its markers: `.initializing` points to [interrupted first setup](#interrupted), and `.renew-incomplete` points to [interrupted renewal](/en/hosting/renewal#interrupted). Never treat a directory with an active marker as a clean, restorable backup.

**Just taking a routine backup?** Once your records check out and there are no markers or other writers, start the original containers below and [test before reopening](#reopen). If you’re migrating or renewing, leave the site stopped.

::: details Restart the original containers
Verify that all original containers, mounts, and settings are intact—this command won’t recreate missing containers. If it prints `STOP · .deploy.lock`, wait for the other task to finish; for interruption markers, follow the [guidance above](#readonly-db-check).

<<< @/.vitepress/snippets/backup-start.sh

:::

**In the middle of a certificate renewal?** Stay offline while checking; if anything looks uncertain, [verify whether the database already switched generations](/en/hosting/renewal#interrupted), then pick your branch:

- **Original containers present, renewal hasn’t started** — Return to the [renewal tool](/en/hosting/renewal#rotate) or [manual command](/en/hosting/renewal#manual) and pick up where you left off.
- **Original containers present, database switched to the new generation, old private key removed** — Verify and [back up the new generation](/en/hosting/renewal#restart); once that backup is safe, [start the original containers](/en/hosting/renewal#resume).
- **Some or all original containers missing** — Switch to [isolated recovery](#missing). Once the restore is complete and verified, the database has switched, and the old private key is gone, continue at [check the new generation](#after-issuance).

### 3. Update two image references {#images}

Between these two releases, the only change in the [top-level Compose file](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) is the LiveKit image tag. Keep your hostname, IP, mounts, and certificates untouched and edit just these two lines:

| File | Updated setting |
| --- | --- |
| `.env` | `CHIRP_IMAGE=docker.io/youzifeile/chirp-server:2027.1.1.B1-beta` |
| `livekit` in `compose.yaml` | `image: docker.io/livekit/livekit-server:v1.14.1` |

The next check runs strictly against local images so you aren’t hitting a registry during downtime. It re-verifies the Chirp digest and version and lists each target image name and ID for comparison against the notes you took before stopping. **Proceed only when every line matches and the final line prints `OK`.**

<<< @/.vitepress/snippets/upgrade-check.sh

If the check fails and you haven’t run `up` yet, backing out is clean: restore the original `.env` and `compose.yaml`, confirm all original containers and mounts are intact with no markers and no renewal started, and [restart and test the original containers just as after a backup](#readonly-db-check).

If you also swapped out a single-file bind mount such as `livekit.keys`, add `--force-recreate` after `up` so both containers pick up the new inode. Never allow old and new instances to serve at the same time.

<<< @/.vitepress/snippets/upgrade-up.sh

### 4. Test and reopen {#reopen}

1. Wait for the services to come up, verify [versions, mounts, and the public manifest](/en/hosting/verification#compare-discovery), and [generate the invite again](/en/hosting/verification#invite)—it must match your previous invite character for character. If your proxy routes by container name, make sure it resolved the new container address.
2. Sign back in on your original admin device. [Gateway startup](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go) intentionally clears old sessions, unclaimed pairing data, and in-flight transfers, while keeping all registered devices on the account.
3. If maintenance mode is still on, **end maintenance manually**, then [test a call and file transfer with two accounts](/en/hosting/verification#first-room) before restoring public access and resuming automated deployments.

If the upgrade fails to come up, inspect `docker compose -p chirp -f compose.yaml ps -a` and the [startup logs](/en/hosting/troubleshooting#logs). Only roll back to an earlier image and configuration if they remain compatible with the current database, keys, and clients—never overwrite newer authorizations or revocations created during testing with an older database copy.

## Interrupted setup or renewal {#interrupted-ops}

### Setup stopped the first time {#interrupted}

To avoid leaving half-written state in place, the [setup script](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh) stages everything under `.initializing/` and moves files into place in two steps—so even after an error, your site and root backup may already exist on disk:

| File | Temporary location | Final location |
| --- | --- | --- |
| Random password | `.initializing/root-password.txt`, then the staging `backup/` directory | `root-backup/root-password.txt` |
| Root backup | `.initializing/backup/server-root.chirproot` | `root-backup/server-root.chirproot` |
| Database and keys | `.initializing/data/` | `data/`, moved last |

Run `docker ps --no-trunc` to make sure the one-off setup container has exited, preserve all of these directories, and secure the root backup and password right away. If the database is still sitting in staging, copy the [read-only check](#readonly-db-check) and change `cd /data/chirp` to `cd /data/chirp/.initializing` so it inspects the staged database together with its matching keys.

From there, follow whichever branch matches what you find:

- **Generation 1 exists.** Setup committed, so treat it as a live site. Match the database, root backup, online keys, media credentials, and permissions before moving anything; if both staging and final paths contain data, stop and identify both sets rather than overwriting anything, and don’t run `init` again. Once you confirm a single initialization run, move the handoff files into place first (root-owned, `0700` for the directory and `0600` for both files), then move the entire staged `data/` directory **only if the destination path doesn’t exist**. If an empty directory sits in the way, confirm it is genuinely empty and neither a mount nor a symlink before removing just that empty directory with `rmdir`, otherwise moving into an existing directory nests it as `data/data/`.
  1. Account for everything remaining in `.initializing/` and move the directory to a private spot outside the deployment—even an empty `.initializing/` blocks the launcher.
  2. [Secure the root backup](/en/hosting/#backup), and if `log/` doesn’t exist yet, run `install -d -m 0700 -o 65532 -g 65532 log` in the deployment directory.
  3. Keep the public endpoint isolated and [start the site](#start-restored); for a brand-new site, finish by [getting an invite and activating the first admin](/en/hosting/verification#invite).
- **No instance record.** Check disk mounts first. Only isolate the attempt’s files and start fresh in a truly empty directory after proving the site was never used; if this was an existing site, [locate a consistent backup](#restore) instead.

Keep in mind that [manual setup](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) reads and validates the password before opening the database, and writes the root backup and media credentials before the instance transaction commits—so seeing one file on disk never tells you by itself whether setup completed.

### Annual renewal stopped partway through {#rotate-online-key}

Stay offline, check whether the database already moved to the new generation, and compare the key directories and issuance records before picking your next move in the [interruption guide](/en/hosting/renewal#interrupted). For standard renewals, see [annual renewal](/en/hosting/renewal).

## Move or restore the site {#restore}

**Planned move.** Notify members and pause automated deployments and auto-restarts. Verify mounts, [stop `app` on the old server](#stop) along with every other writer, and [make and verify one final backup](#backup-and-check)—skipping the routine-backup restart step so the old server stays offline permanently and two hosts can never accept writes under the same site identity.

**Recovering after a failure?** Isolate the damaged server first and make sure it can’t auto-restart if power or storage flickers back. Preserve the failed host’s files, then pull out your last verified backup and off-server issuance records.

On an isolated destination host with no public traffic, verify the backup’s provenance and checksums and unpack only into a fresh private directory, leaving any existing directories untouched.

::: details Rehearse extraction on an isolated Linux host
As root, enter the decrypted backup directory and run the block below. Note that the archive omits the empty `log/` directory, so you’ll create it during the real restore.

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

Substitute the printed directory for `/data/chirp` in the read-only database check to inspect the restored copy. Keep production clients disconnected and don’t sign any certificates during a rehearsal.
:::

### Why a readable backup may be too old {#three-histories}

Picture a classic disaster timeline: you take a clean backup on Monday, revoke a stolen phone on Tuesday, and lose a disk on Wednesday. Monday’s database looks spotless to SQLite—every integrity check will come back green—yet it has no idea Tuesday’s phone already had its credentials stripped. Rolling straight back would bring a revoked device back from the dead. Before you bring an old site back online, you have to verify three independent histories.

The read-only script checks only the instance record and current delegation. During a planned migration, you can simply compare checksums between the cleanly stopped source database (plus any WAL) and the restored copy; after a real outage, you must reconcile each of these three histories against independent records of the latest known state:

| What to verify | What to compare |
| --- | --- |
| [Online certificates](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) | Match off-server issuance records, generation numbers, and every delegation digest. If the original server might already have issued generation 5, never issue another generation 5 from a generation 4 backup |
| [Who can sign in](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) | For every active account, verify `members.revision`, account root, activation, admin and ban state, devices, public keys, and revocations; across the whole site, compare pending requests and the full set of digests in [`retired_identifiers`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/schema.sql)—those digests no longer link to accounts, so matching row counts alone can hide real differences |
| [Friend verification history](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/trust_store.go) | Compare `account_sync.version` and the complete `sealed` ciphertext per account. Personal recovery files carry no sync progress, and an older device may never have seen later verification changes |

**Only when all three histories check out** should you restore the matching database, settings, keys, and proxy configuration into the target deployment directory. Keep the original public HTTPS address (updating DNS and the media IP if the server moved), restore ownership and permissions, [prepare the log directory](/en/hosting/operations#paths), and ensure `app` and LiveKit read the exact same `livekit.keys`.

**If any gap remains—or two copies of the same version disagree**—stay isolated and look for a newer consistent copy. If you genuinely cannot prove the old site’s final state, [launch a fresh site](/en/hosting/) at a new address and re-invite, re-approve, and re-verify everyone; devices that already trust the old site will refuse a different identity suddenly answering on the same host and port.

### If some or all containers are missing {#missing}

**Is `log/` the only thing missing while every container and data directory is intact?** Rule out missing mounts, detached disks, and stray symlinks first; if you genuinely only need the directory, [create `log/`](#start-restored) using just that directory command and then [re-run the site inventory](/en/hosting/renewal#inventory).

When containers themselves are missing, leave the remaining stack untouched. `start` cannot recreate missing services, and the containerless renewal command below refuses any project that still has containers—so never delete surviving containers just to get past a check:

1. Isolate the original host, pause automated deployments, and stop all writes. Because the standard backup script checks both `app` and `livekit`, capture an independent point-in-time snapshot of settings, database and sidecar files, keys, and mounts instead, and track down any missing originals.
2. [Verify the backup and all three histories](#three-histories), staying offline whenever you can’t prove which copy is newest.
3. Restore a complete copy on **a separate, isolated host** with no existing containers for this project, leaving the original host offline and performing all remaining steps on the restored copy.

### When the original containers are gone {#without-container}

Verify the full issuance and recovery history first: follow [interrupted setup](#interrupted) for `.initializing`, or [interrupted renewal](/en/hosting/renewal#interrupted) for `.renew-incomplete`, unexpected key directories, or leftover retired private keys. Preserve all evidence and clear any interruption before signing or starting.

On **the restored host that will perform signing**, compare `date -u` with a trusted UTC clock and fix any drift before [checking expiry dates](/en/hosting/renewal#dates). **If the online certificate is still valid and all files are intact, skip signing and go straight to [starting the site](#start-restored).** An expired site must renew first: if all original containers still exist, use [offline renewal](/en/hosting/renewal#unavailable); once those containers are gone, neither `docker compose -p chirp -f compose.yaml start` nor the standard renewal helper can run, so use the containerless path below.

::: details Verified Beta restores that need a new certificate
Use this only for a complete `2027.1.1.B1-beta` quick setup where the original host is isolated and no containers or other processes touch the restored files. Keep an unmodified trusted backup safe and work on the restored copy under `/data/chirp`. Verify site identity, root backup, and issuance history first—the new generation must be strictly higher than any generation that might have escaped, and the command cannot skip numbers.

Have the verified Beta image ready locally and confirm `docker compose -p chirp -f compose.yaml ps -aq` prints nothing. Mount a separate medium at `/mnt/offline` with a controlled temporary copy of `server-root.chirproot` readable only by UID 65532 (keep the offline original separate). The block below verifies the image digest and signs once using the local image ID, without needing the deleted container; enter the unlock password only on a host you trust.

If you see `STOP · .deploy.lock`, wait for the other task to finish and [check whether it already issued the certificate](/en/hosting/renewal#interrupted) before considering a retry.

<<< @/.vitepress/snippets/rotate-restore.sh

:::

#### Check the new generation {#after-issuance}

Unmount the offline medium as soon as the container exits, then [inspect the database read-only](#readonly-db-check) to confirm the generation advanced by exactly one and only the current generation holds `online.key`. Verify and record the new delegation digest and validity dates; if anything failed, [check commit status first](/en/hosting/renewal#interrupted). Once confirmed—and while still offline—take a fresh backup of `.env`, Compose, scripts, all of `data/`, and image records via an independent snapshot or manual archive, since the standard backup script requires existing containers.


### Start in isolation {#start-restored}

Stay in the **restore directory on your isolated destination host** and verify mounts, permissions, images, and ports. If the quick-setup directory is missing `log/`, create it there with `install -d -m 0700 -o 65532 -g 65532 log`. Once every matching image is ready, bring the stack up:

If you see `STOP · .deploy.lock`, wait for the other task to finish; if you encounter an interruption marker, stay isolated and [check what happened](#interrupted-ops).

<<< @/.vitepress/snippets/restore-up.sh

Run the full [acceptance checklist](#reopen) on the restored site, and ensure only one instance ever serves live traffic.
