---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp official five-platform client Privacy Policy (data handling, permissions, NTP checks, retention & cross-platform account deletion) and official Mac App Store / App Store distribution terms.
---

# Privacy & Official Store Distribution

This page brings together the two policy documents published in the Chirp repository—[`PRIVACY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md) (updated `2026-12-27`) and [`APP_STORE_DISTRIBUTION.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/APP_STORE_DISTRIBUTION.md)—alongside the [Compliance & Legal Notice](/en/compliance).

## 1. Privacy Policy & Contact (`PRIVACY.md`)

This policy applies to the official Chirp clients for **macOS, iOS, iPadOS, Windows, and Android** maintained by [YouZiFeiLe](https://github.com/YouZiFeiLe), as well as feedback submitted to this project (modified builds may handle data differently).

**You choose the server.** Chirp is free, open-source software for self-hosted communication with **no default public server**. The developer does not operate a public chat service or hold a central copy of your accounts, keys, or conversations; every server is independently administered. Ask the person who invited you about the operator, privacy practices, and contact channel before joining.

### How the App Handles Data

| Activity | Data Handled & Boundaries |
| --- | --- |
| **Connecting & Signing In** | Local storage holds connection info and sign-in, language, and audio preferences. On Apple devices, the non-syncing system Keychain protects device private keys, account `sync_key`, and pending identities. On Windows, Chirp protects local identities with the current user’s [Data Protection API (DPAPI)](https://en.wikipedia.org/wiki/Data_Protection_API) and optional Windows Hello sign-in protection. On Android, keys in [Android Keystore](https://developer.android.com/privacy-and-security/keystore) encrypt local identities and pending requests, requiring biometric or device credential unlock. Chirp receives only the OS authentication result—never fingerprint or face templates |
| **Registration & Account Management** | Your chosen server receives applications, nicknames, account/device IDs, public keys, and device certificates for approval, sign-in, and device management. Nicknames, optional avatars, and certain device details are visible to members of the same server; verification records and private notes sync end-to-end encrypted through your server |
| **Calls, Messages & Files** | Room audio payloads, chat text, file contents, and file descriptions are end-to-end encrypted. Authorized room recipients can read them even prior to manual PQ-SAS verification, and recipients can always save files, screenshot, or record locally |
| **Network & Media Delivery** | Your server, reverse proxy, and LiveKit SFU process IP addresses, online status, room membership, tracks, timing, unpadded sizes, and delivery state for routing, access control, and troubleshooting; the 1-byte Opus TOC remains visible. E2EE does not hide all metadata |

### Permissions & External Connections

- **Microphone**: Requests mic ON by default when joining a room (you can still listen if denied). Capture may remain active while VAD is waiting or input volume is zero—always tap **Mute** to stop capture. Pre-call mic tests keep up to the last 3 seconds strictly in memory.
- **Camera, Photos & Files**: QR recognition runs on-device (image import and manual entry are also supported). Avatars go to your server; sent images and files are encrypted for the active recipient roster.
  - On **Windows**, registration automatically saves `.chirpkey` and a `.txt` containing the plaintext 20-character recovery password in `Documents`—move them to separate safe locations and check for copies created by cloud sync.
  - On **Apple devices and Android**, you pick the export destinations yourself (Android requires saving `.chirpkey` and the plaintext password `.txt` separately). You also choose where to save attachments and export logs.
- **Local Network**: Used only to connect to LAN servers you explicitly select. Manage this permission in Privacy & Security settings on Apple devices, or in app permissions on Android API 37+. Revoking access may stop LAN features from working.
- **NTP Time Checks (UDP 123)**: Chirp contacts `time.windows.com`, `ntp.aliyun.com`, and `time.cloudflare.com` over UDP 123 (potentially before your first server connection):
  - **Apple devices**: while the sign-in or device pairing screen is in the foreground;
  - **Windows**: at startup and periodically while running;
  - **Android**: on entering the foreground and periodically while foregrounded.
  - Time providers see only source IP and request time—**never Chirp accounts, connection links, or messages**.
- **No Ads or Tracking**: Chirp displays no ads, sells no personal data, and uses no cross-app tracking or third-party ad analytics. Integrated components process data only for the purposes listed here.

### Retention, Local Erasure & Cross-Platform Account Deletion

- **Chat & Attachments**: Leaving a room immediately clears that visit’s chat, drafts, and file keys. Clear the encrypted attachment cache manually in account settings on Apple devices, **System settings → Attachment cache** on Windows, or **My account → Storage & cache** on Android. Standard servers enforce a fixed 15-minute delivery window from initial reservation before cleanup.
- **Diagnostics (`.chirplog`)**: Off by default; records redacted local events on a rolling 24-hour window and never uploads automatically. Use **Log management** (**Diagnostics** on Android) to stop, clear, or export. Exported `.chirplog` files are unencrypted—manage and delete them separately.
- **Clearing Local Data**: Signing out keeps your device identity. To wipe local identities, pins, trust histories, pending applications, and attachment caches across all servers on this device, open sign-in settings and choose:
  - **Mac**: *Local data → Clear data*
  - **iPhone / iPad**: *Clear All Accounts on This Device*
  - **Windows**: *Local accounts → Clear all*
  - **Android**: *Clear all local data*
  - Make sure you still have another authorized device or valid backup first. Clear local diagnostics separately, and manage exported `.chirpkey`, password `.txt`, logs, and cloud copies manually.
- **Deleting a Server Account (All Four Platforms)**: On compatible `schema 102` servers, choose **Delete account** in **Me** on iPhone/iPad, **Account & Settings** on Mac, **My account** or **System settings** on Windows, or **My account** on Android. Review the server and identity and authenticate locally to confirm permanent deletion (the server must retain one active administrator).
  - Deletion removes your profile, device registrations, applications, avatar, synced data, uploaded attachments, and recipient rows, revoking access on all devices (in-flight ciphertext is cleaned up once closed). The server retains unlinked 48B hashes of account IDs, device IDs, and public keys indefinitely solely to prevent identity reuse.
  - Clients clear the local identity **only after receiving an explicit success receipt**; if the outcome is uncertain, the client preserves the local identity and turns off automatic sign-in so you can verify with your admin. Delete other devices’ local data, `.chirpkey`, password files, and cloud copies manually.
- **Server Records**: Clearing local data leaves server accounts intact. Operators manage server accounts, applications, logs, and backups; for existing accounts, standard servers retain device revocations and bans to prevent revoked identities from returning.

### Contact Channels

- **App questions & general privacy inquiries**: [GitHub Issues](https://github.com/YouZiFeiLe/Chirp/issues) (public—use fictional examples only; never post real connection links, pairing codes, `.chirpkey`, passwords, keys, raw logs, or others’ messages).
- **Security vulnerabilities**: Report privately via [GitHub Security Advisories](https://github.com/YouZiFeiLe/Chirp/security/advisories/new) (see the [project security policy](https://github.com/YouZiFeiLe/Chirp/security))—never in public issues.
- **Server-side account/data requests**: Delete your account in-app on any platform, or contact your independent server administrator privately; the developer cannot access or delete data on third-party servers.

## 2. Official Apple Store Distribution (`APP_STORE_DISTRIBUTION.md`)

### 1. Public Repository License Unchanged

Original open-source material in the [public Chirp repository](https://github.com/YouZiFeiLe/Chirp) remains licensed under **[GNU Affero General Public License v3.0 only (`AGPL-3.0-only`)](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE)**. Nothing in this arrangement alters the AGPL or restricts anyone’s rights to use, modify, or redistribute the code under AGPL.

### 2. Free Official Mac App Store & App Store Builds

To make installation and updates effortless for everyday friends, [YouZiFeiLe](https://github.com/YouZiFeiLe) plans to publish official Chirp builds for macOS, iOS, and iPadOS free of charge on the **Mac App Store** and **App Store**:

- The developer separately authorizes store testing, signing, hosting, delivery, and updates by Apple for code owned or separately licensed by the developer.
- Official store copies are governed by the developer’s EULA or, where none is specified, the [Apple Standard EULA](https://www.apple.com/legal/internet-services/itunes/dev/stdeula/), while bundled open-source dependencies remain under their own licenses.
- This separate grant covers **only official Apple builds submitted by the project developer**—it does not change the `AGPL-3.0-only` licensing of the Go server, Android/Windows clients, or public repository, nor grant store distribution rights to third-party publishers.

### 3. Third-Party Components & Contributions

- Bundled third-party libraries, models (e.g. RNNoise), icons, and assets remain owned by their respective holders; inspect full offline notices inside the app’s **Licenses** screen (for MPL 2.0 Rust crates, look up each crate’s `Source` URL under *ChirpMLS · Rust*).
- External contributors retain their copyrights; submitting a contribution does not imply separate store-distribution consent, and explicit permission is obtained whenever required before inclusion in official store builds.

---

**Upstream policy files**: [`PRIVACY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md) · [`APP_STORE_DISTRIBUTION.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/APP_STORE_DISTRIBUTION.md) · [Compliance & Legal Notice](/en/compliance)
