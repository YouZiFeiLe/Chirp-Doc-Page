WITH events AS (
  SELECT 'application' AS category, * FROM application
  UNION ALL
  SELECT 'navigation' AS category, * FROM navigation
  UNION ALL
  SELECT 'account' AS category, * FROM account
  UNION ALL
  SELECT 'identity' AS category, * FROM identity
  UNION ALL
  SELECT 'network' AS category, * FROM network
  UNION ALL
  SELECT 'room' AS category, * FROM room
  UNION ALL
  SELECT 'call' AS category, * FROM call
  UNION ALL
  SELECT 'audio' AS category, * FROM audio
  UNION ALL
  SELECT 'crypto' AS category, * FROM crypto
  UNION ALL
  SELECT 'chat' AS category, * FROM chat
  UNION ALL
  SELECT 'attachment' AS category, * FROM attachment
  UNION ALL
  SELECT 'settings' AS category, * FROM settings
)
SELECT strftime('%Y-%m-%dT%H:%M:%fZ', time_ms / 1000.0, 'unixepoch') AS utc,
       segment, seq, category, event, outcome, error_code,
       http_status, duration_us,
       CASE WHEN event = 'storageOverflow' THEN details END AS omitted
FROM events
WHERE outcome = 'failed' OR error_code IS NOT NULL
   OR (category = 'audio' AND event IN ('captureFailed', 'renderFailed'))
   OR (category = 'application' AND event = 'storageOverflow')
ORDER BY time_ms DESC, segment, seq DESC LIMIT 50;
