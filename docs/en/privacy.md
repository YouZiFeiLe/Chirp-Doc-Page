---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2027-01-01T02:19:59+08:00'
description: "Learn what your Chirp site can see, why the app contacts time and update services, how to clear a device or delete an account, and whom to contact."
---

# Privacy and distribution

**Your account is stored on the site you joined.** Chirp has no preset public chat server. The project developer keeps no central copy of site accounts, keys or conversations. Before joining, ask whoever invited you who runs the site, how long they keep logs and backups, and how to reach them.

[Clear a device or delete an account](#delete) · [Who sees what](#visibility) · [Microphone and files](#permissions) · [Time and update checks](#updates) · [Contact](#contact) · [Store distribution](#distribution)

This guide draws on the [December 31, 2026 privacy policy](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md#english) and the apps themselves. It covers the official macOS, iOS, iPadOS, Windows and Android apps and feedback submitted to the project. Modified builds may handle data differently. [Policy history](https://github.com/YouZiFeiLe/Chirp/commits/main/PRIVACY.md)

## Sign out, clear a device or delete an account? {#delete}

**Replacing a phone? [Pair the new one](/en/guide/devices#pair) and try signing in first.** If you’re passing on the old phone, [revoke it](/en/guide/devices#revoke) from the new one and clear the old phone’s data.

| Your goal | What to do | What stays |
| --- | --- | --- |
| Take a break | Sign out | The local identity and site account remain |
| Clear this device | [Clear all local accounts](#local) in sign-in settings | Site accounts and device registrations remain. Clear separate files and logs yourself |
| Leave one site for good | Sign in and choose [**Delete account**](#account) | All devices lose access to this account. Accounts on other sites are unaffected |

### Clear all accounts on this device {#local}

**Waiting for approval? Keep the local data.** Clearing it also removes the application record. After approval, [activate the account](/en/guide/first-call#activate) on the device that applied before clearing its data. For each ordinary member account, have another device that can sign in, or a working [recovery kit](/en/reference/chirpkey#find) and an administrator who can approve recovery.

::: warning Are you the only administrator?
[Pair a spare device](/en/guide/devices#pair), sign in and check that you can manage the site from it before clearing this one. Recovery requires administrator approval. With only a backup and password, you may have no one left to approve your request.
:::

**Clearing removes local identities, connection and trust records, pending applications, pairing records and cached attachments for all sites on this device.**

Make sure you have another way to sign in or [recover each account](/en/guide/devices#recover). Then open settings on the sign-in screen.

- **Mac, iPhone and iPad** — Choose **Clear All Accounts on This Device**. Select the checkbox on Mac or turn on the switch on iPhone or iPad. Then select **Clear All Account Data**.
- **Android** — Choose **Clear local account data**. Turn on **I can sign in to or recover each account another way**. Tap **Unlock and clear** and follow the system prompts.
- **Windows** — Choose **Clear all local accounts**, type `Chirp` exactly as shown, then select **Clear permanently**.

**Did the app report that clearing failed?** Some data may already be gone. Keep the device with you, try again in the sign-in settings and confirm the cleanup succeeded before handing it over.
### Permanently delete the current site account {#account}

If you’re in a call, save any files you need first. Choose **Delete account** under **Me** on phones and tablets, **Account Settings** on Mac, or **My account** or **System settings** on Windows. **Check the site and account ID.** Even a backup cannot restore the account. On a compatible server, acknowledge this with the switch on iPhone or iPad, or the checkbox on other platforms. Confirm permanent deletion, then authenticate on your device. The site must keep at least one working administrator account. [Steps and possible outcomes](/en/guide/devices#delete-account)

<ClientShot screen="mac-delete" alt="Mac deletion dialog showing the site, account ID, deletion scope and files to remove separately" caption="This is permanent deletion after sign-in. To keep the account on a new computer, cancel and pair the new device." />

- **After the server confirms deletion**, the client clears this local identity. The site removes the profile, registered devices, applications, avatar, synced data, uploaded attachments and recipient records. Encrypted files in use are cleaned up after they close. To prevent reuse, the site keeps digests of account IDs, device IDs and public keys indefinitely, without associated profile data. [Server deletion code](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go)
- **If the account was deleted but local cleanup failed**, check for remaining records on this device. Take care to preserve other accounts.
- **If you received no confirmation**, your device keeps the identity and disables automatic sign-in. **Keep your backups and check privately with the administrator first.**

Once you know the site account was deleted, manually remove recovery files, passwords, cloud copies and identities on your other devices. Separately saved files and recipients’ copies remain.

## Who can see what? {#visibility}

| Information | Who has access |
| --- | --- |
| Applications, account and device IDs, public keys and device certificates | The site uses these to approve requests, check sign-ins and manage devices. Other site members can see your nickname, optional avatar and some device details |
| Friend verification records and private notes | These sync in encrypted form through the site to your own devices. See [which verification relationships are visible in a room](/en/reference/security#visibility) |
| Text, voice content, files and descriptions | End-to-end encrypted. Admitted recipients can read or hear the content even before manual verification. They can save, screenshot or record it |
| Connection and delivery details | The site, reverse proxy and LiveKit service handle IP addresses, presence, room membership, tracks, timing, sizes and delivery status as needed. The first Opus byte of each audio frame is visible |

Site operators manage applications, security records, operational logs and backups. For existing accounts, the standard server keeps device revocations and account bans to prevent old access from returning. Ask your operator about retention and deletion.

::: details Local identity and system authentication
Devices keep connection details, sign-in preferences, language and audio settings. Apple clients use the system Keychain for device private keys, sync keys and pending identities. Windows uses the current user’s Data Protection API (DPAPI) with optional Windows Hello protection. Android encrypts local identities and pending applications with Android Keystore keys. Unlocking uses system biometrics or the screen lock. Chirp receives the result of system authentication without reading fingerprint or face templates.
:::

## Microphone, photos and files {#permissions}

- **Mute your mic when you want privacy.** Joining a call normally tries to turn the mic on. You can decline permission and listen. Locking your phone or turning input volume down to zero can leave capture active. So can voice activation while it waits for speech. The [local mic test](/en/guide/audio-and-profile#test) keeps up to the last three seconds in memory for playback.
- **The app reads QR codes locally.** You can also import an image or type a connection code. Your chosen avatar goes to the site. Selecting a chat attachment starts encrypted delivery, so check who’s in the room first.
- **Registration creates two files.** Windows saves them to Documents. Apple devices put both files in the folder you choose. On Android choose each location separately. Once Chirp verifies the backup, keep the `.chirpkey` apart from the plaintext password `.txt` and check for synced copies. [Steps by platform](/en/guide/first-call#backup)
- **A local site** may require local network access. Manage it in Privacy & Security on Apple devices or in app permissions from Android 17 onward. Revoking access affects connections that rely on it. [Android client](/en/clients/android#permissions) · [Android local network permission](https://developer.android.com/privacy-and-security/local-network-permission)

### How long do files and logs last? {#retention}

Leaving clears the current chat and draft, stops transfers and releases file keys. Uploads and downloads share a **15-minute** window at most, starting when the standard server first sets aside space for the file. Cleanup follows. Clearing the encrypted cache leaves separately saved copies intact. [Find the cache on each platform](/en/guide/chat#save)

[Diagnostic logging](/en/reference/chirplog) is off by default. When enabled it records times, versions, errors and call performance locally, with a rolling 24-hour window. There’s no automatic upload. Logs exclude account IDs, messages, audio and keys. Stop, clear or export in **Log management** on Apple devices or **Diagnostics** on Windows and Android. **Exported `.chirplog` files are unencrypted.** Delete them separately when you’re done.

## Why is there network traffic before I connect? {#updates}

**Time checks** may happen before your first connection. Clients contact `time.windows.com`, `ntp.aliyun.com` and `time.cloudflare.com` over UDP port 123. Time services can see your IP address and the request time. Requests omit your account, connection code and messages.

| Client | Time checks | Download site at launch |
| --- | --- | --- |
| iPhone, iPad, Mac App Store build | While sign-in or pairing is in the foreground | No check |
| Direct Mac download | While sign-in or pairing is in the foreground | Automatic, up to three retries on failure |
| Windows | At launch and periodically while running | Automatic, up to two retries on failure |
| Android | On entering the foreground and periodically while there | Automatic, up to two retries on failure |

**Update checks** fetch a public list from `getchirp.youzifeile.com/api/releases` and compare versions on your device. The download site and its network provider Cloudflare can see your IP address and the time. Requests omit the installed version, account, connection code and messages. Windows, Android and direct-download Mac builds support manual checks in Settings. The direct Mac build also has a Chirp menu command. Your browser opens only when you choose to visit the download page.

[Mac update code](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/MacReleaseChecker.swift) · [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/ReleaseChecker.cs) · [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/ReleaseChecker.kt)

## Who should I contact? {#contact}

- **Site account, access to data, corrections or deletion** — Contact the administrator privately through the invitation channel. The developer cannot read, change or delete data on independent sites for you.
- **App problems or general privacy questions** — [GitHub Issues](https://github.com/YouZiFeiLe/Chirp/issues) are public. Use fictional examples and include app and system versions and steps to reproduce the problem.
- **Suspected software vulnerability** — Follow the [security policy](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md#english) and [report privately on GitHub](https://github.com/YouZiFeiLe/Chirp/security/advisories/new). If a site is affected, tell its operator privately as well.

Keep real connection and pairing codes, recovery files, passwords, private keys, raw logs and other people’s communications out of submissions. Project links open GitHub. Maintainers see your GitHub username and the content you volunteer so they can respond. Records may remain in project history. Edit or delete your own comments or ask a maintainer for help. [GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)

Under the [project privacy policy](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md#english), Chirp displays no ads, sells no personal information and uses no cross-app tracking or third-party advertising analytics. Third-party components may process data only for the stated purposes. Providers acting on the developer’s behalf must offer at least the same level of protection.

## Apple distribution and open-source licensing {#distribution}

The developer plans to offer the official apps free on the Mac App Store and App Store. Check your local store for availability or see [other installation options](/en/guide/clients). The [distribution statement](https://github.com/YouZiFeiLe/Chirp/blob/main/APP_STORE_DISTRIBUTION.md#english) covers testing, signing, hosting, delivery and updates for the developer’s official Apple builds where they hold the necessary rights. Store builds use the end-user agreement provided for that version. If there is no custom agreement, [Apple’s standard agreement](https://www.apple.com/legal/internet-services/itunes/dev/stdeula/) applies.

The [AGPL-3.0-only license](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE) for original open-source code in the public repository stays in place. Separately marked files and third-party components keep their own licenses. Contributing code grants no automatic extra permission. Other publishers receive no additional store rights from this arrangement. [Compliance and use](/en/compliance)

For MPL 2.0 Rust components on Apple devices, open **Licenses → ChirpMLS · Rust**, find the component and check its **Source** link. Look under **Licenses → Rust · OpenMLS** on Windows or **Third-party licenses → Rust · OpenMLS** on Android.
