SELECT strftime('%Y-%m-%dT%H:%M:%fZ', time_ms / 1000.0, 'unixepoch') AS utc,
       segment, seq, event, details
FROM call
WHERE event IN ('microphone', 'microphoneSender', 'lifecycle')
ORDER BY time_ms DESC, segment, seq DESC LIMIT 50;
