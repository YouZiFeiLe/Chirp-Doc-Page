---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2027-01-01T02:17:33+08:00'
description: "Set up a separate Mac review site, hand off three test accounts and keep the site root backup private."
---

# A separate site for app review

Reviewers may open the app while you’re asleep. On a dedicated review site, they can use **Recover account** in the regular client without waiting for approval. For your own group, use the [standard setup](/en/hosting/) and leave demo mode off.

| Account | What to try | Recovery file |
| --- | --- | --- |
| Robin | Sign in first to approve requests and manage rooms | `Robin.chirpkey` |
| Wren | Use another Mac for calls and file transfers | `Wren.chirpkey` |
| Finch | Reserve for the deletion test. Deletion is permanent | `Finch.chirpkey` |

**Anyone with the file and password can act as that user, including Robin as an administrator.** Limit access to the designated reviewers. Use sample data only. Keep real members off this site and retire it after review.

## Set up an empty host {#setup}

1. Use a dedicated Linux x86_64 host, a root shell, local Docker and Compose. Neither the `chirp` nor the `chirp-review` project may have existing containers or volumes. Prepare a separate domain, a trusted HTTPS certificate, Nginx on the same host and a public IPv4 address for media. Allow TCP 443 and UDP 7882.
2. [Build the Beta image](/en/hosting/manual#build) up to the point where you record its image ID. Check that the commit matches the submitted client. Stay in the source root. Skip the regular startup instructions.
3. Mount a private, writable drive with Unix permissions at `/mnt/chirp-offline`. The script needs to create both `/data/chirp-review` on the host and `chirp-review/` on the drive. Neither directory should exist yet.

Paste the recorded app image ID, including `sha256:`. Then enter the real `https://` address without a path or trailing slash and the public IPv4 address. The script rejects example subdomains under `example.org` and `example.com`. Enter a separate site root backup password twice (16 to 1,024 bytes). Store it separately.

Swipe across long commands on a phone or use **Copy** to get the entire block.

<<< @/.vitepress/snippets/review-init.sh

The [setup script](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/init-demo.sh) creates the credentials in a temporary container with no network access. If a directory exists or setup stops halfway, preserve the files. Clients remember the site identity and will reject a new one at the same address. For a fresh site, use a different domain, an empty environment and a new set of review materials. Continue only after setup exits successfully. You may see all three files before the accounts are ready. If interrupted, confirm the process has stopped and preserve both directories. Leave the site offline.

## Check the handoff {#handoff}

Look in `chirp-review/kit/` on the removable drive.

| File | Where it goes |
| --- | --- |
| `Chirp-Demo.zip` | The only review attachment. Contains the three encrypted account files above |
| `Chirp-App-Review.txt` | Contains the connection code, site root fingerprint, all three **plaintext** test passwords and English instructions. Prepare the fields locally. Keep this file private |
| `server-root.chirproot` | Keep offline with the site operator. **Never give reviewers this file or its password** |

The container writes these files as UID 65532. If your Mac account can’t read them, have an authorized operator copy only the ZIP and notes to a separate encrypted drive with access limited to the recipient. Keep the original permissions private.

Secure the files, leave the drive’s directory, run `umount /mnt/chirp-offline` and confirm success before disconnecting it. The running service doesn’t need the handoff files. Read the drive on a trusted Mac to check the files offline. Take only the ZIP and the review fields. Leave the root backup on the offline drive.

## Start and check the invite {#start}

Check for `chirp-server:review` and LiveKit `v1.14.1` in the image list. Enter the full app image ID you recorded at build time, including `sha256:`. If the images differ, press Ctrl+C and check the build and configuration first.

<<< @/.vitepress/snippets/review-up.sh

::: details Still waiting after 90 seconds?
Check the review project’s containers. Use its own directory, project name and startup commands.

```sh
cd /data/chirp-review &&
  docker compose -p chirp-review --env-file .env \
    -f compose.yaml -f compose.override.yaml ps -a
```

Check the app logs in `/data/chirp-review/log/`, the host clock, file permissions and ports. Once you’ve addressed the problem, repeat only the startup block above. Don’t rerun `init-demo.sh`.
:::

Check that the app is healthy and LiveKit is running. The first line of the last command’s output must match the code in the English instructions exactly. The `invite` command can’t reissue account files or passwords. Robin already holds the administrator role. **Skip `admin bootstrap`.**

Start at [configuring the Nginx domain](/en/hosting/existing-nginx#proxy) with `127.0.0.1:18115` as the upstream. [Check public health and discovery](/en/hosting/verification#compare-discovery) using the directory above and `-p chirp-review`. Skip the first registration for a regular site.

## Try the submitted build {#test}

Before testing, update a private copy of the generated Notes to match the English Mac app. Keep the full connection code, passwords and other instructions.

- Use this wording for step 1. “Unzip Chirp-Demo.zip. In Chirp, use Command-V to paste the entire line below into Server connection code, then click Next.”
- In step 2, add “If the fingerprint is hidden, expand Check the server root fingerprint.”
- Start step 5 with “Under Voice Rooms in the sidebar, select the default room and click Join room.”
- In step 6, replace `Administration` and `Account & Settings` with **Manage Space** and **Account Settings**.

Make sure both Macs can [check their clocks](/en/guide/help#login). Each client network needs outbound UDP 123 and the replies. This doesn’t require opening an inbound port on the review server.

1. In a fresh macOS user account, verify the address and root fingerprint before connecting. Choose **Recover account**. The app has no username field. Enter Robin’s full password, click **Choose recovery file**, select `Robin.chirpkey` and click **Submit Recovery Request**. Authenticate locally when prompted. **Recovery is automatic for the three supplied accounts.** No need to wait for an administrator. Click **Check Status** if needed, then **Sign In**. Look for **Manage Space**.
2. On a second Mac and a different network, sign in as Wren. Once both users are in the room, speak in both directions, [verify devices](/en/guide/rooms-and-friends#verify), send messages and exchange a test file. Each account supports one active session at a time.
3. Register a regular account. Robin should have to approve it. For a deletion rehearsal, use a temporary account and save Finch for review. Sign in as Robin first so an administrator has a working device.
4. Test recovery and sign-in with Finch, then sign out without deleting the account. As Robin, decline unrelated requests and check that registration is open, the default room is available and maintenance is off. On both Macs, open **Account Settings**, choose **Sign out** and confirm. The Macs keep the local accounts, so protect the macOS user accounts used for rehearsal. Other users follow the [regular recovery procedure](/en/guide/devices#recover).

### Where to put the review details {#submission}

After the rehearsal, select **Sign-in required** in [App Review Information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/) in App Store Connect. Keep the site and credentials working throughout review.

| Field | What to enter |
| --- | --- |
| Username | `Robin` |
| Password | The first password, next to Robin’s details at the top of `Chirp-App-Review.txt` |
| Notes | Your revised steps, including the connection code, root fingerprint and credentials for Wren and Finch. Keep the total within 4,000 bytes |
| Attachment | Only `Chirp-Demo.zip` |

**Signing out still lets anyone with the files and passwords sign back in.** Isolate the site immediately if the credentials leak. If you still need review after a leak or need to offer the deletion test again after losing Finch, set up a fresh site on an empty host with a new domain. Replace all the review details together.

::: details Why only three accounts qualify
The [initializer](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/demo.go) signs a list containing this site’s invite and the SHA-384 digests of three account root public keys. Startup requires both this file, `data/keys/demo-recovery`, and `serve --demo`. The review site’s `compose.override.yaml` supplies the flag.

The service checks the site, the signature and proof of recovery. Only eligible accounts on the list get automatic approval. Reusing a nickname won’t work. Bans and deletions still apply. New registrations and other eligible recoveries wait for manual approval.

The [integration test](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go) covers recovery after renewal, privileges, deletion, room access, messaging and attachments. Check two-way voice over the public network with two devices.
:::

### After review {#retire}

Once you’re sure no further review is needed, disable the proxy for this domain. Run this command on the review server. It removes the review containers and network. **Host data, the Docker `attachments` volume and offline materials remain.** Include logs, snapshots and rehearsal copies when applying your retention policy.

```sh
cd /data/chirp-review &&
  docker compose -p chirp-review --env-file .env \
    -f compose.yaml -f compose.override.yaml \
    down
```

Run [the `ps -a` check](#start) again to make sure no review containers remain. For another review site, [start on an empty host](#setup). The initializer stops if it finds the old volume or directories.
