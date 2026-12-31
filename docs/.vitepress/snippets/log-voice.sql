SELECT strftime('%Y-%m-%dT%H:%M:%fZ', time_ms / 1000.0, 'unixepoch') AS utc,
       segment, seq, event, details
FROM crypto
WHERE event IN ('voiceDecrypt', 'voiceDropsWhileStaged',
                'voicePayloadTooLarge')
ORDER BY time_ms DESC, segment, seq DESC LIMIT 20;
