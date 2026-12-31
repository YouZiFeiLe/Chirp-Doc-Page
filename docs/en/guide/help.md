---
createdAt: '2026-12-31T20:18:29+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Start from the last step that worked to troubleshoot invites, sign-in, waiting queues, missing audio, and dropped calls in Chirp."
---

# Where did you get stuck?

**Hold off on reinstalling or clearing accounts.** This device may hold the only copy of a pending request, a local identity, or a chat file you haven’t saved yet.

| How far did you get? | Check next |
| --- | --- |
| I have an invite but can’t connect | [Invite, site identity and versions](#connect) |
| I connected but can’t sign in | [Approval, clock and sign-in](#login) |
| I see the room but can’t get in | [Passwords, waiting and maintenance](#room) |
| I joined but there’s no sound | [Who can hear whom?](#sound) |
| My call ended suddenly | [Phone calls, device changes and access](#dropped) |
| A message or file didn’t arrive | [Uncertain sends](/en/guide/chat#send-status) · [Downloads, receipts and expiry](/en/guide/chat#transfer) |

[Look up an error](/en/reference/error-codes) · [Troubleshoot a server as an admin](/en/hosting/troubleshooting)

## My invite won’t open or the site looks different {#connect}

1. **Make sure it’s a site invite.** A site link begins with `chirp://connect`, and you open it by [pasting the whole link or scanning the code](/en/guide/first-call#connect) on Chirp’s connection screen. If someone only sent a plain web URL, ask the admin for a [fresh invite](/en/hosting/verification#invite); a `chirp://pair` code is strictly for linking your own devices.
2. **Stop if the site identity looks wrong.** Whenever the address or root fingerprint doesn’t match—or Chirp warns about a changed identity or older configuration—pause and keep your existing records untouched. Reach out to your admin over a familiar channel so they can [check site backups and certificate history](/en/hosting/maintenance#three-histories).
3. **See whether it’s just your device or everyone.** If only this device can’t connect, try another network; if Chirp reports a version mismatch, [check your app version](/en/guide/clients) and ask what the server is running. If several people are locked out at once, ask the admin to [check DNS, certificates and the proxy](/en/hosting/troubleshooting#https).

## I connected. Why can’t I sign in? {#login}

| What you see | What to try first |
| --- | --- |
| Approval pending or status unknown | Select **Check Status** on the device that submitted the request, and privately compare the [request ID and full device fingerprint](/en/guide/first-call#fields) with the admin |
| Server can’t find the request | Keep your local record intact; confirm you’re on the right site, and resubmit the original request only after verifying the server never received it |
| New registration declined | The backup from that registration is no longer valid—follow the prompt to remove just that declined request locally and register fresh (leave any pending request alone) |
| Nickname unavailable | Pick another nickname and resubmit; your verified backup stays valid |
| Recovery declined | **Keep your original recovery file and password.** Ask the admin why it was declined; when you’re ready to apply again, follow the prompt to remove only the declined recovery request on this device |
| Registration approved | [Activate and sign in](/en/guide/first-call#activate) on the original device that applied—a different phone can’t perform first activation |
| Clock offset or network time unavailable | Turn on automatic date and time and try again; if the offset exceeds two seconds or the time service is blocked, switch to a network that allows NTP over UDP 123 |
| Automatic sign-in failed or another device is online | Confirm you recognize that device and save any needed files there first—[signing in here](/en/guide/devices#sign-out) with the same account ends the other session and call |
| Pairing was interrupted | [Check for an identity waiting to be collected](/en/guide/devices#interrupted) on the new device before scanning another code |
| Can’t unlock a local identity | Unlock the device and check your system credentials; keep local data untouched while you [review pairing or recovery options](/en/guide/devices) |

## Which password opens a room? {#room}

**Enter the room password set for that room**—ask your admin for it. The `.txt` file you saved at registration holds your account recovery password; it won’t open any room, and you should never share it even with the admin.

<div class="shot-pair">
  <ClientShot screen="ios-register" alt="An iPhone registration screen confirms that the recovery file and password file were saved and checked" caption="These two files let you recover your account. Keep them in separate places." />
  <ClientShot screen="ios-locked" alt="Sunset Cinema on iPhone with a room password field above the member list" caption="Use the password for Sunset Cinema. Changing it cancels pending joins. If you were waiting, try again with the new password. If you’re already in, keep talking." />
</div>

- **Full or waiting.** A room’s ten spots include [people waiting to join](/en/guide/rooms-and-friends#join). Wait for an opening—while you’re queued you can’t hear or speak, and if the wait times out, just try again from the room list.
- **Maintenance.** Maintenance cancels everyone in the queue, so rejoin from the room list once it finishes. If the scheduled window has already passed, ask your admin to [check whether maintenance has ended](/en/hosting/admin-console#maintenance).
- **Verification incomplete.** You can still talk—just hold off on private topics until everyone [verifies each pair of devices](/en/guide/rooms-and-friends#verify). Once your own checks are done, nudge the rest of the room to check each other too.
- **Security alert.** Stop sending, leave the room, inspect device access, and contact the admin if needed. [What the different warnings mean](/en/guide/rooms-and-friends#status)

## No sound. Who can hear whom? {#sound}

**Others can’t hear me.** Confirm you’re unmuted, then check OS microphone permission and the selected input device (plus Chirp’s own mic slider on Mac and Windows). If only quiet starts of sentences get clipped, [lower your voice activation threshold](/en/guide/audio-and-profile#threshold). Still silent? Save any files you need, leave the room, and [run a local mic test](/en/guide/audio-and-profile#test).

**I can’t hear anyone.** Make sure playback isn’t paused, confirm audio is going to the headphones or speaker you’re actually wearing, and turn up both device volume and Chirp’s playback slider (on Mac and Windows). Use room chat to coordinate while you check.

**I can’t hear just one person.** Ask them to say something, open their member details to [make sure you didn’t set them to 0%](/en/guide/audio-and-profile#one), and have them double-check that their mic is live.

**Everyone can chat in text, but nobody can hear anyone.** Text and voice travel over different network paths. Let your admin know if switching networks helped or if the whole room is silent, and ask them to [check the media address and UDP 7882](/en/hosting/troubleshooting#media).

## Why did I suddenly leave the room? {#dropped}

- If the voice connection drops, check your network and rejoin; if drops happen repeatedly or knock several people out at once, ask the admin to [check the media connection](/en/hosting/troubleshooting#media).
- Incoming phone calls, another app grabbing the microphone, or locking/sleeping a Windows PC can all cut a call short. Clear any OS prompt and [follow the recovery steps for your platform](/en/guide/audio-and-profile#background)—glance at the roster before rejoining, and remember Chirp tries to unmute automatically on connect.
- If Chirp reports that you signed in elsewhere, inspect [your devices](/en/guide/devices#revoke) right away and alert the admin about anything you don’t recognize.
- For identity or access warnings, note the exact error wording and confirm that both your account and device are still authorized. **A recovery file can’t lift a ban**, so keep your local records intact instead of clearing data to troubleshoot.

## What should I include when asking for help? {#report}

Adapt this short note with your own time, setup, and symptoms—it gives your admin everything they need to narrow things down quickly:

> 8:15 pm UTC+8, iPhone, Chirp 2027.1.1 (build 1). We could both send messages. My friend could hear me, but I couldn’t hear them. Switching to cellular fixed it. No error appeared.

Include your OS version, the exact steps you took, and any error text verbatim. If logs are genuinely needed, open **Log management** on Apple devices or **Diagnostics** on Windows and Android, turn recording on, reproduce the issue once, and turn it right back off. [Export and handle logs privately](/en/reference/chirplog)

**Never post logs, complete invites, screenshots containing IDs, pairing codes, recovery files, or passwords publicly.** And if anyone asks for your recovery files or tries to get you to scan a pairing code from a device you don’t own, stop immediately.
