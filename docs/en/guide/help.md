---
createdAt: '2026-12-31T20:18:29+08:00'
updatedAt: '2027-01-01T01:28:16+08:00'
description: "Start with the last thing that worked. Troubleshoot invites, sign-in, waiting, missing audio and dropped calls in Chirp."
---

# Where did you get stuck?

Hold off on reinstalling or clearing accounts. This device may hold your only copy of a pending request, a local identity or a file you haven’t saved yet.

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

1. **Check the invite.** A site link starts with `chirp://connect`. [Paste the whole link or scan the code](/en/guide/first-call#connect) on Chirp’s connection screen. If you only have a web address, ask the admin for a [fresh invite](/en/hosting/verification#invite). A `chirp://pair` code is for linking your own device.
2. **Check the site.** Stop if the address or root fingerprint differs, or Chirp warns about a changed identity or an older configuration. Use a familiar contact method to check with the admin. Keep your existing records. The admin can [check site backups and certificate history](/en/hosting/maintenance#three-histories).
3. **Just this device?** Try a different network. For a version mismatch, [check your app version](/en/guide/clients) and ask which version the site runs. If several people can’t connect, ask the admin to [check DNS, certificates and the proxy](/en/hosting/troubleshooting#https).

## I connected. Why can’t I sign in? {#login}

| What you see | What to try first |
| --- | --- |
| Approval pending or status unknown | Use **Check Status** on the device that submitted the request. Privately compare the [request ID and full device fingerprint](/en/guide/first-call#fields) with the admin |
| Server can’t find the request | Keep your local record. Check the site and only resubmit the original request after confirming the server didn’t get it |
| New registration declined | The backup for this registration is no longer valid. Follow the prompt to remove just that declined request locally and register again. Keep any pending request |
| Nickname unavailable | Choose another nickname and resubmit. Keep your verified backup |
| Recovery declined | **Keep your original recovery file and password.** Check with the admin. To apply again, follow the prompt to remove only the declined recovery request on this device |
| Registration approved | [Activate and sign in](/en/guide/first-call#activate) on the device that applied. A new phone can’t perform that first activation |
| Clock offset or network time unavailable | Turn on automatic date and time, then retry. If the offset exceeds two seconds or the time service is unreachable, try a network that allows network time requests over UDP 123 |
| Automatic sign-in failed or another device is online | Make sure you recognize the device. Save the files you need there first. [Signing in here](/en/guide/devices#sign-out) with the same account ends the other session and call |
| Pairing was interrupted | [Check for an identity waiting to be collected](/en/guide/devices#interrupted) on the new device before scanning again |
| Can’t unlock a local identity | Unlock the device and check your system credentials. Keep the data while you [look into pairing or recovery](/en/guide/devices) |

## Which password opens a room? {#room}

**Use the password for that room.** Ask the admin for it. The `.txt` file you saved at registration contains your account recovery password. It won’t open a room. Keep it private, even from the admin.

<div class="shot-pair">
  <ClientShot screen="ios-register" alt="An iPhone registration screen confirms that the recovery file and password file were saved and checked" caption="These two files let you recover your account. Keep them in separate places." />
  <ClientShot screen="ios-locked" alt="Sunset Cinema on iPhone with a room password field above the member list" caption="Use the password for Sunset Cinema. Changing it cancels pending joins. If you were waiting, try again with the new password. If you’re already in, keep talking." />
</div>

- **Full or waiting.** The ten spots include [people waiting to join](/en/guide/rooms-and-friends#join). If it’s full, wait for a spot. While you’re waiting, you can’t hear or speak to anyone in the room. If it times out, try again from the room list.
- **Maintenance.** Maintenance cancels pending joins. Try again from the room list when it ends. If the estimate has passed, ask the admin to [check whether maintenance has ended](/en/hosting/admin-console#maintenance).
- **Verification incomplete.** You can still talk. Save private topics for later and [verify each pair of devices](/en/guide/rooms-and-friends#verify). If you’ve checked everyone, ask the others to check each other.
- **Security alert.** Stop sending, leave the room and check device access. Contact the admin if needed. [What the different warnings mean](/en/guide/rooms-and-friends#status)

## No sound. Who can hear whom? {#sound}

**Others can’t hear me.** Check that you’re unmuted. Check system recording permission and the input device. On Mac and Windows, also check Chirp’s mic volume. If only quiet words drop out, [lower the voice activation threshold](/en/guide/audio-and-profile#threshold). Still silent? Save files you need, leave the room and [test your mic locally](/en/guide/audio-and-profile#test).

**I can’t hear anyone.** Check whether playback is paused. Make sure the sound goes to the headphones or speaker you’re actually using. Check your device volume. On Mac and Windows, also check Chirp’s playback volume. Use room chat to ask your friends what they hear.

**I can’t hear one person.** Ask them to say something. Open their details and [check whether you’ve set them to 0%](/en/guide/audio-and-profile#one). Ask them to check their mic.

**Everyone can send messages but nobody can hear anyone.** Chat and voice take different network paths. Tell the admin if a network change helped or if the whole room is silent. Ask them to [check the media address and UDP 7882](/en/hosting/troubleshooting#media).

## Why did I suddenly leave the room? {#dropped}

- If the voice connection drops, check your network and rejoin. If this happens often or affects several people at once, ask the admin to [check the media connection](/en/hosting/troubleshooting#media).
- A phone call, another app taking over recording, or a Windows screen lock or sleep can interrupt a call. Clear any system prompt and [follow the steps for your device](/en/guide/audio-and-profile#background). Check the list before rejoining. Chirp tries to turn on your mic when you connect.
- If the app says you signed in elsewhere, [check your devices](/en/guide/devices#revoke). Contact the admin promptly about any device you don’t recognize.
- For identity or access warnings, keep the exact error message. Check that the account and device are still authorized. **A recovery file can’t lift a ban.** Keep your local records while you investigate.

## What should I include when asking for help? {#report}

Here’s a sample you can adapt with your own time and symptoms.

> 8:15 pm UTC+8, iPhone, Chirp 2027.1.1 (build 1). We could both send messages. My friend could hear me, but I couldn’t hear them. Switching to cellular fixed it. No error appeared.

Add the OS version, steps and any error text. If logs are needed, use **Log management** on Apple devices or **Diagnostics** on Windows and Android. Enable recording, reproduce the issue once and turn recording back off. [Export and handle logs privately](/en/reference/chirplog).

**Don’t post logs, complete invites, screenshots with identifiers, pairing codes, recovery files or passwords.** Stop if someone asks for recovery material or wants you to scan a pairing code from a device you don’t own.
