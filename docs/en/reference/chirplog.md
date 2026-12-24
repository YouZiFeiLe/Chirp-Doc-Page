---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: Chirp V6 client diagnostic logs (.chirplog) 12-table schema, 24-hour UTC sharding & overflow folding, read-only sqlite3 queries, and server daily JSONL logs with Docker logging driver none.
---

# Diagnostic Logs & `.chirplog`

Chirp V6 separates **off-by-default 12-table `.chirplog` client diagnostic databases** from **daily server JSONL logs**. Neither records chat text, keys, audio, or passwords—yet timestamps, call cadence, and network metrics are still privacy-sensitive. **Never post unsanitized logs in public issue trackers.**

<ChirpLogDiagram />

## Client `.chirplog`: Enabling, Exporting & Lifecycle

- **Off by default, device-wide**: Turning logging on, exporting, or clearing applies across all local accounts on that device. Before signing in, open **Settings** on the sign-in screen (enable it *before* entering a connection link to capture connection failures); after sign-in, manage it under **Account & Settings → Log Management**.
- **UTC hourly shards & 24-hour rolling window**: Sharded SQLite files live in backup-excluded app storage (Apple: `Application Support/Chirp/ClientLogs`; Windows: under `%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\RoomSecurityV1`; Android: app-private storage) with `PRAGMA secure_delete`, pruning entries older than 24 hours on launch, every minute, and on export.
- **Unencrypted SQLite export**: Exporting snapshots the past 24 hours into `<platform>_YYYY-MM-DD_HHMMSSZ.chirplog` and **never uploads automatically**. Clearing local accounts does *not* clear diagnostic logs—clear logs and delete exported copies explicitly once finished.
- **Queue cap & `storageOverflow`**: When the async writer queue hits **`2,048` rows**, the oldest **`512` rows** fold into an `application.storageOverflow` summary (`details.count`). `application.recordingEnabled` also records non-sensitive environment metadata such as `protocol=6` and `profile=chirp-room-security-v1`.

### 12 Allowlisted Tables & Unified Columns

All 12 tables share 9 columns (`time_ms`, `segment`, `seq`, `event`, `outcome`, `error_code`, `http_status`, `duration_us`, `details`):

`application` · `navigation` · `account` · `identity` · `network` · `room` · `call` · `audio` · `crypto` · `chat` · `attachment` · `settings`

| Symptom | Tables & Events to Check | Notes |
| --- | --- | --- |
| Connection / login failure | `network.connect`, `account.login` | Distinguish tunnel/profile failure (`PROFILE_MISMATCH`) from `REGISTRATION_PENDING` |
| Chat send failure | `chat.compose`, `chat.sendMessage` | Events remain after leaving the room clears chat text; sent ≠ read |
| Attachment stall / export | `attachment.upload/download/exportAttachment`, `network.uploadChunk/downloadChunk` | Single-chunk retries are normal and do not mean total failure |
| Microphone issues | `audio.captureInitialized`, `audio.captureFailed` | Check sample rate, channels, and active preset in `details` |
| Audio hiccups during rotation | `crypto.voiceDecrypt`, `crypto.voiceDropsWhileStaged` | `voiceDecrypt` tracks `total_ns`/`max_ns`; `voiceDropsWhileStaged` counts rejected frames during staging (including early arrivals—**not raw network loss**) |
| Gaps in timeline | `application.storageOverflow` | Check omitted count in `details.count` |

## Safe Read-Only Inspection with `sqlite3`

Always inspect exported `.chirplog` files with **`-readonly`** plus `PRAGMA query_only=ON; PRAGMA trusted_schema=OFF;`:

**1. Verify magic ID and schema version** (must print `1128813136` = ASCII `CHRP` and `1`):

```sh
sqlite3 -readonly "./sample.chirplog" <<'SQL'
PRAGMA query_only=ON;
PRAGMA trusted_schema=OFF;
PRAGMA application_id;
PRAGMA user_version;
SQL
```

**2. Query the latest 50 failures, error codes, or overflows across all 12 tables**:

```sh
sqlite3 -readonly -header -column "./sample.chirplog" <<'SQL'
PRAGMA query_only=ON;
PRAGMA trusted_schema=OFF;
WITH events AS (
  SELECT 'application' AS source, * FROM application
  UNION ALL SELECT 'navigation', * FROM navigation
  UNION ALL SELECT 'account', * FROM account
  UNION ALL SELECT 'identity', * FROM identity
  UNION ALL SELECT 'network', * FROM network
  UNION ALL SELECT 'room', * FROM room
  UNION ALL SELECT 'call', * FROM call
  UNION ALL SELECT 'audio', * FROM audio
  UNION ALL SELECT 'crypto', * FROM crypto
  UNION ALL SELECT 'chat', * FROM chat
  UNION ALL SELECT 'attachment', * FROM attachment
  UNION ALL SELECT 'settings', * FROM settings
)
SELECT strftime('%Y-%m-%dT%H:%M:%fZ', time_ms/1000.0, 'unixepoch') AS utc,
       source, event, outcome, error_code, http_status, duration_us,
       CASE WHEN event='storageOverflow' THEN details END AS overflow
FROM events
WHERE outcome='failed' OR error_code IS NOT NULL OR event='storageOverflow'
ORDER BY time_ms DESC, segment, seq DESC LIMIT 50;
SQL
```

## Server & Proxy Logging Policy

| Component | Location & Privacy Policy |
| --- | --- |
| **Go Server (`app`)** | Compose sets **`logging: { driver: none }`** (`docker logs app` is empty); writes daily JSONL to `log/chirp-YYYY-MM-DD.log` (`Asia/Hong_Kong` TZ, default `info`), retaining **today + 6 prior days (7 days total)** |
| **LiveKit (`livekit`)** | Also uses Docker `driver: none`; configured at `level: error`. Avoid leaving `info` enabled in production as SDP/ICE credentials may appear |
| **Reverse Proxy (Nginx / SWAG)** | Official templates keep `access_log off`; ensure external WAFs/CDNs do not log transfer URLs, Bearer tickets, connection links, or bodies |

---

**Source references**: [`Client/apple/Shared/ClientLog.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientLog.swift) · [`Client/apple/Shared/ChirpLogStore.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ChirpLogStore.swift) · [`Client/windows/engine/journal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/journal.go) · [`internal/logging/daily.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/logging/daily.go)
