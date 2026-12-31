SELECT strftime('%Y-%m-%dT%H:%M:%fZ',
                time_ms / 1000.0, 'unixepoch') AS utc,
       segment, seq, category, event, outcome, error_code, details
FROM (
  SELECT 'audio' AS category, * FROM audio
  WHERE event IN ('selectInput', 'selectOutput',
                  'preferOutput', 'deviceChanged')
  UNION ALL
  SELECT 'call' AS category, * FROM call
  WHERE event = 'lifecycle' AND instr(details, 'audioRouteChanged') > 0
)
ORDER BY time_ms DESC, segment, seq DESC
LIMIT 50;
