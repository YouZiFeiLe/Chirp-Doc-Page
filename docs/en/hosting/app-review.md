---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Stand up a dedicated Mac app-review site with three pre-provisioned test accounts, and separate reviewer credentials from the operator’s offline root backup."
---

# A separate site for app review

App reviewers may launch your build while you’re offline. On a dedicated review site, giving them a connection code alongside three recovery files and passwords lets them sign in via **Recover account** in the production client without waiting for manual approval. For your own group, always use the [standard setup](/en/hosting/) with demo mode turned off.

| Account | What to try | Recovery file |
| --- | --- | --- |
| Robin | Sign in first to test admin approvals and room management | `Robin.chirpkey` |
| Wren | Sign in on a second Mac to test voice calls and file transfers | `Wren.chirpkey` |
| Finch | Reserved for the account-deletion test; deletion is permanent | `Finch.chirpkey` |

**Anyone holding a recovery file and its password can act as that user, including Robin’s administrator privileges.** Share these materials only with designated reviewers, keep the site populated exclusively with sample data, never invite real members and retire the site once review finishes.

## Set up an empty host {#setup}

1. Provision a dedicated Linux x86_64 host with a root shell, local Docker and Compose, and verify no containers or volumes exist for either `chirp` or `chirp-review`. Prepare a separate domain, a trusted HTTPS certificate, Nginx on the same host and a public IPv4 address for media, with TCP 443 and UDP 7882 open.
2. [Build the Beta image](/en/hosting/manual#build) up through recording its image ID, confirming the commit matches the submitted client. Stay in the source root and skip the standard startup instructions.
3. Mount a private, writable offline drive supporting Unix permissions at `/mnt/chirp-offline`. Neither `/data/chirp-review` on the host nor `chirp-review/` on the drive should exist yet—the initializer creates both.

When prompted, paste the recorded app image ID (including `sha256:`), then enter the real `https://` origin without a path or trailing slash and the media host’s public IPv4 address (example subdomains under `example.org` and `example.com` are rejected). Finally, enter a dedicated site root backup password twice (16 to 1,024 bytes) and store it separately.

Swipe sideways on mobile for long lines, or click **Copy** to grab the entire block.

<<< @/.vitepress/snippets/review-init.sh

The [setup script](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/init-demo.sh) generates all credentials inside an ephemeral, network-isolated container. If a target directory already exists or the run stops halfway, leave everything in place: clients pin a site’s identity on first connection and will reject a rebuilt site at the same hostname. To start over cleanly, use a new domain, an empty host and a fresh review kit. Proceed only when the script exits cleanly—all three handoff files can appear on disk before account registration finishes. If interrupted, verify the process has exited, preserve both host and drive directories and do not start the stack.

## Check the handoff {#handoff}

Inspect `chirp-review/kit/` on the removable drive—each of the three files has a distinct destination:

| File | Where it goes |
| --- | --- |
| `Chirp-Demo.zip` | The sole attachment uploaded for review; contains the three encrypted account files listed above |
| `Chirp-App-Review.txt` | Holds the connection code, site root fingerprint, all three **plaintext** demo passwords and English instructions; copy fields out locally and never publish or upload the raw file |
| `server-root.chirproot` | Kept offline by the site operator; **never share this file or its password with reviewers** |

Because the container writes these files as UID 65532, if your Mac user account cannot read them directly, have an authorized operator copy only the ZIP archive and notes onto a separate encrypted drive readable solely by the recipient while leaving original permissions untouched.

Once everything is verified and stored safely, exit the drive’s directory, run `umount /mnt/chirp-offline` and confirm a clean unmount before unplugging—the running service does not need these handoff files. Inspect the drive offline on a trusted Mac, extract only the ZIP and review fields and leave the root backup on the offline drive.

## Start and check the invite {#start}

Confirm the listed images are `chirp-server:review` and LiveKit `v1.14.1`, then enter the full app image ID recorded at build time (including `sha256:`). If the images do not match, press Ctrl+C and inspect the build directory and configuration first.

<<< @/.vitepress/snippets/review-up.sh

::: details Still waiting after 90 seconds?
Inspect the review project’s own containers—the standard site’s directory, project name and commands do not apply here:

```sh
cd /data/chirp-review &&
  docker compose -p chirp-review --env-file .env \
    -f compose.yaml -f compose.override.yaml ps -a
```

Check the logs under `/data/chirp-review/log/`, the host clock, file permissions and port bindings. Once resolved, rerun only the startup block above—never rerun `init-demo.sh`.
:::

Verify that `app` is healthy, `livekit` is running and the first line of output from the last command matches the connection code in the English notes character for character. Remember that `invite` only reprints the code and cannot regenerate recovery files or passwords. Because Robin is already provisioned as an administrator, **skip `admin bootstrap`**.

Jump straight to [configuring the Nginx domain](/en/hosting/existing-nginx#proxy) using `127.0.0.1:18115` as the upstream, then [verify public health and discovery](/en/hosting/verification#compare-discovery) with this page’s directory and `-p chirp-review`. Stop there—do not run a regular site’s initial registration steps.

## Try the submitted build {#test}

Before rehearsing, make a private copy of the generated Notes and adjust four phrasings to match the English Mac UI, preserving the exact connection code, passwords and remaining instructions:

- Set step 1 to: “Unzip Chirp-Demo.zip. In Chirp, use Command-V to paste the entire line below into Server connection code, then click Next.”
- In step 2, add before the fingerprint check: “If the fingerprint is hidden, expand Check the server root fingerprint.”
- Open step 5 with: “Under Voice Rooms in the sidebar, select the default room and click Join room.”
- In step 6, replace `Administration` and `Account & Settings` with **Manage Space** and **Account Settings**.

Confirm both test Macs can [sync their clocks](/en/guide/help#login): each client network needs outbound UDP 123 and its replies, which does not require opening an inbound port on the review server.

1. In a clean macOS user account, follow the English notes to verify the site origin and root fingerprint, then connect and choose **Recover account** (there is no username box). Enter Robin’s full password, click **Choose recovery file**, select `Robin.chirpkey`, click **Submit Recovery Request** and complete local authentication when prompted. **Recovery is automatic for the three pre-provisioned accounts**—no admin approval is required. Click **Check Status** if needed, then **Sign In**, and verify that **Manage Space** appears.
2. On a second Mac on a different network, sign in as Wren. Once both accounts join the room, test two-way voice, [verify devices](/en/guide/rooms-and-friends#verify), exchange messages and send a test file (each account allows one active session at a time).
3. Submit a regular registration to verify that Robin must approve it. If you want to rehearse account deletion, use that temporary account and leave Finch intact for review—and make sure Robin is signed in first so an active admin device always remains.
4. Confirm recovery and sign-in with Finch, then sign out without deleting the account. As Robin, decline any stray requests and check that registration is open, the default room is joinable and maintenance mode is off. Finally, open **Account Settings** on both Macs, choose **Sign out** and confirm. Because macOS retains local account artifacts after sign-out, protect the user accounts used for rehearsal. Regular users follow the [standard recovery flow](/en/guide/devices#recover).

### Where to put the review details {#submission}

Once rehearsal passes, check **Sign-in required** under [App Review Information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/) in App Store Connect and keep the site and credentials live throughout review.

| Field | What to enter |
| --- | --- |
| Username | `Robin` |
| Password | The first password listed beside Robin at the top of `Chirp-App-Review.txt` |
| Notes | Your updated English steps including the connection code, root fingerprint and credentials for Wren and Finch (4,000 bytes max) |
| Attachment | Only `Chirp-Demo.zip` |

**Signing out does not revoke recovery materials—anyone holding the files and passwords can sign back in.** Isolate the site immediately if credentials leak. If you still need review after a leak, or accidentally deleted Finch and still need the deletion test available, rebuild on a fresh empty host with a new domain and replace the entire submission kit together.

::: details Why only three accounts qualify
The [initializer](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/demo.go) signs a manifest (`data/keys/demo-recovery`) binding this site’s invite to the SHA-384 digests of the three account root public keys. Startup requires both that manifest and `serve --demo`, which the review site’s `compose.override.yaml` supplies.

On recovery, the server verifies the site identity, manifest signature and recovery proof so only listed, eligible accounts receive automatic approval. Adopting the same nickname has no effect, bans and deletions still hold, and new registrations or other eligible recoveries still wait for manual approval.

The [integration test](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go) exercises post-renewal recovery, permissions, deletion, room joins, messaging and attachments, while two-way voice over public networks should still be verified directly across two devices.
:::

### After review {#retire}

Once you’re certain no further review is needed, disable the reverse proxy for this domain and run the command below on the review server. It removes the review containers and network, while **host data, the Docker `attachments` volume and offline materials stay intact**—account for logs, snapshots and rehearsal copies under your retention policy.

```sh
cd /data/chirp-review &&
  docker compose -p chirp-review --env-file .env \
    -f compose.yaml -f compose.override.yaml \
    down
```

Run [the `ps -a` check](#start) again to confirm no review containers remain. Whenever you need another review site, [start from an empty host](#setup)—leftover volumes or directories will cause the initializer to abort.
