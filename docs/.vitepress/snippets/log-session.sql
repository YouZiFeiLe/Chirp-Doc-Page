WITH environment AS (
  SELECT * FROM settings WHERE event = 'recordingEnabled'
  UNION ALL
  SELECT * FROM application WHERE event = 'launch' AND details IS NOT NULL
)
SELECT strftime('%Y-%m-%dT%H:%M:%fZ', time_ms / 1000.0, 'unixepoch') AS utc,
       segment, seq, event, details
FROM environment
ORDER BY time_ms DESC, segment, seq DESC LIMIT 5;

WITH attempts AS (
  SELECT * FROM network WHERE event = 'connect'
  UNION ALL
  SELECT * FROM account WHERE event = 'login'
)
SELECT strftime('%Y-%m-%dT%H:%M:%fZ', time_ms / 1000.0, 'unixepoch') AS utc,
       segment, seq, event, outcome, error_code, http_status, duration_us
FROM attempts
ORDER BY time_ms DESC, segment, seq DESC LIMIT 20;
