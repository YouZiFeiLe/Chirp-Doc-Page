---
createdAt: '2026-12-31T18:23:17+08:00'
updatedAt: '2027-01-01T02:27:24+08:00'
description: "Renew Chirp’s annual online certificate. Stop and back up the app, sign once, check the generation and invite, then reopen the site. Includes recovery steps."
---

<script setup>
import RenewalTimeline from '../../.vitepress/theme/components/RenewalTimeline.vue'
</script>

# Renew the site’s online certificate each year

When Chirp shows a server certificate expiry notice, schedule a short outage. **You’ll need the original `server-root.chirproot` and its password.** Your invite stays the same. Members will need to sign in again.

[Prepare](#prepare) · [Renew](#rotate) · [Restart](#restart) · [Handle an interruption](#interrupted)

Nginx or its certificate manager renews HTTPS for your domain. Here you replace the online certificate and matching delegation that devices use to recognize the Chirp server. Renewing the Chirp certificate won’t extend the HTTPS certificate, or vice versa.

## When to renew {#dates}

Each issuance lasts one calendar year. Plan a month ahead. Apple, Windows and Android clients remind admins when the certificate has 30 days or less left and hasn’t yet expired. In the last minute, `/healthz` can still return 200 while the server can no longer sign a device authorization snapshot for its full 60-second lifetime.

In a text editor, replace the `1` in `generation=1` with the current generation from your records. Then run the commands on the server and check `notAfter` in GMT.

```sh
cd /data/chirp &&
  generation=1 &&
  openssl x509 -inform DER -in "data/keys/$generation/online.der" -noout -dates &&
  sha384sum "data/keys/$generation/delegation.cose"
```

An old certificate can still show a date. Compare the digest on the last line with your latest off-site record. If it differs or you’re unsure of the generation, [check the issuance history](/en/hosting/maintenance#three-histories) first.

## 1. Prepare for downtime {#prepare}

This guide assumes the [single-host quick setup](/en/hosting/). Use a trusted host and image when you unlock the offline root. If you replaced a disk, restored an older database or can’t rule out another signing host, [verify the issuance history](/en/hosting/maintenance#restore) first.

Use local Docker from a clean root shell with no host, project or file overrides. These commands assume the `chirp` project and one `compose.yaml`. If your paths or project name differ, adjust every step before you start.

### Check services and directories {#inventory}

Compare `date -u` with a trusted UTC clock. The server uses its own clock to set the start of the new certificate’s validity. If it runs ahead, clients may reject the certificate as not yet valid. Correct any clock drift, then check the expiry date and run these commands. Investigate any failed command. A failed query can’t tell you whether the containers exist.

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml config --services &&
  docker compose -p chirp -f compose.yaml ps -a &&
  ls -ld data data/keys log
```

Compare the output with your deployment records. Expect `app` and `livekit`, plus `nginx` only if you enabled bundled HTTPS. Stopped containers count. Check the sources and permissions for the data, key and log directories.

::: details How can I check mounts if the services are stopped?
Stopped containers can still be inspected. Compare the disk and mount point for each directory with your deployment records. Several directories on the same disk can show identical results. For each container binding, the last field is `true` if the container can write to it or `false` if it’s read-only.

<<< @/.vitepress/snippets/renew-mounts.sh

In the standard setup, `app` mounts `data` at `/data` and `log` at `/app/log`, both writable. It mounts `data/keys` separately at `/data/keys`, read-only. The `livekit` container mounts `data/keys/livekit.keys` at `/etc/livekit.keys`, also read-only. Compare the full host paths for all four bindings.
:::

**Missing an expected service, directory or mount? Stop here.** Isolate the site, stop all writes, take a full snapshot and follow [recovery with missing containers](/en/hosting/maintenance#missing). Continue below only with a complete deployment.

### Get the renewal tool {#tool}

Download and review the <a href="/tools/renew-online.py" download="renew-online.py">knowledge base renewal tool</a>. Save it as `/root/renew-online.py` on the server. It calls Chirp’s own `rotate-online-key` command. You can also take the [manual route](#manual) below.

::: details Tool requirements and checksum
The tool expects the standard Compose setup, a cleanly stopped `app` and an intact schema 102 site. Run it as root with local Docker, Python 3, OpenSSL and `findmnt`. The deployment directory must be private to root (mode `0700`), with private data directories owned by UID 65532, no user namespace mapping and tmpfs at `/run`. Investigate custom mounts and SQLite sidecars before proceeding. Avoid changing permissions or removing files just to pass the checks.

Run `sha256sum /root/renew-online.py` and compare the result below. The checksum detects a different file or version. Verify the source separately.

```text
4e0157eaadaf80c8229261b4f0e7135c227c4216c34188c24bd2f833a7a982ba
```
:::

### Notify members if the site is online {#stop}

1. **If the certificate expired, you can’t sign in or the app is down, [follow the offline steps](#unavailable) first.** Otherwise, [start maintenance](/en/hosting/admin-console#maintenance) in the app. Ask everyone to finish calls, transfers and pairing. Pause automated deployments. Verify the image and [mounts](/en/hosting/verification#mounts).
2. In a root terminal on the server, run the following command. Compare the address, `sid` and `root` against your off-server records.

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml \
    exec app /usr/local/bin/chirp invite
```

### Stop the app and back up the site {#halt}

After checking the containers, stop `app` with the following commands if it’s running or keeps restarting (`Restarting`). LiveKit can keep running.

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml stop app &&
  docker compose -p chirp -f compose.yaml ps -a
```

**Wait for `app` to show `Exited` and confirm there are no other writers. Make a [consistent backup](/en/hosting/maintenance#backup-and-check).** The root file alone cannot restore the accounts, revocations or generation stored in the database.

If you enabled maintenance and checked the invite while the site was up, continue to [step 2](#rotate).

### Expired certificate, sign-in failure or stopped service {#unavailable}

Isolate the public endpoint, pause automated deployments and [check the clock, services and directories](#inventory). Rule out a clock error. Both procedures below require the original set of containers. `start` can’t create missing services.

1. Skip the maintenance switch and `exec app`. **The app may still be running after the certificate expires.** If `app` is running or restarting, [stop it](#halt) and wait for `Exited`.
2. Confirm all writers have stopped. Make a [consistent backup](/en/hosting/maintenance#backup-and-check) and [inspect the database read-only](/en/hosting/maintenance#readonly-db-check). Compare the address, site ID, root fingerprint, current generation and latest issuance outcome with off-server records.
3. If the online certificate has expired or files for its generation are missing, see the [decision table](#interrupted). Keep the site stopped if the history is uncertain. Renewal cannot replace a missing `livekit.keys`.

## 2. Check the site and sign once {#rotate}

The tool requires `app` to have stopped cleanly with status `Exited (0)`. For any other exit code, investigate the cause first and check the [decision table](#interrupted).

Inspect the stopped container, image, mounts and stored site details without signing.

<<< @/.vitepress/snippets/renew-check.sh

Check the address, `sid`, `root`, generation and `delegation.cose` digest against your independent records. Record this attempt and the intended change, such as `4 → 5`. Connect the medium containing the encrypted backup. Use the real absolute path to your root-owned file with mode `0600`. Update both the mount point and file path below. The second command checks that the drive is mounted.

<<< @/.vitepress/snippets/renew.sh

- At `Type the recorded HTTPS origin…`, enter the recorded address and **current** generation with one space between them, for example `https://voice.example.org 4`.
- At `Offline root password:`, enter the password saved separately at setup to unlock `.chirproot`. Keep it out of the command line. The tool temporarily copies the encrypted file to `/run` and mounts it read-only in a one-off container with no network. It uses the same image as the stopped app.
- After `Online key rotated`, keep waiting. **Only `Verified one rotation` confirms that the final checks passed.** The tool leaves the app stopped. If you see an error, disconnect or miss that final message, follow the [interruption guide](#interrupted).

Confirm the one-off container exited. Unmount and disconnect the backup medium. Record the new expiry and digest. [Restart the app](#restart).

### Run the built-in command directly {#manual}

::: details Manual alternative
Skip this if you already renewed with the tool. [Check the clock and services](#inventory), then stop and back up the site as described in step 1. Then [inspect the database without writing to it](/en/hosting/maintenance#readonly-db-check), compare the site identity, generation and delegation digest, and record the target generation. If the current delegation is missing, cross-check a trusted backup against the off-server records. Stop if you can’t establish the full history.

**Check `data/keys/livekit.keys` separately.** The app and LiveKit must use the same file. Issuing a new certificate won’t create it. If it’s missing, damaged or of unknown origin, [restore from a consistent backup](/en/hosting/maintenance#restore) first.

This example expects a separate medium mounted at `/mnt/offline` with the encrypted backup readable only by container user `65532:65532`. If ownership needs to change, use a controlled temporary copy and keep the original offline. Check the mounts and the image ID of the stopped app first.

If you see `STOP · .deploy.lock`, wait for the other task to finish. [Check whether it already issued the certificate](#interrupted) before you consider retrying.

<<< @/.vitepress/snippets/rotate.sh

Enter the password at the prompt. Wait for the container to exit. Unmount the drive and confirm success before disconnecting it. On success you’ll see `Online key rotated`. Repeat the read-only checks. The generation must advance by exactly one and only the new generation should have `online.key`. Record the new delegation digest. Use the new generation number to [check the expiry date](#dates) and record `notAfter`. [Check any interruption](#interrupted) before proceeding.
:::

## 3. Bring the site back {#restart}

Check the new generation and private key. Make a new [consistent backup](/en/hosting/maintenance#backup-and-check) of the database, keys and settings. Label the earlier copy by generation and purpose. Never roll back to the previous generation. Account for retired keys in backups and snapshots.

### Start the existing containers {#resume}

Limit access to admins and test devices until the final checks pass. Use the original `.env` and Compose configuration. Check `docker compose -p chirp -f compose.yaml ps -a` for the existing containers. If the entire stack stopped, the command below starts `app`, `livekit` and the bundled `nginx` if it was enabled.

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml start &&
  docker compose -p chirp -f compose.yaml ps
```

Wait for `app` and `livekit` to become `healthy` and check that HTTPS is ready. Run the block below. A successful `healthcheck` prints nothing. Only then will the invite command run.

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml \
    exec app /usr/local/bin/chirp healthcheck &&
  docker compose -p chirp -f compose.yaml \
    exec app /usr/local/bin/chirp invite
```

The invite uses the site root public key, so the code should be identical. **If either check fails, no invite appears or the code differs, keep the site isolated and deployments paused. [Investigate the failure](/en/hosting/troubleshooting#startup) before proceeding. Don’t sign again.**

If you isolated the site, first allow just the admin and test devices through. [Compare the public manifest](/en/hosting/verification#compare-discovery) and sign in on the original device. **End maintenance manually** if you enabled it. Test calls and attachments with two accounts before reopening access and resuming any paused deployments. Set next year’s reminder.

## Why an error doesn’t mean you should try again {#interrupted}

Signing writes the files, commits the database and finally removes the old key. Select a stage below to see what would happen if power failed at that point.

<RenewalTimeline />

**The message `generation … may be committed` means the outcome is unknown.** It differs from `rotation committed`. Check the database and files before deciding which generation is active.

Keep `app` stopped. Check `docker ps -a` for an active signing process. The tool names its maintenance container with the prefix `chirp-renew-`. Manual runs have no fixed name. Run `docker ps --no-trunc` locally and look for `rotate-online-key` in the command column. Once the process exits, unmount the medium. Keep all files and any `.renew-incomplete` marker intact. A missing marker doesn’t rule out a commit. Next, [compare the database, directories and issuance history](/en/hosting/maintenance#readonly-db-check).

| Rotation from 4 to 5 | Next step |
| --- | --- |
| Database still at 4, no candidate directory | The transaction didn’t commit. Verify control of every copy and confirm that 5 was never served. Fix the cause before considering a retry |
| Database still at 4, `.issuing-*` or `5/` exists | The candidate may already be signed. Isolate individual candidates and consider retrying only if 5 was never served and its key stayed under your control. If 5 might have escaped, stay offline. Never reissue it from 4 |
| Database at 5, including a `rotation committed` message | The switch happened. Keep and check 5. Fix any storage issue, isolate only the leftover retired key `4/online.key` and verify the old directory was synced. Keep all other files. A leftover key blocks startup. Don’t rotate again |
| Current online certificate expired or files for its generation missing or damaged | Never go back a generation. First verify the database, history and matching root backup. Use the routes below for the next unused generation only |

Once the outcome is verified, save the record and move any tool marker to a private location outside the deployment directory. If in doubt, keep the app stopped.

| Deployment | Issuance required, no commit yet | Commit and cleanup confirmed |
| --- | --- | --- |
| All original containers present | [Sign manually](#manual) | [Back up the new generation and restart](#restart) |
| Fully verified restore on an isolated host with no containers for this project | [Sign without the original containers](/en/hosting/maintenance#without-container) | [Verify and back up the new generation](/en/hosting/maintenance#after-issuance) |

**Missing some containers or still restoring?** [Preserve the site and complete the isolated restore](/en/hosting/maintenance#missing) first. Never reissue a generation that committed.

See the [issuance code](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) and [database switch](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go).
