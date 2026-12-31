---
createdAt: '2026-12-31T18:23:17+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Annual renewal runbook for Chirp’s online certificate: stop and back up the app, rotate the key once, verify the generation and invite, and bring the site back online."
---

<script setup>
import RenewalTimeline from '../../.vitepress/theme/components/RenewalTimeline.vue'
</script>

# Renew the site’s online certificate each year

When Chirp begins warning that your server’s online certificate is nearing expiry, schedule a brief maintenance window. Before you start, pull out the **`server-root.chirproot` file and its unlock password** you saved at setup. Your site identity and invite link stay identical—members will simply need to sign in again once the site comes back.

[Prepare](#prepare) · [Renew](#rotate) · [Restart](#restart) · [Handle an interruption](#interrupted)

Keep the two certificates distinct: Nginx or your ACME tool renews your domain’s HTTPS certificate, whereas this runbook replaces the Chirp online certificate and matching delegation that client devices use to recognize your server. Each has its own expiry date, and renewing one never extends the other.

## When to renew {#dates}

Each online certificate lasts one calendar year from issuance, so plan about a month ahead. Once 30 days or fewer remain before expiry, Apple, Windows, and Android clients remind administrators automatically. Don’t cut it down to the final minute—even while `/healthz` still returns 200, the server may already be unable to sign a device authorization snapshot for its full 60-second lifetime.

To check your active expiry date, open a local editor, replace the `1` in `generation=1` with the current generation from your off-server records, and run the block on the server. Check `notAfter` (shown in GMT):

```sh
cd /data/chirp &&
  generation=1 &&
  openssl x509 -inform DER -in "data/keys/$generation/online.der" -noout -dates &&
  sha384sum "data/keys/$generation/delegation.cose"
```

Because an older certificate file still prints a valid date, never stop at the first command—compare the SHA-384 digest on the last line against your latest off-site issuance record. If the digest doesn’t match or you aren’t sure which generation is current, pause and [verify the issuance history](/en/hosting/maintenance#three-histories) first.

## 1. Prepare for downtime {#prepare}

This guide assumes the [single-host quick setup](/en/hosting/). Unlocking the offline root key is a high-trust step, so run it only on a host and image you trust. If you ever replaced a disk, restored an older database, or can’t rule out another host having issued a certificate, [verify the issuance history](/en/hosting/maintenance#restore) before proceeding.

Work from a clean root shell using local Docker with no environment overrides pointing at another host, project, or Compose file. The commands below assume the `chirp` project and a single `compose.yaml`—if your paths or project name differ, update every command before you begin.

### Check services and directories {#inventory}

Start by comparing `date -u` against a trusted UTC clock. The new certificate’s validity period starts from the host’s clock, so a fast clock can make clients reject it as not yet valid. Fix any drift first, then check the expiry date and run the inventory block below. If any command errors out, investigate it immediately—a failed query never proves that containers are missing.

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml config --services &&
  docker compose -p chirp -f compose.yaml ps -a &&
  ls -ld data data/keys log
```

Check the output against your deployment notes: a standard site should list `app` and `livekit`, plus `nginx` only when bundled HTTPS is enabled (stopped containers still count). Verify that `data`, `data/keys`, and `log` live on the expected mounts with the expected permissions.

::: details How can I check mounts if the services are stopped?
Docker lets you inspect mounts even while containers are stopped. First match each directory’s disk and mount point against your records (multiple directories on the same filesystem will naturally share a mount point), then check container bindings—the trailing field is `true` for read-write and `false` for read-only.

<<< @/.vitepress/snippets/renew-mounts.sh

In the standard layout, `app` mounts `data` at `/data` and `log` at `/app/log` read-write, and mounts `data/keys` separately at `/data/keys` read-only, while `livekit` mounts `data/keys/livekit.keys` at `/etc/livekit.keys` read-only. Compare the full host paths on all four lines.
:::

**If any expected service, directory, or mount is missing, stop right here.** Isolate the site, halt all writes, capture a complete snapshot, and follow [recovery with missing containers](/en/hosting/maintenance#missing). Move forward only once the full deployment is accounted for.

### Get the renewal tool {#tool}

Download and review the <a href="/tools/renew-online.py" download="renew-online.py">knowledge base renewal tool</a>, then save it to `/root/renew-online.py` on the server. Under the hood it invokes Chirp’s own `rotate-online-key` command while wrapping it in pre-flight and post-rotation safety checks; if you prefer running the built-in command yourself, you can take the [manual route](#manual) below.

::: details Tool requirements and checksum
The helper expects the standard Compose setup, a cleanly stopped `app`, and an intact schema 102 site. Run it as root with local Docker, Python 3, OpenSSL, and `findmnt`. It verifies that the deployment directory is private to root (`0700`), the data directories are private to UID 65532 with no user namespace remapping, and `/run` is mounted as tmpfs. If you have custom mounts or uncheckpointed SQLite sidecars, investigate them first instead of tweaking permissions or deleting files just to satisfy the checks.

Verify the file with `sha256sum /root/renew-online.py` against the digest below. A matching hash catches download corruption or version drift, though you should still verify the source independently.

```text
4e0157eaadaf80c8229261b4f0e7135c227c4216c34188c24bd2f833a7a982ba
```
:::

### Notify members if the site is online {#stop}

1. **If the certificate has already expired, you can’t sign in, or the app is down, jump straight to the [offline steps](#unavailable).** Otherwise, [start maintenance](/en/hosting/admin-console#maintenance) in the app so members can finish calls, file transfers, and pairing, pause automated deployments, and confirm the active image and [mounts](/en/hosting/verification#mounts).
2. In the server’s root shell, print the current invite and check its address, `sid`, and `root` against your off-server records:

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml \
    exec app /usr/local/bin/chirp invite
```

### Stop the app and back up the site {#halt}

Once your container inventory checks out, stop `app` if it is running or stuck in a `Restarting` loop—LiveKit can stay up.

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml stop app &&
  docker compose -p chirp -f compose.yaml ps -a
```

**Wait until `app` shows `Exited` and confirm no other process is writing to the site, then take a [consistent backup](/en/hosting/maintenance#backup-and-check).** Having the offline root file alone isn’t enough to recover—all accounts, device revocations, and the current generation live in the database.

If you enabled maintenance and verified the invite while the site was online, continue to [step 2](#rotate).

### Expired certificate, sign-in failure or stopped service {#unavailable}

Isolate the public endpoint, pause automated deployments, and [verify the clock, services, and directories](#inventory) to rule out simple clock drift. Note that both procedures below require the full set of original containers, since `start` cannot recreate missing services.

1. Skip the in-app maintenance toggle and `exec app`. **An expired certificate doesn’t mean the process has stopped**—if `app` is still running or restarting, [stop it](#halt) and wait for `Exited`.
2. Confirm every writer has stopped, take a [consistent backup](/en/hosting/maintenance#backup-and-check), and [inspect the database read-only](/en/hosting/maintenance#readonly-db-check), matching the address, site ID, root fingerprint, current generation, and latest issuance record against your off-server notes.
3. If the online certificate has expired or files for the active generation are missing, check the [decision table](#interrupted) before taking action, and stay offline whenever the history isn’t completely clear. Keep in mind that renewal cannot regenerate a missing `livekit.keys`.

## 2. Check the site and sign once {#rotate}

The helper insists on a clean stop—`app` must show `Exited (0)`. For any nonzero exit code, find out why it exited and check the [decision table](#interrupted) before rotating keys.

First run a read-only check so the tool can verify the stopped container, image, mounts, and stored site record without signing anything:

<<< @/.vitepress/snippets/renew-check.sh

Verify the printed address, `sid`, `root`, generation, and `delegation.cose` digest against your off-server records, and jot down this attempt and the expected transition (for example, `4 → 5`). Attach the offline medium holding your encrypted root backup, update both the mount point and absolute file path below to match your root-owned `0600` file, and run the rotation—the second command checks that the drive is actually mounted before starting.

<<< @/.vitepress/snippets/renew.sh

Follow the interactive prompts carefully:

- At `Type the recorded HTTPS origin…`, enter your independently recorded address and **current** generation separated by a single space—for example, `https://voice.example.org 4`.
- At `Offline root password:`, enter the unlock password saved separately at setup for `.chirproot`, keeping it out of your shell history. The tool copies the encrypted file temporarily into `/run` and mounts it read-only inside a network-isolated one-off container built from the exact same image as the stopped `app`.
- Don’t close the session when `Online key rotated` appears—**wait until `Verified one rotation` confirms that post-rotation checks passed.** The tool intentionally leaves `app` stopped; if you hit an error, lose SSH, or never see that final confirmation, keep the site stopped and follow the [interruption guide](#interrupted).

Once the one-off container has exited, unmount and disconnect the offline medium, record the new expiry date and delegation digest, and move on to [bringing the site back](#restart).

### Run the built-in command directly {#manual}

::: details Manual alternative
Skip this section if you already rotated with the helper tool. Before running manually, [check the clock and services](#inventory), stop and back up the site as in step 1, and [inspect the database read-only](/en/hosting/maintenance#readonly-db-check) to verify the site identity, current generation, and delegation digest, recording your target generation. If the active delegation file is missing, cross-check a trusted backup against your off-server records—and stop right there if you can’t establish the complete history.

**Verify `data/keys/livekit.keys` separately.** Both `app` and LiveKit must read the exact same file, and rotating the online certificate won’t create it; if it’s missing, corrupted, or of uncertain origin, [restore from a consistent backup](/en/hosting/maintenance#restore) first.

This snippet assumes a separate medium mounted at `/mnt/offline` whose encrypted backup is readable only by container user `65532:65532`. If ownership has to change, adjust a controlled temporary copy and leave the offline original untouched. Verify the mounts and the stopped app’s image ID before running.

If you see `STOP · .deploy.lock`, another task holds the lock—wait for it to finish and [check whether a certificate was already issued](#interrupted) before considering a retry.

<<< @/.vitepress/snippets/rotate.sh

Enter the password when prompted, wait for the container to exit, and confirm the drive unmounts cleanly before unplugging it. A successful run prints `Online key rotated`. Rerun the read-only check to confirm the generation advanced by exactly one and only the new generation contains `online.key`, record the new delegation digest, and use the new generation number to [check the expiry date](#dates) and record `notAfter`. If anything went sideways, [check the interruption guide](#interrupted) before continuing.
:::

## 3. Bring the site back {#restart}

Once the new generation and private key check out, take a fresh [consistent backup](/en/hosting/maintenance#backup-and-check) of the database, keys, and settings while `app` is still stopped. Label the pre-renewal backup clearly by generation and purpose—never roll back to an older generation—and account for every copy of retired private keys left in backups or snapshots.

### Start the existing containers {#resume}

Keep public access restricted to your admin and test devices until final verification passes. Using your existing `.env` and Compose file, check `docker compose -p chirp -f compose.yaml ps -a` to confirm every original container is present; if the whole stack was stopped, the command below starts `app`, `livekit`, and the bundled `nginx` (when enabled):

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml start &&
  docker compose -p chirp -f compose.yaml ps
```

Wait until both `app` and `livekit` report `healthy` and HTTPS is ready, then run the health and identity checks below. A passing `healthcheck` stays silent, and the invite prints immediately after:

```sh
cd /data/chirp &&
  docker compose -p chirp -f compose.yaml \
    exec app /usr/local/bin/chirp healthcheck &&
  docker compose -p chirp -f compose.yaml \
    exec app /usr/local/bin/chirp invite
```

Because the invite binds to the site root public key, it should match your pre-renewal code character for character. **If either check fails, no invite prints, or the connection code changed, keep the site isolated and deployments paused—[investigate the failure](/en/hosting/troubleshooting#startup) and never sign a second time.**

With access still limited to admin and test devices, [compare the public discovery manifest](/en/hosting/verification#compare-discovery) and sign back in on your original device. If you enabled maintenance mode earlier, remember to **end maintenance manually**. Verify a call and a file transfer using two accounts, then reopen public traffic, resume paused deployments, and set next year’s calendar reminder.

## Why an error doesn’t mean you should try again {#interrupted}

Key rotation happens in three distinct steps—writing the new files, committing the generation switch in the database, and finally deleting the retired private key—so a failure mid-flight leaves different state depending on where it stopped. Click through the stages below to see what to check before restarting if power cuts out at any point.

<RenewalTimeline />

**Seeing `generation … may be committed` means the outcome is unknown**, unlike a clear `rotation committed`—never guess, and inspect both the database and key directories before deciding which generation is active.

Leave `app` stopped and verify that no rotation process is still running: the helper prefixes its maintenance containers with `chirp-renew-` (visible in `docker ps -a`), while manual runs have no fixed name, so run `docker ps --no-trunc` locally and check the command column for `rotate-online-key`. Once the container exits, unmount the offline medium and preserve every file along with any `.renew-incomplete` marker—keeping in mind that the absence of a marker never proves a commit didn’t happen. Next, [compare the database, directories, and issuance history](/en/hosting/maintenance#readonly-db-check) against the table below:

| Rotation from 4 to 5 | Next step |
| --- | --- |
| Database still at 4, no candidate directory | The transaction didn’t commit. Verify that all copies stayed under your control and generation 5 was never served, then fix the root cause before considering a retry |
| Database still at 4, `.issuing-*` or `5/` exists | The candidate directory may already hold a valid signature. Isolate individual candidates and consider retrying only if you can prove 5 was never served and its key never left your control; if 5 might have escaped, stay offline and never reissue 5 from 4 |
| Database at 5, including a `rotation committed` message | The switch already succeeded. Keep and verify 5; fix any storage error, isolate only the leftover retired key `4/online.key` (leaving all other files intact and confirming the old directory was synced). A leftover retired key blocks startup—handle cleanup and proceed to restart rather than rotating again |
| Current online certificate expired, or files for its generation are missing or damaged | Never roll back a generation. Verify the database, issuance history, and matching root backup first, then use the routes below to issue only the next unused generation |

Once you’ve verified the outcome and recorded it, move any helper marker to a private location outside the deployment directory. If anything remains uncertain, leave `app` stopped.

| Deployment | Issuance required, no commit yet | Commit and cleanup confirmed |
| --- | --- | --- |
| All original containers present | [Sign manually](#manual) | [Back up the new generation and restart](#restart) |
| Fully verified restore on an isolated host with no containers for this project | [Sign without the original containers](/en/hosting/maintenance#without-container) | [Verify and back up the new generation](/en/hosting/maintenance#after-issuance) |

**Missing some containers or still mid-restore?** [Preserve the site and finish the isolated restore](/en/hosting/maintenance#missing) first. Never reissue a generation that already committed.

For the underlying implementation, see the [issuance code](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) and [database switch](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go).
