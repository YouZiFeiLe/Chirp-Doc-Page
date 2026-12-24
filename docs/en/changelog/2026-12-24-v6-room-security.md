---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2026-12-24T22:16:00+08:00'
description: "Chirp V6 2026.12.24.B1-alpha (Source Preview, commit bc5aacf) release notes: chirp-room-security-v1, chirp-voice-tree-v2 seamless rotation, SQLite schema 102, self-service account deletion, independent demo/review site, Coast web homepage, and all four clients."
---

# 2026.12.24.B1-alpha · Room Security v1, Seamless Rotation & Client Updates (Source Preview)

> **Release Tag**: [`2026.12.24.B1-alpha`](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.24.B1-alpha) (Published · Source Preview · 2026-12-24 · **Breaking Release**)
> **Upstream Source**: [`YouZiFeiLe/Chirp @ bc5aacf`](https://github.com/YouZiFeiLe/Chirp/commit/bc5aacfd4771690644fb52c205fda297b09fe496)

This release is a **Source Preview** published to share the latest source code, progress, and finalized post-quantum architecture — **pre-built client binaries are not included yet** (the server and all four native clients are in final integration polish ahead of the next full release and upcoming app store submissions). Building on the December 13 V6 post-quantum baseline (`438c015`), it delivers two major usability and protocol leaps without relaxing a single post-quantum boundary: **effortless click-and-talk onboarding with clear room security levels**, and **imperceptible 60-second same-roster key rotation**.

::: danger Breaking Protocol Upgrade (SQLite `schema 102` + `chirp-room-security-v1`)
This release advances SQLite to **`schema 102`**, mandates **`POST /session/profile` (`chirp-room-security-v1`)** on every new PQ tunnel, and upgrades the voice profile to **`chirp-voice-tree-v2`**. **There is no in-place upgrade from `schema 101` or V5**—upgrading the server rejects legacy clients with `409 PROFILE_MISMATCH` and requires brand-new V6 clients. Because client binaries are not published in this Source Preview, **existing self-hosted servers should wait for the next full release** (or build from source for testing).
:::

## 1. Room Security v1 (`chirp-room-security-v1`)

- **Mandatory Profile Pinning**: Every new inner PQ TLS 1.3 tunnel must send the exact 32-byte deterministic CBOR `POST /session/profile` (`chirp-room-security-v1`) first and verify a byte-identical echo.
- **Bounded Finite CBOR-seq Directory (`POST /status/targets`)**: Replaces single-packet target lists (~97-account ceiling) with a chunked CBOR-seq stream (≤ 32 devices/part, ≤ 4,096 B/item, ≤ 8 MiB total, ≤ 2,048 accounts, ≤ 8,192 devices, ≤ 2,304 parts, 12s timeout) verified through `kind="end"` and clean EOF.
- **Trust Store v1 (~15.7× Capacity)**: Stores 48-byte `root_hash` instead of duplicating 2,592B ML-DSA-87 roots and raises plaintext capacity to `262,080 B` (~**1,506** single-device accounts), adding “Manage Unverified Devices” cleanup and **1–80 character account-level shared private notes**.
- **Eligibility Auto-Admission & TOFU on First Build**: Legitimate members report `eligible` and enter rooms directly without out-of-room friend adds; newly seen devices are pinned locally (`seen`) only after local OpenMLS `BUILD` passes.
- **In-Room-Only PQ-SAS & Room Security Levels**: Removes `chirp://verify`, friend search, and standalone member directories; friend SAS binds 6-field `room_context` inside the room. Blind-relayed `26B / 42B / 35B` encrypted boxes power **Security Level Ready (Green)** vs. **Security Level Restricted (Amber)** banners, with bilingual downgrade voice warnings and up to **`300 ms` mic uplink hold**.
- **Local Remove Trust vs. Read-Only Blacklist**: Removing trust is strictly local (hides note and lowers room level without dropping the call); server-signed bans and revocations live in a read-only Blacklist.
- **Default Mic ON & Protective Auto-Mute**: Joining requests mic ON (with “Cancel Mic” while connecting) and auto-mutes on screen lock, OS mute, external headset swaps, or desktop window close.

## 2. Seamless Same-Roster Rotation (`chirp-voice-tree-v2`) & Rust Core

- **Atomic 4-Step 60s Handover**: Adds C ABI Ops **`70–76`** (`TRUST_SET/READY/CHECK/VIEW` and `ROTATE_CHALLENGE/REPORT/ACTIVATE`). At 60s, peers exchange 32B challenges `Q` and 35B `rotate_boxes`, Go delivers the initial media permit inside ordered `switch.rotate_init` (recovery rounds always get `grant: null`), and clients install everything atomically followed by up to 3 rapid echo permits (`100 / 200 / 300 ms`)—eliminating audio dropouts and UI badge flicker.
- **Exact Source-Round Verification (`chirp_voice_valid_source`)**: New Rx C FFI returns exact `source_round[32]` and whole `remaining_ms` so a new round’s permit can never extend the deadline of late frames from an older round.
- **Dependencies & Vectors**: Bumps unmodified upstream `openmls` to rev `3f6a4748`, `pion/webrtc/v4` to `v4.2.30`, and `golang.org/x/crypto` to `v0.62.0`; adds 7 new `room-security-v1` JSON vector suites; expands `TestRoomDeniabilitySimulation` to cover 26B/42B encrypted trust reports; syncs **103** client error codes.

## 3. Account Deletion, Independent Demo/Review Site & Coast Homepage

- **Self-Service Account Deletion (`POST /account/delete/*`)**: Available on macOS (*Account & Settings → Delete Account*) via 60s ML-KEM challenge with `409 LAST_ADMIN` protection; the `erase_member` trigger wipes profile, devices, sync data, and attachments, immediately frees the nickname, and keeps only unlinked 48B hashes in `retired_identifiers`.
- **Independent Demo / App Review Site (`chirp init-demo` / `chirp serve --demo`)**: [`deploy/init-demo.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/init-demo.sh) and [`deploy/compose.demo.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.demo.yaml) spin up an isolated review site with pre-generated `Robin` (admin), `Wren` (member), and `Finch` (deletion test) recovery kits backed by a root-signed `demo-recovery` policy.
- **Coast Bilingual Web Homepage**: Rebuilt static landing page (`coast.css`, `horizon*.webp`, `cape*.webp`) featuring the interactive 3-tab SVG architecture diagram, 6 core pillars, and Developer’s Note (now integrated directly on this portal’s homepages).
- **Privacy & Official Apple Store Policy**: Adds [`PRIVACY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md) and [`APP_STORE_DISTRIBUTION.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/APP_STORE_DISTRIBUTION.md) (summarized in [Privacy & Official Store Distribution](/en/privacy)).

## 4. Native Client Highlights

- **Unified Registration Backup Flow**: Registration auto-generates `.chirpkey` plus a **20-char random recovery password `.txt`**, guides separate storage, enforces read-back decryption verification, and adds a **5-second confirmation countdown**.
- **macOS (`2026.12.23`, build `29`) & iOS/iPadOS (`2026.12.24`, build `2`)**: Unified login/progress/account views and three new coastal watercolor illustrations; macOS **Menu Bar seagull panel**, self-service account deletion, direct picker file send, Mac App Store packaging (`scripts/package-apple.sh macos-store`), and filterable offline Third-Party Notices.
- **Android (`2026.12.22`, `versionCode 51`)**: **`arm64-v8a`-only Release APK** (`x86_64` Debug only); Coast theme, floating nav & amber return-to-call bar, scan-first login (inverted QR), single-unlock cold auto-login, recents privacy overlay fix, isolated `LocalStorage`, and mic preserved across earpiece↔speaker toggles.
- **Windows (`2026.12.21.2`, `x64`)**: Isolated `Windows\RoomSecurityV1` storage (`identities.room-security-v1`); default audio preset switched to **Software Sonora AEC3 + AGC2 + RNNoise**; removed app-level global `Ctrl` shortcuts and out-of-room friend search; taskbar hover privacy preview, slimmed installer with `retired-sdk.sha256` cleanup, and offline third-party licenses.
- **Three-Platform Peer Test**: New [`scripts/test-apple-peers.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-peers.py) exercises Apple Swift, Windows Go engine, and Android Kotlin/JNI together in one room.
