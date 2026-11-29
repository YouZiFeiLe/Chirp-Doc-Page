# Changelog & Release Notes

This section documents the **design rationale, protocol mechanics, security boundaries, and verification results** for each Chirp feature upgrade and cross-platform improvement, mapped directly to its GitHub Release tag.

::: info Versioning Convention
Chirp releases follow **`YYYY.MM.DD-N`** (such as `2026.11.27-1`). Entries marked **Released** correspond to published [GitHub Releases](https://github.com/YouZiFeiLe/Chirp/releases); any entry marked **Planned** indicates aligned code and docs awaiting final tag publication.
:::

## Release Index

| Release Tag | Status | Date | Highlights | Scope |
| --- | --- | --- | --- | --- |
| [`2026.11.29-2`](/en/changelog/2026-11-29-2) | [Released](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.11.29-2) | 2026-11-29 | **Server Efficiency & Maintenance, Incremental V5 Auth & Cross-Platform Attachment Streaming**: Event-driven presence + LiveKit webhook, HTTP Range attachment pacing, row-indexed V5 authorization + four-platform incremental checks, 4 MP avatar cap + SQLite maintenance, and `2026.11.29` (build `2`) client polish. | Go Server · macOS · iOS · Android · Windows |
| [`2026.11.27-1`](/en/changelog/2026-11-27-1) | [Released](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.11.27-1) | 2026-11-27 | **Native Client Login Resumption & Local Unlock**: Cross-platform cold-launch login resumption backed by OS-authenticated local storage and V5 device signatures; adds GitHub repository links across clients and web portals. | Go Server · macOS · iOS · Android · Windows |

## How to Use These Notes

- **Members & Admins**: Read the overview and **Rollout & Compatibility** sections on each release page to understand cold-launch biometric unlock, oversized-image fallback, and slow-link transfer behavior.
- **Self-Hosters**: Each release note specifies database and protocol compatibility (for example, `2026.11.27-1` stays on schema `23` and auto-creates `client_login_resumptions`; `2026.11.29-2` keeps schema `23` on `chirp.db` while upgrading `authorization.db` to `user_version=1` with a lossless downgrade command).
- **Developers & Auditors**: Inspect wire formats, cross-language test vectors, per-OS secure vault designs, and automated/device QA results with direct links to `YouZiFeiLe/Chirp` source files.
