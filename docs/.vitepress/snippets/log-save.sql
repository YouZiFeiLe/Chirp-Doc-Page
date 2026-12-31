SELECT strftime('%Y-%m-%dT%H:%M:%fZ', time_ms / 1000.0, 'unixepoch') AS utc,
       segment, seq, event, outcome, error_code
FROM attachment
WHERE event IN ('prepareExport', 'exportAttachment')
ORDER BY time_ms DESC, segment, seq DESC LIMIT 20;
