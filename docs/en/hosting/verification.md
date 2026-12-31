---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Generate a site invite or QR code, verify public reachability and discovery manifests, bootstrap the first administrator, and run an end-to-end call and file test."
---

# Invites and the first admin

## Get an invite link and QR code {#invite}

For the quick setup, return to the server’s root shell—an ordinary SSH account won’t have permission to enter the deployment directory. If you deployed from source, replace `/data/chirp` with your `deploy/` directory in every command on this page. On a freshly created site, make sure you’ve already [taken the site root backup offline](/en/hosting/#backup) before moving on.

```sh
cd /data/chirp &&
  docker compose exec app /usr/local/bin/chirp invite
```

**On a new site, use this invite to register yourself first and activate your admin account before sharing it with anyone else.** When you’re ready to invite a friend, copy the **entire first line** starting with `chirp://connect?`, or let them scan the QR code below it in person with Chirp. If a narrow terminal wraps the QR code and makes it unscannable, just send the first line.

That connection code packages your site address, site ID (`sid`), and root public key fingerprint (`root`) so the client knows which server to contact and which root key to trust. **Having the invite doesn’t grant access on its own—new members still have to pass registration approval.** You can rerun this command anytime to get the exact same invite; just send it over a channel where your friend can be sure it came from you.

- **Already an administrator?** Send your friend the [first call guide](/en/guide/first-call) and [approve their request in the app](/en/hosting/admin-console#approval)—there’s no need to return to the server for each new member.
- **Setting up a new site?** Check public reachability below, register your first account on your own device, and then come back to the server to [approve it](#bootstrap).

## Check access from outside the network {#compare-discovery}

From a **device outside your server’s network**, pick the command that matches your shell to verify public reachability. Swipe sideways on a phone to view the full line, replace `https://voice.example.org` with your own HTTPS address (including any nonstandard port), and keep `/healthz` at the end. You should get `200`.

**Linux, macOS or WSL**

```sh
curl -q -sS --max-time 15 -o /dev/null -w '%{http_code}\n' https://voice.example.org/healthz
```

**Windows PowerShell**

```powershell
curl.exe -q -sS --max-time 15 -o NUL -w '%{http_code}\n' https://voice.example.org/healthz
```

If you get anything other than `200`, check [HTTPS endpoint troubleshooting](/en/hosting/troubleshooting#https) first. Note that a 404 on `/` is expected with bundled HTTPS, while the repository template for an existing Nginx serves a landing page at `/`—either way, sign-in happens exclusively in the Chirp app, never in a browser.

**Want to verify the discovery manifest too?** Expand the check below to make sure your reverse proxy serves the exact same site manifest that Chirp produces upstream. A clean run ends with `OK`; if it stops early, note the final line and look it up under [HTTPS endpoint troubleshooting](/en/hosting/troubleshooting#https).

::: details Compare the upstream and public discovery manifests
Run this on the **server**, replacing `origin` with the full public HTTPS address from setup (no trailing slash). In your deployment directory, `docker compose port app 18115` shows the actual bound address; keep `http://` in `upstream` and replace only the host and port. The snippet queries the local loopback directly—keep TLS certificate verification enabled.

<<< @/.vitepress/snippets/check-discovery.sh

A final `OK` confirms that both manifests are nonempty `application/cbor` documents with identical bytes, the health endpoints return 200, and public `/admin` and `/rtc` return 404. If hairpin NAT or firewall rules keep the server from reaching its own public address, compare SHA-384 digests from both sides instead:

1. From a Linux, macOS, or WSL shell on an external device, set `base` to your public HTTPS address and run the block below.
2. Back on the server, run the same block with `base=http://127.0.0.1:18115` (adjusted for your actual bind address). Both runs must print the exact same digest; keep in mind this only compares the manifest itself.

<<< @/.vitepress/snippets/manifest-hash.sh

:::

### Verify images and mounts {#mounts}

::: details Check on first deployment, upgrades and moves

<<< @/.vitepress/snippets/check-mounts.sh

- With the quick setup, both `app` and `livekit` should report `healthy`. The source-build `deploy/compose.yaml` doesn’t define that same health check for LiveKit, so confirm that it’s running.
- `/data` must map to this site’s `data/`, and the trailing writable flag for `/data/keys` and `/etc/livekit.keys` must be `false` (read-only). No long-running container should ever have a site root backup mounted.
- `/livez` only proves the process answers; `/healthz` also verifies the online certificate and key generation—and neither replaces testing a real sign-in, call, and file transfer.
:::

## Approve the first administrator {#bootstrap}

**First-admin bootstrap can succeed only once per site.** Submit the registration from a device you plan to keep around—you must return to that exact device to activate the account, so leave Chirp installed and don’t delete the request or wipe the local identity before activation finishes.

### Apply in the app {#apply}

1. [Install Chirp](/en/guide/clients), verify the full HTTPS address (including port) and the `root=` fingerprint over a trusted channel, and [connect on your platform](/en/guide/first-call#connect). On Android, check the fingerprint in the manual-entry dialog before submitting; Windows connects as soon as you select **Connect**, and you can double-check the fingerprint afterward under **Server details**.
2. Review [where each platform writes the backup](/en/guide/first-call#backup)—on Windows, verify that Documents isn’t shared or cloud-synced. Register using a normal nickname (avoid reserved words like `admin`), save and verify both the recovery file and plaintext password, and store them separately.
3. Submit the registration request, and keep recovery files, passwords, and screenshots showing full identifiers private.

<!--@include: ../../.vitepress/data/request-fields-en.inc.md-->

<ClientShot screen="mac-identity" alt="Identity details on Mac with copy buttons for request ID, device fingerprint, account ID and device ID" caption="Mac example. Enlarge the image to see the fields. Copy Request ID and Device fingerprint from your own device. Account ID also has 64 characters." />

### Check the request on the server {#verify-request}

**Copy and paste one field at a time.** Either open an SSH session directly from the applying device, or pass just those two fields over a private, trusted channel to the workstation running your terminal.

::: details Why can’t I paste on another device?
Each platform intentionally keeps these sensitive fields from drifting across devices: Apple’s Copy stays local to that device and expires after two minutes on iPhone and iPad; Windows excludes it from clipboard history and cloud sync; and Android attempts to clear the clipboard after two minutes, though background restrictions can occasionally prevent it.
:::

Return to an interactive shell on the server—if you reconnected over SSH, switch back to the same administrative context you used at setup (the root shell for the quick setup). Paste the block below; when prompted with `Request ID:`, paste the **64 lowercase hex characters of the request ID** from your device and press Enter. Use the app’s Copy button so you get one continuous string without display spaces.

<<< @/.vitepress/snippets/bootstrap.sh

The terminal prints the request’s nickname, `Account`, and `Certificate SHA-384`—compare every field side by side against the applying device. `Account` matches the account ID (on Android, dismiss the submission dialog and tap **Details** on the pending account card to view it), while `Certificate SHA-384` matches the device fingerprint.

**At the second prompt, paste only the full 96-character fingerprint copied from the applying device.** Never copy what the terminal just printed back into itself, or you defeat the whole point of verifying the applicant. If even a single character disagrees, press Ctrl+C instead of Enter.

Wait until the terminal prints `Approved.` to confirm the bootstrap succeeded.

### Activate on the same device {#activate}

Back on the original device, check the request status and tap **Activate and sign in**. From the lobby, open **Manage Space** on Mac, **Admin** on iPhone or iPad, or **Administration** on Windows or Android. Right away, **[pair a spare device](/en/guide/devices#pair), sign in there, and confirm that the admin controls load**—switching to the spare will sign the first device out, which is expected.

Setting up that spare immediately matters because Chirp offers no second bootstrap, no way to promote a regular member, and no CLI path to approve recovery: even with a valid recovery file and password, recovering an account still requires a signed-in administrator to approve the request in the app.

| What happened | What to check first |
| --- | --- |
| No request ID | Make sure you actually submitted the registration. If your connection dropped mid-submit, check status on the same device first and resubmit the original request only if the server never received it |
| `Invalid request ID` and the command exits | Check length, lowercase formatting, and stray spaces—and verify you didn’t paste the account ID or root fingerprint by mistake |
| `not found` before the fingerprint prompt | Confirm you’re connected to the right site and copied the right request ID, and that this server actually received the request |
| `not found` after entering the fingerprint | The first administrator may already be approved. Check status on the original device to see who holds admin access; [review subsequent requests in the app](/en/hosting/admin-console#approval) |
| `state changed or key already registered` | Check the request type and status—only a pending registration qualifies for bootstrap. Entering a wrong fingerprint doesn’t burn your one-time slot |
| Terminal disconnected before printing a result | Check status and try activating on the original device before submitting a second request |
| Clock check failed | Enable automatic time sync and verify outbound UDP 123—clock drift over two seconds blocks operations that require time verification |

## Make a test call {#first-room}

Send the invite to a friend and [approve their account](/en/hosting/admin-console#approval) so you can run a real end-to-end check. You need two separate accounts for a call (a spare device on your own account won’t work), and putting one device on mobile data helps validate the full external path. On a brand-new site, look for `公开大厅` (Public lounge on Android in English); if you just finished an upgrade, remember to [end maintenance first](/en/hosting/admin-console#maintenance).

1. Join the same room. Once microphone permission is granted, your mic starts unmuted on connect—take turns speaking to verify two-way audio. If either side hears silence, check mute state and OS permissions first, then inspect [UDP 7882](/en/hosting/troubleshooting#media).
2. [Compare all three groups of digits](/en/guide/rooms-and-friends#verify) over a separate trusted channel and confirm both sides show as verified.
3. Exchange a text message and a file slightly larger than 1 MiB, finishing the download before leaving the room. If text works fine and only the file fails, [check the chunk route in your reverse proxy](/en/hosting/troubleshooting#files).

[Invite generation](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) · [Bootstrap command](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) · [Approval transaction](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/registration.go)
