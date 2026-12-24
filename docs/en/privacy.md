---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: Chirp official client Privacy Policy (data handling, permissions, NTP checks, retention & account deletion) and official Mac App Store / App Store distribution terms.
---

# Privacy & Official Store Distribution

This page brings together the two policy documents published in the Chirp repository—[`PRIVACY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md) (updated `2026-12-23`) and [`APP_STORE_DISTRIBUTION.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/APP_STORE_DISTRIBUTION.md)—alongside the [Compliance & Legal Notice](/en/compliance).

## 1. Privacy Policy & Contact (`PRIVACY.md`)

This policy applies to the official Chirp clients for **macOS, iOS, and iPadOS** maintained by [YouZiFeiLe](https://github.com/YouZiFeiLe), as well as feedback submitted to this project (modified builds may handle data differently).

**You choose the server.** Chirp is free, open-source software for self-hosted communication with **no default public server**. The developer does not operate a public chat service or hold a central copy of your accounts, keys, or conversations; every server is independently administered.

### How the App Handles Data

| Activity | Data Handled & Boundaries |
| --- | --- |
| **Connecting & Signing In** | Local storage holds connection info and sign-in/language/audio preferences; device private keys, `sync_key`, and pending identities are stored in the non-syncing OS Keychain. Chirp receives only the result of Face ID / Touch ID / passcode authentication—never biometric templates |
| **Registration & Account Management** | Your chosen server receives applications, nicknames, account/device IDs, public keys, and device certificates for approval and login. Nicknames, optional avatars, and certain device details are visible to members of the same server; verification records and private notes sync end-to-end encrypted through your server |
| **Calls, Messages & Files** | Room audio payloads, chat text, file contents, and descriptors are end-to-end encrypted. Authorized room recipients can read them even prior to manual PQ-SAS verification, and recipients can always save files, screenshot, or record locally |
| **Network & Media Delivery** | Your server, reverse proxy, and LiveKit SFU process IP addresses, online status, room membership, tracks, timing, unpadded sizes, and delivery state for routing and access control; the 1-byte Opus TOC remains visible. E2EE does not hide all metadata |

### Permissions & External Connections

- **Microphone**: Requests mic ON by default when joining a room (you can still listen if denied). Capture may remain active while VAD is waiting or input gain is zero—always tap **Mute** to stop capture. Pre-call mic tests keep up to 3 seconds strictly in memory.
- **Camera, Photos & Files**: QR recognition runs on-device (manual paste and image import are also supported). Avatars go to your server; sent images and files are encrypted for the active recipient roster; exports go solely where you choose.
- **Local Network**: Used only to connect to LAN servers you explicitly select, revocable anytime in system Privacy & Security settings.
- **NTP Time Checks (UDP 123)**: Whenever sign-in or device pairing is in the foreground, Chirp checks `time.windows.com`, `ntp.aliyun.com`, and `time.cloudflare.com` (possibly before connecting to any site). Time providers see only source IP and request timestamp—**never Chirp accounts, connection links, or messages**.
- **No Ads or Tracking**: Chirp shows no ads, sells no personal data, and includes no cross-app tracking or third-party ad analytics.

### Retention, Local Erasure & Account Deletion

- **Chat & Attachments**: Leaving a room immediately clears that visit’s chat, drafts, and file keys. Standard servers enforce a fixed 15-minute delivery window from initial reservation before cleanup.
- **Diagnostics (`.chirplog`)**: Off by default; records redacted local events on a rolling 24-hour window and never uploads automatically. Exported `.chirplog` files are unencrypted—manage and delete them separately.
- **Clearing Local Data**: Signing out keeps your device identity. Clearing local data from sign-in settings wipes local identities, pins, histories, and caches across all servers (leaving server accounts and `.chirplog` untouched).
- **Deleting a Server Account**: On compatible `schema 102` servers, macOS users can permanently delete their account under **Account & Settings → Delete Account** (subject to retaining at least one usable admin). Deletion wipes profile, devices, applications, avatar, synced data, uploads, and recipient rows, keeping only unlinked 48B identifier/key hashes to prevent reuse. Delete other devices, offline `.chirpkey` files, and password `.txt` copies manually.

### Contact Channels

- **App questions & general privacy inquiries**: [GitHub Issues](https://github.com/YouZiFeiLe/Chirp/issues) (public—use fictional examples only; never post real connection links, `.chirpkey`, passwords, keys, or raw logs).
- **Security vulnerabilities**: Report privately via [GitHub Security Advisories](https://github.com/YouZiFeiLe/Chirp/security/advisories/new)—never in public issues.
- **Server-side account/data requests**: Contact your independent server administrator privately; the developer cannot access or delete data on third-party servers.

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
