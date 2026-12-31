---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "See what a Chirp site can access, why clients contact time and update servers before sign-in, how to wipe a device or delete an account, and who handles data requests."
---

# Privacy and distribution

**Your account lives on the independent site that invited you.** Chirp operates no central public chat server, and the project developer never holds a central copy of site accounts, keys, or conversations. Before joining a site, ask whoever invited you three practical questions: who maintains it, how long they keep logs and backups, and how to reach them when you need help.

[Clear a device or delete an account](#delete) · [Who sees what](#visibility) · [Microphone and files](#permissions) · [Time and update checks](#updates) · [Contact](#contact) · [Store distribution](#distribution)

This page summarizes the [December 31, 2026 privacy policy](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md#english) alongside the official macOS, iOS, iPadOS, Windows, and Android clients and project feedback channels. Modified builds redistributed by third parties may handle data differently. [View policy history](https://github.com/YouZiFeiLe/Chirp/commits/main/PRIVACY.md)

## Sign out, clear a device or delete an account? {#delete}

**Upgrading to a new phone? [Pair the new device](/en/guide/devices#pair) and test signing in first.** Only once you’re ready to hand off the old phone should you [revoke it](/en/guide/devices#revoke) from the new device and wipe its local data.

| Your goal | Where to act | What remains afterward |
| --- | --- | --- |
| Step away temporarily | Sign out | Both your local identity and your site account stay intact |
| Wipe this device | [Clear all local accounts](#local) in sign-in settings | Site accounts and device registrations remain; remove exported files and logs separately |
| Leave a site permanently | Sign in and choose [**Delete account**](#account) | Every device loses access to this account; accounts on other sites are untouched |

### Clear all accounts on this device {#local}

**Waiting for registration approval? Do not clear local data yet**—wiping removes the pending application record as well. Wait until an administrator approves you and you [activate the account](/en/guide/first-call#activate) on the applying device first. For every active member account, confirm you have either another device that can sign in, or a verified [recovery kit](/en/reference/chirpkey#find) plus an administrator available to approve recovery.

::: warning Are you the only administrator?
Before clearing this device, [pair a spare device](/en/guide/devices#pair), sign in on it, and verify you can open the admin console. Account recovery requires administrator approval—holding only a backup file and password with no second signed-in admin device can lock you out permanently.
:::

**Clearing removes local identities, connection and trust records, pending applications, pairing records, and cached attachments across every site saved on this device.**

Once you’ve verified another sign-in or [recovery path](/en/guide/devices#recover) for each account, open settings on the sign-in screen:

- **Mac, iPhone, and iPad** — Choose **Clear All Accounts on This Device**, check the confirmation box on Mac (or toggle the confirmation switch on iPhone or iPad), and select **Clear All Account Data**.
- **Android** — Choose **Clear local account data**, enable **I can sign in to or recover each account another way**, tap **Unlock and clear**, and complete the system prompt.
- **Windows** — Choose **Clear all local accounts**, type `Chirp` verbatim, and click **Clear permanently**.

**If the app reports that clearing failed**, some records may have been removed while others remain. Hold onto the device, retry from sign-in settings, and confirm a clean wipe before handing the hardware over.

### Permanently delete the current site account {#account}

If you’re currently in a call, save any files you want to keep first. Choose **Delete account** under **Me** on phones and tablets, **Account Settings** on Mac, or **My account** / **System settings** on Windows. **Double-check the site address and account ID**—not even a backup can resurrect a deleted account. After reading the warning, toggle the confirmation switch on iPhone or iPad (or check the box on other platforms), confirm permanent deletion, and complete device authentication. The server must support account deletion, and every site must retain at least one working administrator. [Steps and possible outcomes](/en/guide/devices#delete-account)

<ClientShot screen="mac-delete" alt="Mac deletion dialog showing the site, account ID, deletion scope and files to remove separately" caption="This is permanent deletion after sign-in. To keep the account on a new computer, cancel and pair the new device." />

- **Only after the server confirms deletion** does the client remove this local identity. On the server side, the site deletes your profile, registered devices, applications, avatar, encrypted sync data, uploaded attachments, and recipient records; encrypted files still open are scheduled for removal once closed. To prevent retired identities from being reused, the server retains irreversible digests of account IDs, device IDs, and public keys indefinitely, detached from any profile information. [Server deletion code](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go)
- **If the server deleted the account but local cleanup failed**, inspect this device for leftover records while taking care not to disturb accounts on other sites.
- **If the connection dropped before confirmation arrived**, the client keeps your local identity and disables automatic sign-in. **Keep your backups intact and verify privately with the site administrator first.**

Once deletion is confirmed, manually remove recovery files, plain-text passwords, cloud-synced copies, and identities on your other devices. Files exported outside Chirp and copies saved by other participants remain unaffected.

## Who can see what? {#visibility}

| Data category | Who can access it |
| --- | --- |
| Applications, account and device IDs, public keys, and device certificates | Used by the site to review signups, validate logins, and manage devices. Other site members can see your nickname, optional avatar, and limited device details |
| Friend verification records and private notes | Synced through the site to your own devices in encrypted form. For what’s visible inside a call, see [room verification visibility](/en/reference/security#visibility) |
| Messages, voice payloads, files, and file descriptions | End-to-end encrypted. Admitted room members can read or hear content even before manual verification, and recipients can save, screenshot, or record on their own devices |
| Connection and delivery metadata | The site, reverse proxy, and LiveKit service process IP addresses, online presence, room membership, tracks, timestamps, sizes, and delivery status as required to operate. The first Opus byte of each voice frame is also visible on the wire |

Site operators control signup records, security logs, operational logs, and database backups. For active accounts, the standard server keeps device revocations and account bans so revoked access cannot return. Check directly with your site operator regarding retention periods and deletion policies.

::: details Local identity storage and system authentication
Each client stores connection settings, sign-in preferences, language, and audio configuration locally. For secrets: Apple clients rely on the system Keychain for device private keys, sync keys, and pending identities; Windows uses the current user’s Data Protection API (DPAPI) with optional Windows Hello sign-in protection; and Android encrypts local identities and pending requests using Android Keystore keys unlocked via system biometrics or screen lock. Chirp receives only the pass/fail authentication result from the OS and never reads fingerprint or face templates.
:::

## Microphone, photos and files {#permissions}

- **Mute explicitly whenever you want privacy.** Joining a room attempts to unmute by default, though you can decline microphone permission and stay listen-only. Locking a phone, sliding input volume to zero, or letting voice activation wait for speech can all leave audio capture running. The [local mic test](/en/guide/audio-and-profile#test) buffers at most the last three seconds in memory for playback and never writes it to disk.
- **QR scanning runs strictly on-device**, and you can equally import a QR image or paste a connection code. Your profile avatar is uploaded to the site, and picking a chat attachment starts encrypted transmission immediately—check who is in the room before confirming a file.
- **Registration produces two backup files**: Windows writes both to Documents, Apple saves both into one folder you pick, and Android prompts for each location separately. Once Chirp verifies the backup, move the `.chirpkey` file apart from the plain-text `.txt` password file and check whether cloud storage synced a copy. [Backup steps by platform](/en/guide/first-call#backup)
- **Connecting to a local-network site** may prompt for local network permission, managed in Privacy & Security on Apple devices or app permissions starting in Android 17. Revoking it disrupts connections that depend on local discovery or routing. [Android client notes](/en/clients/android#permissions) · [Android local network permission](https://developer.android.com/privacy-and-security/local-network-permission)

### How long do files and logs last? {#retention}

Leaving a room clears the current chat history and drafts, cancels active transfers, and discards file keys. On the standard server, uploads and downloads share a hard **15-minute** ceiling starting when space is first reserved for the file, after which cleanup runs automatically. Wiping the local encrypted cache never deletes copies you or others exported separately. [Find the attachment cache on each platform](/en/guide/chat#save)

[Diagnostic logging](/en/reference/chirplog) is off by default. When turned on, it records timestamps, build versions, error codes, and call performance locally on a rolling 24-hour window with no automatic uploads, excluding account IDs, message content, audio, and keys. Stop, clear, or export logs under **Log management** on Apple devices or **Diagnostics** on Windows and Android. **Exported `.chirplog` files are unencrypted**, so delete them once troubleshooting is done.

## Why is there network traffic before I connect? {#updates}

**Time checks** can run before your first site connection so local clock skew doesn’t break handshakes or credentials. Clients query `time.windows.com`, `ntp.aliyun.com`, and `time.cloudflare.com` over UDP port 123; those time servers see only your source IP address and request timestamp, never an account, invite code, or message.

| Client | When time checks run | Update check at launch |
| --- | --- | --- |
| iPhone, iPad, Mac App Store build | While sign-in or pairing is in the foreground | None |
| Direct Mac download | While sign-in or pairing is in the foreground | Automatic, up to three retries on failure |
| Windows | At launch and periodically while running | Automatic, up to two retries on failure |
| Android | On entering the foreground and periodically while there | Automatic, up to two retries on failure |

**Update checks** fetch a public release manifest from `getchirp.youzifeile.com/api/releases` and compare versions strictly on your device. The download host and its network provider Cloudflare see your IP address and request time, while the request omits your installed version, account, connection code, and messages. Windows, Android, and direct-download Mac builds support manual checks in Settings (plus the Chirp menu on direct Mac builds). Your browser opens only if you click through to the download page.

[Mac update code](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/MacReleaseChecker.swift) · [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/ReleaseChecker.cs) · [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/ReleaseChecker.kt)

## Who should I contact? {#contact}

- **Account access, data requests, corrections, or deletion** — Reach out privately to your site administrator through the channel where you received your invite. The project developer cannot read, modify, or delete data stored on independent sites.
- **App bugs or general privacy questions** — File them on public [GitHub Issues](https://github.com/YouZiFeiLe/Chirp/issues) using fictional examples alongside your client version, OS version, and reproduction steps.
- **Suspected security vulnerabilities** — Follow the [security policy](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md#english) and submit a [private GitHub security advisory](https://github.com/YouZiFeiLe/Chirp/security/advisories/new). If a specific self-hosted site is affected, notify its operator privately as well.

Never include real connection codes, pairing codes, recovery files, passwords, private keys, raw diagnostic logs, or another person’s communications in any report. Following project links takes you to GitHub, where maintainers see your GitHub username and submitted content so they can respond; entries may remain in project history, though you can edit or delete your own comments or ask a maintainer for assistance. [GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)

Under the [project privacy policy](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md#english), official Chirp apps show no ads, sell no personal data, and include no cross-app tracking or third-party ad analytics. Third-party components may process data strictly for the purposes stated in the policy, and service providers acting on the developer’s behalf must maintain equivalent or stronger protections.

## Apple distribution and open-source licensing {#distribution}

The developer plans to distribute the official apps free on the Mac App Store and App Store—check your regional store for availability, or review [other official download channels](/en/guide/clients). The [Apple distribution statement](https://github.com/YouZiFeiLe/Chirp/blob/main/APP_STORE_DISTRIBUTION.md#english) covers only the developer’s own Apple builds where they hold the necessary rights, spanning testing, signing, hosting, delivery, and updates. Store releases follow the end-user agreement supplied with that release, or [Apple’s standard EULA](https://www.apple.com/legal/internet-services/itunes/dev/stdeula/) where no custom agreement is provided.

The [AGPL-3.0-only license](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE) governing original open-source code in the public repository remains unchanged, and separately marked files and third-party libraries keep their respective licenses. Contributing code does not automatically grant extra distribution rights, nor do other publishers inherit store distribution rights from this arrangement. [Compliance and use](/en/compliance)

To locate source links for MPL 2.0 Rust dependencies, open **Licenses → ChirpMLS · Rust** on Apple devices and follow the **Source** link for the matching version, **Licenses → Rust · OpenMLS** on Windows, or **Third-party licenses → Rust · OpenMLS** on Android.
