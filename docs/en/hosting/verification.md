---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T01:24:51+08:00'
description: "Get an invite or QR code, check a deployment, approve the first administrator and try calls and files with two accounts."
---

# Invites and the first admin

## Get an invite link and QR code {#invite}

For the quick setup, use the server’s original root shell. A regular SSH session may not have access to the deployment folder. With the source configuration, replace `/data/chirp` in every command on this page with your `deploy/` directory. On a new site, first [take the site root backup offline](/en/hosting/#backup).

```sh
cd /data/chirp &&
  docker compose exec app /usr/local/bin/chirp invite
```

**On a new site, use this invite yourself first. Activate your admin account before sharing it.** To invite a friend, send the **entire first line** starting with `chirp://connect?`. In person, they can scan the QR code below it with Chirp. If a narrow terminal wraps the QR code, send the first line instead.

The code identifies your site by its address, site ID (`sid`) and root public key fingerprint (`root`). **New members still need registration approval.** Run the command as often as you like to retrieve the same invite. Send it over a channel your friend can use to verify it came from you.

- **Already an administrator?** Share the [first call guide](/en/guide/first-call) and [approve your friend in the app](/en/hosting/admin-console#approval). You only need the server command to retrieve the invite.
- **Setting up a new site?** Check the public endpoint below, register an account on your own device, then [approve it on the server](#bootstrap).

## Check access from outside the network {#compare-discovery}

On a **device outside the site network**, pick the command for your terminal. Scroll sideways to see the full line. After copying, replace `https://voice.example.org` with your HTTPS address, including any nonstandard port. Keep `/healthz` at the end. Expect `200`.

**Linux, macOS or WSL**

```sh
curl -q -sS --max-time 15 -o /dev/null -w '%{http_code}\n' https://voice.example.org/healthz
```

**Windows PowerShell**

```powershell
curl.exe -q -sS --max-time 15 -o NUL -w '%{http_code}\n' https://voice.example.org/healthz
```

For other results, [check the HTTPS endpoint](/en/hosting/troubleshooting#https). A 404 at `/` is normal for bundled HTTPS. The repository template for existing Nginx serves a landing page at `/`. In both cases, use the app to sign in.

**Checking the discovery manifest?** Expand the commands below to verify that the public address returns the same site information as the Chirp service. Look for `OK` on the last line. If the check stops early, note the last line and [check the HTTPS endpoint](/en/hosting/troubleshooting#https).

::: details Compare the upstream and public discovery manifests
On the **server**, replace `origin` with the full public HTTPS address used at setup, without a trailing slash. In the deployment directory, run `docker compose port app 18115` to find the bound address. Keep `http://` in `upstream` and replace just the host and port. The example uses the server’s loopback address. Keep certificate validation enabled.

<<< @/.vitepress/snippets/check-discovery.sh

A final `OK` means both manifests are nonempty `application/cbor` documents with identical bytes, the health endpoints returned 200, and the public `/admin` and `/rtc` returned 404. If your server can’t reach its own public address, compare SHA-384 digests instead.

1. In a Linux, macOS or WSL shell on the external device, set `base` to the public HTTPS address and run the block below.
2. On the server, run it again with `base=http://127.0.0.1:18115`, using your actual bind address. Both runs must print the same digest. This only checks the manifests.

<<< @/.vitepress/snippets/manifest-hash.sh
:::

### Verify images and mounts {#mounts}

::: details Check on first deployment, upgrades and moves
<<< @/.vitepress/snippets/check-mounts.sh

- Both `app` and `livekit` should be `healthy` with the quick setup. The source-build `deploy/compose.yaml` omits the LiveKit health check. Confirm that it’s running.
- `/data` must point to this site’s `data/`. Check that the writable flag is `false` for `/data/keys` and `/etc/livekit.keys`. Long-running containers should have no site root backup mounted.
- `/livez` checks that the process responds. `/healthz` also checks the online certificate and key generation. You still need to try a real sign-in, call and file transfer.
:::

## Approve the first administrator {#bootstrap}

**This can succeed only once per site.** Apply from a device you intend to keep. You’ll need it to activate the account. Until then, keep Chirp installed and don’t delete the request or clear the local identity.

### Apply in the app {#apply}

1. [Install Chirp](/en/guide/clients). Use a trusted channel to check the full HTTPS address, including the port, and the fingerprint after `root=`. [Connect on your platform](/en/guide/first-call#connect). On Android, check the fingerprint in the text entry dialog before submitting. Windows connects immediately when you select **Connect**. Check again under **Server details**.
2. [Check where each platform saves the backup](/en/guide/first-call#backup). On Windows, make sure Documents is private and not synced. Register with a regular nickname, avoiding reserved terms such as `admin`. Save and verify the recovery file and plaintext password, then store them separately.
3. Submit the request. Keep recovery files, passwords and screenshots with full identifiers private.

<!--@include: ../../.vitepress/data/request-fields-en.inc.md-->

<ClientShot screen="mac-identity" alt="Identity details on Mac with copy buttons for request ID, device fingerprint, account ID and device ID" caption="Mac example. Enlarge the image to see the fields. Copy Request ID and Device fingerprint from your own device. Account ID also has 64 characters." />

### Check the request on the server {#verify-request}

**Copy and paste one field at a time.** Open an SSH session on the device that applied, or move just these two fields to your terminal over a private, trusted channel.

::: details Why can’t I paste on another device?
On Apple devices, Copy works only on that device. The entry expires after two minutes on iPhone and iPad. On Windows, Chirp excludes it from clipboard history and device sync. Android tries to clear this entry after two minutes, but background restrictions can prevent that.
:::

Use an interactive shell on the server. If you’ve reconnected over SSH, use the same administrative access you used at setup. For the quick setup, return to the root shell. Paste the block below. When you see `Request ID:`, paste the **64 lowercase hex characters of the request ID** from the device and press Enter. Use the Copy button to omit display spaces.

<<< @/.vitepress/snippets/bootstrap.sh

Check the nickname, `Account` and `Certificate SHA-384` against the applying device. `Account` is the account ID. On Android, close the submission dialog and open **Details** on the pending account card to see it. `Certificate SHA-384` is the device fingerprint.

**At the second prompt, paste only the full 96-character fingerprint from the applying device.** Copying it from the terminal would skip the identity check. Press Enter only if everything matches. Otherwise press Ctrl+C.

Look for `Approved.` to confirm success.

### Activate on the same device {#activate}

Check the request status, then select **Activate and sign in** on the original device. In the lobby, open **Manage Space** on Mac, **Admin** on iPhone or iPad, or **Administration** on Windows or Android. **[Pair a spare device](/en/guide/devices#pair) now, sign in there and check that the admin controls work.** Switching to the spare signs the first device out.

There’s no second bootstrap, promotion of a regular member or CLI approval of recovery. Even with a recovery file and password, a recovery request still needs an administrator who can sign in.

| What happened | What to check first |
| --- | --- |
| No request ID | Submit the registration. If disconnected, check status on the same device first. Resubmit the original request only if the server didn’t receive it |
| `Invalid request ID` and the command exits | Check length, case and spaces. Use the request ID, not the account ID or root fingerprint |
| `not found` before the fingerprint prompt | Check the site and request ID. Verify that this server received the request |
| `not found` after entering the fingerprint | The first admin may already be approved. Check the original device’s status and find out who has admin access. [Review subsequent requests in the app](/en/hosting/admin-console#approval) |
| `state changed or key already registered` | Check the request type and status. Only a pending registration qualifies. Entering the wrong fingerprint doesn’t use up the one-time approval |
| Terminal disconnected | Check status and try activating on the original device before submitting anything else |
| Clock check failed | Enable automatic time and check outbound UDP 123. An offset over two seconds blocks operations that require clock verification |

## Make a test call {#first-room}

Send a friend the invite and [approve their account](/en/hosting/admin-console#approval). You need two separate accounts for a call. A spare device on the same account won’t work. Try mobile data on one device. On a new site, look for `公开大厅` (Public lounge on Android in English). After an upgrade, [end maintenance first](/en/hosting/admin-console#maintenance).

1. Join the same room. Once you grant permission, your mic comes on by default when you connect. Take turns speaking. If you hear nothing, check mute and permissions first, then [UDP 7882](/en/hosting/troubleshooting#media).
2. [Compare all three groups of digits](/en/guide/rooms-and-friends#verify) over another trusted channel and check the status on both sides.
3. Exchange a message and a file just over 1 MiB. Finish the download before leaving. If only the file fails, [check the chunk route in the proxy](/en/hosting/troubleshooting#files).

[Invite generation](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) · [Bootstrap command](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) · [Approval transaction](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/registration.go)
