# Changelog & Release Notes

This section documents the **design rationale, protocol mechanics, security boundaries, and verification results** for each Chirp feature upgrade and cross-platform improvement, mapped directly to its GitHub Release tag.

::: info Versioning Convention
Chirp releases follow **`YYYY.MM.DD-N`** (or preview tags such as **`2026.12.2.N5-alpha`**). Entries marked **Released** correspond to published [GitHub Releases](https://github.com/YouZiFeiLe/Chirp/releases); any entry marked **Planned** indicates aligned code and docs awaiting final tag publication.
:::

## Release Index

| Release Tag | Status | Date | Highlights | Scope |
| --- | --- | --- | --- | --- |
| [`2026.12.6.B1-alpha`](/en/changelog/2026-12-06-b1-alpha) | [Released](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.6.B1-alpha) (**Breaking**) | 2026-12-06 | **Service Observability, Maintenance Windows, Join Queue & Cross-Platform UX Overhaul**: Advances business DB to Schema `26` and authorization DB to Schema `2` (empty-only init, no in-place migration); adds zero-PII telemetry + internal LiveKit Prometheus monitoring, 4-tab Admin Status console (Monitoring / Call Quality / Maintenance & Cleanup / Configuration), 64-slot smooth-join FIFO queue & normal-join confirmation, per-object attachment locking & sender delivery summaries, in-app diagnostics & expiry reminders across all four `2026.12.6` (Build `1`) clients, single-window macOS/Windows (with native Windows system tray), and new Android adaptive shield icon + Material You + Navigation3. | Go Server · macOS · iOS · Android · Windows |
| [`2026.12.2.N5-alpha`](/en/changelog/2026-12-02-n5-alpha) | [Released](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.2.N5-alpha) (**Breaking**) | 2026-12-02 | **Breaking Architecture Cleanup, Smooth Room Join & Microphone Intent**: Advances business DB to Schema `24` (empty-only init + strict pre-WAL DDL checks; `authorization.db` Schema `1`), retires legacy APIs/migrations/client fallbacks, adds smooth trusted room join (`smooth_join`) and mic intent preservation, auto-leave on audio takeover, MLS clock-fault hardening, full SDK/toolchain updates, and rotates prebuilt Android APK signing to `ChirpApp Github Version`. | Go Server · macOS · iOS · Android · Windows |
| [`2026.11.29-2`](/en/changelog/2026-11-29-2) | [Released](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.11.29-2) | 2026-11-29 | **Server Efficiency & Maintenance, Incremental V5 Auth & Cross-Platform Attachment Streaming**: Event-driven presence + LiveKit webhook, HTTP Range attachment pacing, row-indexed V5 authorization + four-platform incremental checks, 4 MP avatar cap + SQLite maintenance, and `2026.11.29` (build `2`) client polish. | Go Server · macOS · iOS · Android · Windows |
| [`2026.11.27-1`](/en/changelog/2026-11-27-1) | [Released](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.11.27-1) | 2026-11-27 | **Native Client Login Resumption & Local Unlock**: Cross-platform cold-launch login resumption backed by OS-authenticated local storage and V5 device signatures; adds GitHub repository links across clients and web portals. | Go Server · macOS · iOS · Android · Windows |

## How to Use These Notes

- **Members & Admins**: Read the overview and **Upgrade & Migration Guide** sections on each release page to understand smooth room joins, audio-route changes, and keeping `.chirpkey` backups ready before breaking updates.
- **Self-Hosters**: Each release note specifies database and protocol compatibility (for example, `2026.11.27-1` and `2026.11.29-2` stay on schema `23`; `2026.12.2.N5-alpha` requires business Schema `24` and authorization Schema `1`; `2026.12.6.B1-alpha` requires business Schema `26` and authorization Schema `2`, with **no in-place migration** across breaking schema bumps).
- **Developers & Auditors**: Inspect wire formats, cross-language test vectors, per-OS secure vault designs, and automated/device QA results with direct links to `YouZiFeiLe/Chirp` source files.
