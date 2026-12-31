---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T01:24:04+08:00'
description: "Approve registrations and recovery, set room passwords, handle lost devices and start and end maintenance in the Chirp apps."
---

# Approvals, rooms and maintenance

[Get an invite](/en/hosting/verification#invite) · [Approve a friend](#approval) · [Set a room password](#password) · [Lost device](#lost-device) · [Plan downtime](#maintenance)

Use the Chirp app for administration. A browser request to `/admin` normally returns 404. On a new site, [approve the first admin on the server](/en/hosting/verification#bootstrap), then [pair a spare device](/en/guide/devices#pair). Save your files and finish any call before signing in on the spare to check admin access. **Only one device can be online per account.** Signing in on the spare ends the original session and call.

| Where to start | Sections to look for |
| --- | --- |
| Manage Space on Mac or Admin on iPhone and iPad | Approvals, Rooms, Members, Maintenance |
| Administration on Android | Requests, Members, Rooms, Server |
| Administration on Windows | Applications, Rooms, People & devices, Maintenance |

## Invite and approve a friend {#approval}

1. Open **Approvals** on Apple devices, **Requests** on Android or **Applications** on Windows. Check that registration is open above the list. New sites open it by default. Send the [site invite](/en/hosting/verification#invite) privately and ask your friend to [apply in the app](/en/guide/first-call).
2. Find the request in the pending list. Refresh if needed. **Expand the request.** On Windows, choose **Review**. Check whether it’s registration or recovery, then compare the entire request ID and full device fingerprint with your friend over another trusted channel. A name, avatar or short prefix won’t identify the device. Keep recovery files and passwords with their owner.
3. Choose **Approve Request** (**Approve** on Windows). Check the site, request type and both values again and **check the box or turn on the switch** to confirm you verified the request ID and full fingerprint with the applicant. On Windows, finish with **Approve registration** or **Approve recovery**. On other devices, confirm approval. The request should disappear from the pending list. Ask your friend to check status on the original device. If you opened registration just for this group, you can close it once everyone has applied.

<ClientShot screen="mac-admin-review" alt="An expanded Mac registration request with approval and rejection buttons, followed by a recovery request" caption="Demo site. Compare Request ID and Full fingerprint. Account ID is a separate field." />

- **Approve registration** to create a regular account and register its first device. The server assigns the nickname at approval. If taken, it picks a random eight-character name. The applicant selects **Activate and sign in** on the original device.
- **Approve recovery** to add a device to the existing account. Ask the owner to save any files on the original device, sign in on the new one and [check the device list](/en/guide/devices#revoke). A missing phone can still have access.
- **Reject** to close this request. Your friend would have to apply again. If you can’t reach them yet, leave it pending.

Closing registration leaves pending requests, pairing between eligible devices and recovery for active, unbanned accounts available. **Exchange the full request ID privately.** Anyone able to reach the site with that ID can look up the name, account ID, fingerprint and status before signing in.

### Why confirm twice? {#confirm}

By the time the final confirmation appears, the server has received the details, including a password if you’re setting one for a room. The server returns a confirmation tied to that exact action. This gives you one more chance to check which row you picked.

You have **60 seconds** from when the site issues the challenge. Each connection retains only the latest challenge. Watch the countdown in the app. Local verification takes time too. Cancel and try again if you need longer to check. Start again if it expires, you change a value or you switch logins. Canceling closes the confirmation screen. The site has already seen the submitted details. Apple devices also require local verification to approve requests, ban devices or accounts, or delete rooms. Windows asks for verification too if you enabled Windows Hello in Chirp.

If you lose the connection after confirming, **refresh and check the result before retrying**, especially after creating rooms, resetting names or issuing bans. If the change succeeded but the list didn’t update, just refresh. [How the server matches the two requests](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/adminhttp/admin.go)

## Create a password-protected room {#password}

A new room appears in the lobby immediately, with no password. **If nobody should enter during setup, warn members and [start maintenance](#maintenance) first.** This pauses new joins across the site.

1. In Rooms, create a room and confirm its name. On Windows, click **Create Room** to get the name field. Different rooms can share a name. Check the room ID in its details.
2. Open the password editor (**Room password** on Android). Enter the new password twice, then select **Set Password** or, on Windows, **Continue**. On Apple devices, **Set Password** opens the editor and a second button with the same label submits the change. Confirm, then refresh to check that the room requires a password.
3. Check who’s already in the room. Setting a password leaves existing callers in place. Remove anyone who shouldn’t stay. End maintenance if you started it, then share the password privately.

<ClientShot screen="mac-admin-rooms" alt="Rooms on Mac with the create button, a default room label and the password status for each room" caption="Beach House is the renamed default room. Sunset Cinema already requires a password." />

The site checks the password against a salted Argon2id verifier. Use a different password from the one for account recovery. The devices still check eligibility and agree on room keys automatically. You can [verify a friend](/en/guide/rooms-and-friends#verify) during the call.

::: details Names, descriptions and password limits
- Names allow 1 to 80 Unicode code points after trimming. Descriptions allow up to 280 and can include line breaks. Save an empty description to restore the default. Signed-in members can see both fields, so keep passwords out of them.
- Passwords allow 8 to 128 code points. Spaces at both ends count. Some emoji take several code points. Names and passwords reject control characters. Descriptions allow line breaks only.
- Renaming preserves the ID. You can rename or protect the default room (`friends`), but cannot delete it. Deleting another room ends its calls and reservations and clears the password. The site keeps a deletion marker. A replacement with the same name gets a new ID.
- Setting, changing or clearing a password cancels existing reservations. People waiting to enter will need to try again.
:::

## Who should lose access, and for how long? {#ban}

To end one visit, choose **Remove from room** in the room’s member list (on Windows, choose **Remove** first). Check the room, nickname and current entry ID before confirming. **Device and account bans are permanent.** Try the options below to see what happens on a second device.

<AdminSessionCascadeDiagram />

### A mistaken approval or a lost phone {#lost-device}

**Has the new account completed its first activation?** Banning its only device before that point blocks both activation and recovery. Check what happened first.

- **Approved the wrong registration?** Verify the request, account and device. Only consider an account ban if you intend to disable the entire account permanently.
- **Approved the wrong recovery?** Identify and ban the device added by mistake. Preserve the owner’s existing devices, then look for other unfamiliar ones.

1. A member with another working device can [revoke the lost one](/en/guide/devices#revoke). To intervene as admin, expand the device under **Members** (**People & devices** on Windows). Check the full fingerprint, device ID and account ID.
   - Mac — Open **Check device and account details**.
   - Android — Open **Account and device IDs**.
   - Windows — Open **Check fingerprint and IDs**.
2. **To block just this device, choose Ban Device.** If the device already shows as revoked, go to step 3. Other active devices can still sign in.
3. Refresh and review other devices and pending requests. Revoking one device leaves devices it previously paired intact. It cannot take back files, keys or recordings already received.

**When would I use Ban Account?** An activated account can request recovery even if all devices have been revoked. Choose **Ban Account** only to disable the entire account permanently and prevent recovery. This button may appear next to a revoked device.

The site rejects actions that would remove the last usable admin. Its records can tell which devices are eligible, but can’t tell whether you still have one in your hand.

**Just want to remove a friend’s verification?** Remove trust under Friends. This leaves their login and call intact. To [delete your own account](/en/guide/devices#delete-account), use your personal settings.

### Reset a member’s nickname {#nickname}

In Members, expand one of the account’s devices and choose the nickname reset. Check the **account ID** before confirming. The server picks an unused eight-character name containing letters and digits. An admin can’t choose a replacement. The member can still [rename themselves](/en/guide/audio-and-profile#profile). Verifications and private notes stay in place. Banned accounts still hold names. A reset frees the old name and leaves the ban active.

## End maintenance by hand {#maintenance}

1. Give people time to save files and finish pairing and calls. Open **Maintenance** on Apple devices and Windows, or **Server → Maintenance window** on Android. Enter an estimated duration of 1 to 1440 minutes. Select **Start Maintenance** and confirm. **It starts immediately.**
2. The site clears waiting reservations and pauses new joins and reservations for new attachments. People in the room can still talk, chat and change keys. Existing file reservations keep their original deadlines. Sign-in, registration and administration continue under their usual rules.
3. Once everyone is done, [stop the services for an upgrade](/en/hosting/maintenance#stop) or [renew the certificate](/en/hosting/renewal). The estimate is a reminder. Neither the deadline nor a restart reopens the site.
4. After service returns, sign back in as admin and check site identity and health. Choose **End Maintenance**, confirm and [test a call with two accounts](/en/hosting/verification#first-room).

<ClientShot screen="mac-maintenance" alt="Mac maintenance settings with maintenance off, an estimate of 30 minutes, Start Maintenance and server details" caption="30 means half an hour from now. Apple and Android also let you update the remaining estimate during maintenance." />

This view also shows the server address and certificate status. On Windows, open **Identity and server details** to check the site ID and root fingerprint. When the online certificate approaches expiry, [plan the annual renewal](/en/hosting/renewal#prepare). The public HTTPS certificate has a separate renewal schedule.

[Approvals](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/registration.go) · [Rooms](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/rooms.go) · [Revocations and bans](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) · [Maintenance](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/maintenance_window.go)
