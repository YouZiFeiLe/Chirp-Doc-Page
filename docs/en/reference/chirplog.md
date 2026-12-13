---
description: Chirp V6 client .chirplog 12-table diagnostics, 24-hour UTC hourly shards, storageOverflow folding, safe read-only sqlite3 queries, and server daily JSONL logs with logging driver none.
---

# Diagnostics & `.chirplog`

Chirp V6 separates **opt-in client `.chirplog` diagnostics** from **server daily JSONL logs**. Neither records message bodies, keys, audio, or passwords, yet timing, operation sequences, and network metadata remain privacy-sensitive — **never post unsanitized logs in public forums**.

<ChirpLogDiagram />

## Client `.chirplog` Lifecycle

- **Off by default, device-wide**: Toggling, exporting, or clearing affects all accounts in that app installation. Enable in login Settings before entering a connection code to capture connection issues (past events are not backfilled); once signed in, use **Account → Log Management**.
- **UTC hourly shards & 24h retention**: Stored inside a backup-excluded folder (Apple: `Application Support/Chirp/ClientLogs`) split by UTC hour, pruned on startup, every minute, and on export with `PRAGMA secure_delete`.
- **Unencrypted SQLite export**: Exports `<Platform>_YYYY-MM-DD_HHMMSSZ.chirplog` covering the last 24 hours; **never uploaded automatically**. Note that **Clear All Local Accounts** intentionally **preserves logs** — use **Clear Logs** explicitly and delete external copies when done.
- **Overflow protection (`storageOverflow`)**: If the pending write queue reaches **`2048` rows**, inserting another folds the oldest **`512` rows** into one `application.storageOverflow` event (`details.count`) so calls never stall.

### 12 Allowlisted Category Tables

Every table shares the same 9 columns (`time_ms`, `segment`, `seq`, `event`, `outcome`, `error_code`, `http_status`, `duration_us`, `details`):

`application` · `navigation` · `account` · `identity` · `network` · `room` · `call` · `audio` · `crypto` · `chat` · `attachment` · `settings`

| Issue to Investigate | Key Tables & Events | Notes |
| --- | --- | --- |
| Connect / Sign-In failure | `network.connect`, `account.login` | Separates transport success from `REGISTRATION_PENDING`, etc. |
| Message failed | `chat.compose`, `chat.sendMessage` | Operations remain logged even after room leave clears chat |
| Attachment stall / export | `attachment.{upload,download,exportAttachment}`, `network.{upload,download}Chunk` | Single chunk failure may retry and succeed |
| Microphone failure | `audio.captureInitialized`, `audio.captureFailed` | `details` captures sample rate, channels & RNNoise preset |
| Audio glitch during rekey | `crypto.voiceDecrypt`, `crypto.voiceDropsWhileStaged` | `voiceDecrypt` tracks `total_ns`/`max_ns`; `voiceDropsWhileStaged` counts native RX failures while a next round is staged (includes early next-round or duplicate packets — **not raw network packet loss**) |
| Missing timeline gap | `application.storageOverflow` | Inspect `details.count` for folded rows |

## Safe Read-Only `sqlite3` Queries

Always inspect exported `.chirplog` files with `-readonly`, `PRAGMA query_only=ON`, and `PRAGMA trusted_schema=OFF`:

**1. Verify magic & version** (must print `1128813136` = ASCII `CHRP`, then `1`):

```sh
sqlite3 -readonly "./sample.chirplog" <<'SQL'
PRAGMA query_only=ON;
PRAGMA trusted_schema=OFF;
PRAGMA application_id;
PRAGMA user_version;
SQL
```

**2. Query the latest 50 failures, errors, or overflows across all 12 tables**:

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

## Server & Infrastructure Logs

| Component | Storage & Privacy Policy |
| --- | --- |
| **Go Server (`app`)** | Compose sets **`logging: { driver: none }`** (`docker logs app` is empty); Go writes daily JSONL to `log/chirp-YYYY-MM-DD.log` (`Asia/Hong_Kong`, retaining **today + 6 prior days**) |
| **LiveKit (`livekit`)** | Docker log driver is **`none`**; default `level: error` (still can include SDP/ICE errors — never leave `info` enabled in production) |
| **Reverse Proxy (Nginx / SWAG)** | Official templates disable access logging (`access_log off`); verify upstream proxies/WAFs never log transfer URLs, Bearer tickets, connection codes, or request bodies |

---

**Source references**: [`Client/apple/Shared/ClientLog.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientLog.swift) · [`Client/apple/Shared/ChirpLogStore.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ChirpLogStore.swift) · [`Client/windows/engine/journal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/journal.go) · [`internal/logging/daily.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/logging/daily.go)
