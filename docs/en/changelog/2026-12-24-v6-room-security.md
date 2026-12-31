---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2027-01-01T02:13:57+08:00'
search: false
description: "Archive. This source preview let people join a room and verify devices during the call. With the same members present, scheduled key changes could happen without interrupting the conversation."
---

# 2026.12.24.B1-alpha · Verify devices in the room

This source preview let people join a room and verify devices during the call. With the same members present, scheduled key changes could happen without interrupting the conversation.

::: info Archived notes
These details refer to the source at the time. [Current version](/en/changelog/) · [Install a client](/en/guide/clients) · [Start a site](/en/hosting/)
:::

> **Release Tag**: [`2026.12.24.B1-alpha`](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.24.B1-alpha) (Published · Source Preview · 2026-12-24 · **Breaking Release**)
> **Upstream Source**: [`YouZiFeiLe/Chirp @ bc5aacf`](https://github.com/YouZiFeiLe/Chirp/commit/bc5aacfd4771690644fb52c205fda297b09fe496)

The preview adopted schema `102` and `chirp-room-security-v1`. The server and clients had to move together. Check the [download page](https://getchirp.youzifeile.com/) for available installers.

## 1. Room Security v1 (`chirp-room-security-v1`) {#security}

- **Checking the protocol** — Each inner TLS 1.3 tunnel first sent `POST /session/profile` with the exact 32-byte deterministic CBOR profile `chirp-room-security-v1` and checked for an identical reply.
- **Bounded Finite CBOR-seq Directory (`POST /status/targets`)**: Replaced single-packet target lists (~97-account ceiling) with a chunked CBOR-seq stream (≤ 32 devices/part, ≤ 4,096 B/item, ≤ 8 MiB total, ≤ 2,048 accounts, ≤ 8,192 devices, ≤ 2,304 parts, 12s timeout) verified through `kind="end"` and clean EOF.
- **Trust Store v1 (~15.7× Capacity)**: Stored 48-byte `root_hash` instead of duplicating 2,592B ML-DSA-87 roots and raised plaintext capacity to `262,080 B` (~**1,506** single-device accounts), adding “Manage Unverified Devices” cleanup and **1–80 character account-level shared private notes**.
- **Recognizing new devices** — Eligible members could enter a room without becoming friends first. Clients saved a new device as `seen` only after a successful local OpenMLS `BUILD`.
- **In-Room-Only PQ-SAS & Room Security Levels**: Removed `chirp://verify`, friend search, and standalone member directories; friend SAS bound 6-field `room_context` inside the room. The server relayed encrypted `26B / 42B / 35B` reports. Green indicated full verification and amber indicated incomplete verification. A downgrade triggered a spoken warning and a pause in outgoing audio of up to `300 ms`.
- **Removing trust** — You could remove verification without dropping the call. This hid the note and changed the room’s verification status. The list of site bans and revoked devices was read-only.
- **Joining with a microphone** — Joining requested microphone activation by default. You could cancel while connecting. At the time, turning the Android screen off, closing the Mac main window or closing the Windows app to the tray muted the mic. Locking an iPhone or iPad only canceled pending activation. A live mic could stay on.

## 2. Fewer interruptions during scheduled key changes (`chirp-voice-tree-v2`) {#rotation}

- **Fewer pauses during scheduled key changes** — The C ABI added operations `70–76` (`TRUST_SET/READY/CHECK/VIEW` and `ROTATE_CHALLENGE/REPORT/ACTIVATE`). At 60 seconds, peers exchanged 32-byte challenges `Q` and 35-byte `rotate_boxes`. During a routine change, Go could include a valid first media permit in `switch.rotate_init`. An expired permit or a recovery round could leave `grant` empty. After activation the client could make up to three rapid renewals at intervals of 100, 200 and 300 ms.
- **Late voice frames** — The receiver used `chirp_voice_valid_source` to find each frame’s original `source_round[32]` and its remaining playback time in milliseconds. A new permit could not extend the deadline for an old frame.
- **Dependencies & Vectors**: Updated unmodified upstream `openmls` to rev `3f6a4748`, `pion/webrtc/v4` to `v4.2.30`, and `golang.org/x/crypto` to `v0.62.0`; added 7 new `room-security-v1` JSON vector suites; expanded `TestRoomDeniabilitySimulation` to cover 26B/42B encrypted trust reports; synced **103** client error codes.

## 3. Account Deletion, Independent Demo/Review Site & Coast Homepage {#accounts}

- **Account deletion on Mac** — Account & Settings → Delete Account used POST requests to `/account/delete/challenge` and `/account/delete` with a 60-second ML-KEM challenge. `409 LAST_ADMIN` protected the last active admin. The `erase_member` trigger cleared database records and freed the nickname. The site kept 48-byte hashes in `retired_identifiers` to prevent reuse. The server removed attachment files from disk after commit and automatically retried failed cleanup.
- **An uncertain deletion result on Mac** — The old gateway replied with an empty map and the Mac expected `null`. The app could report an uncertain result after the server had deleted the account. Keep local data and backups until the site administrator confirms deletion.
- **Independent Demo / App Review Site (`chirp init-demo` / `chirp serve --demo`)**: [`deploy/init-demo.sh`](https://github.com/YouZiFeiLe/Chirp/blob/bc5aacfd4771690644fb52c205fda297b09fe496/deploy/init-demo.sh) and [`deploy/compose.demo.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/bc5aacfd4771690644fb52c205fda297b09fe496/deploy/compose.demo.yaml) set up an isolated review site with pre-generated `Robin` (admin), `Wren` (member), and `Finch` (deletion test) recovery kits backed by a root-signed `demo-recovery` policy.
- **Coast landing page.** The server gained coastal artwork, an interactive architecture diagram and a message from the developer. The knowledge base also includes the [developer’s note](/en/developer-note).
- **Privacy & Official Apple Store Policy**: Added [`PRIVACY.md`](https://github.com/YouZiFeiLe/Chirp/blob/bc5aacfd4771690644fb52c205fda297b09fe496/PRIVACY.md) and [`APP_STORE_DISTRIBUTION.md`](https://github.com/YouZiFeiLe/Chirp/blob/bc5aacfd4771690644fb52c205fda297b09fe496/APP_STORE_DISTRIBUTION.md) (summarized in [Privacy & Official Store Distribution](/en/privacy)).

## 4. Native Client Highlights {#clients}

- Registration created a local `.chirpkey` and matching password file and verified the saved copies.
- **macOS (`2026.12.23`, build `29`) & iOS/iPadOS (`2026.12.24`, build `2`)**: Unified login/progress/account views and three new coastal watercolor illustrations; macOS **Menu Bar seagull panel**, self-service account deletion, direct picker file send, Mac App Store packaging (`scripts/package-apple.sh macos-store`), and filterable offline Third-Party Notices.
- **Android (`2026.12.22`, `versionCode 51`)**: **`arm64-v8a`-only Release APK** (`x86_64` Debug only); Coast theme, floating nav & amber return-to-call bar, scan-first login (inverted QR), single-unlock cold auto-login, recents privacy overlay fix, isolated `LocalStorage`, and mic preserved across earpiece↔speaker toggles.
- **Windows (`2026.12.21.2`, `x64`)**: Isolated `Windows\RoomSecurityV1` storage (`identities.room-security-v1`); default audio preset switched to **Software Sonora AEC3 + AGC2 + RNNoise**; removed app-level global `Ctrl` shortcuts and out-of-room friend search; taskbar hover privacy preview, slimmed installer with `retired-sdk.sha256` cleanup, and offline third-party licenses.
- **Three-Platform Peer Test**: New [`scripts/test-apple-peers.py`](https://github.com/YouZiFeiLe/Chirp/blob/bc5aacfd4771690644fb52c205fda297b09fe496/scripts/test-apple-peers.py) exercises Apple Swift, Windows Go engine, and Android Kotlin/JNI together in one room.
