---
createdAt: '2026-11-27T17:38:01+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp release overview and changelog archive covering 2026.12.29.B1-alpha WebRTC DTLS 1.3 hybrid PQ & four-platform polish, V6 Room Security v1 & Seamless Rotation, and archived V5 releases.
---

# Release Overview & Changelog

This index tracks major Chirp releases. The active architecture is **V6 (`chirp-room-security-v1` + `chirp-voice-tree-v2`, SQLite `schema 102`)**; earlier V5 alpha notes are preserved strictly as historical archives.

## Current Release Line (V6)

| Date / Release | Milestone Highlights | Details |
| --- | --- | --- |
| **`2026.12.29.B1-alpha`** (Source Snapshot · [`4dfd4ab`](https://github.com/YouZiFeiLe/Chirp/commit/4dfd4ab76a6be2fd06e649a63d1c93adda2232f4) · 2026-12-29) | **WebRTC DTLS 1.3 Hybrid PQ & Four-Platform Polish**: LiveKit `v1.14.1` + `Chirp-Media-SDK` preferring `DTLS 1.3 (0xFEFC)` + `X25519MLKEM768 (0x11ec)` (with Windows Pion DTLS `v4.0.4`); all-platform self-service account deletion with exact CBOR `null` receipt; 5-platform `PRIVACY.md`; unified direct attachment sending; iOS lock-screen mic persistence, call auto-leave & audio mixing; Android Chirp OSF signing certificate & `versionCode 1` reset; Rust `1.101.0` / LiveKit Android `2.32.0` / `.NET 11.0.101+` / 102 error codes | [Read 2026.12.29.B1-alpha Notes →](/en/changelog/2026-12-29-v6-dtls-pq-and-clients) |
| [`2026.12.24.B1-alpha`](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.24.B1-alpha) (Latest Published Release · 2026-12-24) | **Room Security v1, Seamless Rotation & All-Client Updates (`bc5aacf`)**: Source Preview (no pre-built clients yet); mandatory `POST /session/profile`, `schema 102`, bounded CBOR-seq directory, Trust Store v1 (~15.7× capacity & account notes), TOFU auto-join & in-room PQ-SAS, 26B/42B/35B encrypted trust reports & bilingual downgrade warnings, `chirp-voice-tree-v2` seamless 60s rotation, macOS Menu Bar & account deletion, isolated `--demo` review site, Coast homepage, and 103 error codes | [Read 2026.12.24.B1-alpha Notes →](/en/changelog/2026-12-24-v6-room-security) |
| **2026-12-13 · V6 Baseline** | **Full Post-Quantum & Deniability Breaking Overhaul (`438c015`)**: Inner ML-KEM-1024 / ML-DSA-87 TLS 1.3 tunnel, offline site root & COSE_Sign1 device chains, 60s OpenMLS `0x0022` group rebuilds, 65,536-slot per-frame voice ratchet, deniable per-recipient MAC chat, in-app 428 Space Management, and Salt `v1.0.1` visual identity | [Read V6 Baseline Notes →](/en/changelog/2026-12-13-v6) |

## Historical Archive (V5 · Reference Only)

::: info V5 Archive Notice
The four releases below describe the superseded **V5 architecture** (Passkeys, dual `authorization.db`, `vodozemac`, and web admin console). There is **no in-place upgrade path from V5 to V6**.
:::

| Release Tag | Date | Summary | Details |
| --- | --- | --- | --- |
| `2026.12.6.B1-alpha` | 2026-12-06 | V5 service observability, maintenance windows, join queue & UX overhaul | [View Archive →](/en/changelog/2026-12-06-b1-alpha) |
| `2026.12.2.N5-alpha` | 2026-12-02 | V5 breaking cleanup, smooth room join & microphone intent | [View Archive →](/en/changelog/2026-12-02-n5-alpha) |
| `2026.11.29-2` | 2026-11-29 | V5 server efficiency, incremental auth & segmented attachment streaming | [View Archive →](/en/changelog/2026-11-29-2) |
| `2026.11.27-1` | 2026-11-27 | V5 native client cold-launch login resumption & local unlock | [View Archive →](/en/changelog/2026-11-27-1) |
