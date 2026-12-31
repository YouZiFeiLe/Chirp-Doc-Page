---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Approve new accounts and recovery requests, protect rooms with passwords, handle lost or misapproved devices, and manage maintenance windows directly in the Chirp apps."
---

# Approvals, rooms and maintenance

[Get an invite](/en/hosting/verification#invite) · [Approve a friend](#approval) · [Set a room password](#password) · [Lost device](#lost-device) · [Plan downtime](#maintenance)

Chirp has no web admin panel—all day-to-day administration lives inside the Chirp apps, so a browser returning 404 at `/admin` is completely normal. On a new site, [approve the first admin on the server](/en/hosting/verification#bootstrap) and then [pair a spare device](/en/guide/devices#pair) right away. Before testing admin controls on that spare, save any in-flight files and end active calls—**only one device can be online per account at a time**, so signing in on the spare automatically signs out the original device and drops its call.

| Where to start | Sections to look for |
| --- | --- |
| Manage Space on Mac or Admin on iPhone and iPad | Approvals, Rooms, Members, Maintenance |
| Administration on Android | Requests, Members, Rooms, Server |
| Administration on Windows | Applications, Rooms, People & devices, Maintenance |

## Invite and approve a friend {#approval}

1. Open **Approvals** on Apple devices, **Requests** on Android, or **Applications** on Windows, and check the toggle above the list to make sure registration is open (new sites start open by default). Send the [site invite](/en/hosting/verification#invite) privately and ask your friend to [apply in the app](/en/guide/first-call).
2. Find their entry in the pending list (refresh if it hasn’t appeared yet) and **expand the request** (select **Review** on Windows). First check whether it’s a new registration or an account recovery, then compare the entire request ID and full device fingerprint with your friend over a separate trusted channel—a nickname, avatar, or short prefix isn’t enough, and you should never ask for their recovery file or password.
3. Choose **Approve Request** (**Approve** on Windows), double-check the site, request type, and both full values, and **check the box or flip the switch** confirming you verified them directly with the applicant. Finish with **Approve registration** or **Approve recovery** on Windows (or confirm approval on other platforms); once the entry clears from the pending list, have your friend check status on their original device. If you only opened registration for this group, you can close it as soon as everyone’s request is in.

<ClientShot screen="mac-admin-review" alt="An expanded Mac registration request with approval and rejection buttons, followed by a recovery request" caption="Demo site. Compare Request ID and Full fingerprint. Account ID is a separate field." />

Each decision has a distinct effect:

- **Approve registration** creates a regular account and binds its first device. The server assigns the nickname at approval time—if someone already owns it, the server substitutes a random eight-character name—and the applicant finishes by tapping **Activate and sign in** on the original device.
- **Approve recovery** adds a new device to an existing account. Remind the owner to save any files on their old device first, sign in on the new one, and immediately [review their device list](/en/guide/devices#revoke)—approving recovery does not automatically revoke a lost phone.
- **Reject** closes the request permanently, so your friend would need to submit a fresh one to try again. If you simply haven’t been able to reach them yet, leave the request pending.

Closing registration blocks brand-new sign-ups while leaving already-submitted requests, pairing between eligible devices, and recovery for active, unbanned accounts unaffected. Always **exchange the full request ID privately**: anyone who can reach the site with that ID can query the applicant’s nickname, account ID, fingerprint, and status without signing in.

### Why confirm twice? {#confirm}

The extra confirmation step protects you against accidental, irreversible clicks. By the time the final confirmation sheet appears, the app has already sent the action payload—including any new room password—to the server, and the server has returned a one-time challenge bound to that exact action so you get one last look at which row you selected.

That challenge stays valid for **60 seconds**, and each connection holds only the most recent one. Keep an eye on the countdown in the app—local biometric or password checks count against that clock too. If you need more time to double-check, cancel and start fresh; you’ll also need to restart if the timer expires, you edit a field, or you switch logins. Note that canceling simply dismisses the sheet and can’t recall data already sent to the server. Apple devices also require local authentication for approving requests, banning devices or accounts, and deleting rooms, and Windows prompts as well if you enabled Windows Hello in Chirp.

If your connection drops right after confirming, **refresh and check the state before retrying**—especially after creating a room, resetting a nickname, or issuing a ban. If the app reports that the change succeeded but the list didn’t update, a simple refresh is all you need. [How the server matches the two requests](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/adminhttp/admin.go)

## Create a password-protected room {#password}

A newly created room shows up in the lobby right away with no password. **If you don’t want anyone wandering in before the password is set, give members a heads-up and [start maintenance](#maintenance) first** so new room joins are paused across the site while you configure it.

1. In Rooms, create the room and confirm its name (on Windows, click **Create Room** first to reveal the input field). Because rooms can share names, note the room ID in its details.
2. Open the password editor (**Room password** on Android), enter the new password twice, and select **Set Password** (or **Continue** on Windows; on Apple devices, **Set Password** opens the editor and a second button with the same label submits it). Complete the confirmation, then refresh to verify the password badge appears.
3. Check who is already inside—adding a password doesn’t kick existing callers out, so remove anyone who shouldn’t stay. If you started maintenance, remember to end it manually before sharing the password privately.

<ClientShot screen="mac-admin-rooms" alt="Rooms on Mac with the create button, a default room label and the password status for each room" caption="Beach House is the renamed default room. Sunset Cinema already requires a password." />

Room passwords are checked by the server against a salted Argon2id verifier, so never reuse your account recovery password here. Passing the password check still triggers automatic device eligibility checks and end-to-end room key negotiation, and you can [verify friends](/en/guide/rooms-and-friends#verify) directly during the call.

::: details Names, descriptions and password limits
- Room names allow 1 to 80 Unicode code points after trimming; descriptions allow up to 280 code points and may contain line breaks (saving an empty description restores the default). Every signed-in member can read both fields, so never put passwords there.
- Passwords allow 8 to 128 code points, including leading and trailing spaces, and note that some emoji span multiple code points. Names and passwords reject control characters, while descriptions allow line breaks only.
- Renaming keeps the room ID intact. The default room (`friends`) can be renamed and password-protected, but never deleted. Deleting any other room ends active calls and waiting reservations, clears its password, and leaves a deletion marker so recreating a room with the same name produces a new ID.
- Setting, changing, or clearing a password cancels existing reservations—anyone waiting to join will have to request entry again.
:::

## Who should lose access, and for how long? {#ban}

If you only need to end someone’s current visit, pick **Remove from room** from the room’s member list (choose **Remove** first on Windows) and verify the room, nickname, and current entry ID before confirming. **Device bans and account bans, by contrast, are permanent.** Try the options in the diagram below to see how each action ripples across a member’s other devices.

<AdminSessionCascadeDiagram />

### A mistaken approval or a lost phone {#lost-device}

Before banning anything, check one crucial detail: **has a newly approved account finished its first activation?** Banning its only device before activation permanently blocks both first-time activation and recovery. Identify which situation you’re actually looking at first:

- **Approved the wrong registration?** Verify the request, account, and device—only reach for an account ban if you genuinely want to disable the entire account for good.
- **Approved the wrong recovery?** Find and ban only the mistakenly added device so the owner’s legitimate devices stay working, then scan the account for any other unfamiliar devices.

Here’s the cleanup sequence:

1. If the member still has another working device, the cleanest option is having them [revoke the lost device themselves](/en/guide/devices#revoke). When an admin needs to step in, open **Members** (**People & devices** on Windows), expand the target device, and carefully verify the full fingerprint, device ID, and account ID:
   - Mac — Open **Check device and account details**.
   - Android — Open **Account and device IDs**.
   - Windows — Open **Check fingerprint and IDs**.
2. **To disable only that single device, choose Ban Device** (if it’s already marked revoked, skip ahead to step 3). Any other active, unrevoked devices on the account can still sign in.
3. Refresh and audit the account’s remaining devices and pending requests. Keep in mind that revoking one device doesn’t automatically revoke devices it previously paired, nor can it pull back files, keys, or recordings already received.

**When should you use Ban Account?** Even after every device is revoked, an activated account can still submit a recovery request. Use **Ban Account** only when you mean to permanently shut down the entire account and block all future recovery—which is why you may also see the button next to an already-revoked device.

To help prevent accidental lockouts, the server rejects any action that would remove the last eligible administrator. Still, the database only knows which devices remain eligible—not whether one of those devices is physically in your hands.

**Just want to drop a friend’s verification?** Remove trust under Friends instead—that leaves their sign-in and active calls untouched. To [delete your own account](/en/guide/devices#delete-account), use your personal settings.

### Reset a member’s nickname {#nickname}

Under Members, expand one of the account’s devices, select nickname reset, and verify the **account ID** before confirming. The server assigns an unused eight-character alphanumeric name (admins can’t pick a custom replacement). The member can still [rename themselves](/en/guide/audio-and-profile#profile) afterward, and existing verifications and private notes stay intact. Because banned accounts continue to hold their nicknames, resetting a banned account’s name frees the old nickname without lifting the ban.

## End maintenance by hand {#maintenance}

1. Give members time to save files and wrap up pairing and calls. Open **Maintenance** on Apple devices or Windows—or **Server → Maintenance window** on Android—enter an estimated duration from 1 to 1440 minutes, and select **Start Maintenance** and confirm. **Maintenance takes effect immediately.**
2. Active waiting reservations are cleared, and new room joins and new attachment reservations are paused. People already in a room can finish talking, chatting, and rotating keys, and already-reserved files keep their original deadlines. Sign-in, registration, and admin actions continue under their normal rules.
3. Once activity has cleared, [stop the services for an upgrade](/en/hosting/maintenance#stop) or [renew the certificate](/en/hosting/renewal). Remember that the duration estimate is purely informational—**neither the timer expiring nor a service restart will reopen the site automatically.**
4. When the server is back up, sign in as admin, verify site identity and health, select **End Maintenance** and confirm, and finish by [testing a call with two accounts](/en/hosting/verification#first-room).

<ClientShot screen="mac-maintenance" alt="Mac maintenance settings with maintenance off, an estimate of 30 minutes, Start Maintenance and server details" caption="30 means half an hour from now. Apple and Android also let you update the remaining estimate during maintenance." />

This screen also doubles as a quick status view for your server address and certificate dates (on Windows, open **Identity and server details** to inspect the site ID and root fingerprint). Whenever the online certificate nears expiry, schedule your [annual renewal](/en/hosting/renewal#prepare) early—your public HTTPS certificate renews on its own independent schedule.

[Approvals](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/registration.go) · [Rooms](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/rooms.go) · [Revocations and bans](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) · [Maintenance](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/maintenance_window.go)
