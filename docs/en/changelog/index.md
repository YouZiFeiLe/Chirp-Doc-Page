---
description: Chirp release overview and changelog archive highlighting the breaking V6 post-quantum cryptography & deniability overhaul alongside archived V5 releases.
---

# Release Overview & Changelog

This index tracks major Chirp releases. The active architecture is **V6 (Full Post-Quantum Cryptography & Deniability Overhaul, SQLite `schema 101`)**; earlier V5 alpha notes are preserved below strictly as historical archives.

## Current Release Line (V6)

| Date / Release | Milestone Highlights | Details |
| --- | --- | --- |
| **2026-12-13 · V6** | **Full Post-Quantum & Deniability Breaking Overhaul**: Inner ML-KEM-1024 / ML-DSA-87 TLS 1.3 tunnel, offline site root & COSE_Sign1 device chains, 60s OpenMLS `0x0022` group rebuilds, 65,536-slot binary-tree per-frame voice ratchet, deniable per-recipient MAC chat, in-app 428 Space Management, single-DB SQLite `schema 101`, and Salt `v1.0.1` visual identity | [Read V6 Release Notes →](/en/changelog/2026-12-13-v6) |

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
