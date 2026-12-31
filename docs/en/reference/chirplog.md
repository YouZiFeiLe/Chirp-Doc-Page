---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Record and export a short diagnostic trace from any Chirp client, inspect the .chirplog SQLite database locally, and isolate connection, sign-in, microphone, audio route, and file issues."
---

# Export and read diagnostic logs

When a friend tells you they can’t hear you, run through the [microphone and output checks](/en/guide/help#sound) first. If the problem reliably shows up every time you switch headsets or repeat a specific step, you can turn on diagnostic recording briefly so Chirp captures the state changes around that moment—**without recording a single word of your call or messages**.

[Export](#export) · [Read two examples](#examples) · [Local queries](#sql) · [Find events](#events) · [Retention](#retention) · [Server logs](#server)

## Capture one occurrence {#export}

1. Jot down the current time, your time zone, your device model, and the app version. Diagnostics stay off by default for privacy; you can open Settings before signing in, or use the signed-in menus listed below.
2. Switch recording on and reproduce the issue once, **making sure to wait until the operation finishes or displays an error before turning recording back off**. When troubleshooting Windows voice metrics, give it at least one reporting interval (about five seconds) to flush. Turning recording off preserves everything already written, but stopping too early can cut off the final outcome.
3. Export the trace into a private folder you control. Keep in mind that a `.chirplog` file is an **unencrypted SQLite database** and may contain activity from multiple accounts used on the same device. Review it locally first, and share only the specific rows relevant to your report.

| App | After sign-in | Recording and export |
| --- | --- | --- |
| Mac | Account Settings → Log management | Record client activity → Export Logs |
| iPhone, iPad | Me → Log management | Record client activity → Export Logs |
| Android | Me → Diagnostics | Record diagnostics → Export logs |
| Windows | System settings → Diagnostics | Record client logs → Export to folder |

<ClientShot screen="mac-settings" alt="Mac settings before connection, with Log management and Licenses below Appearance" caption="You can record a connection problem before signing in. Open Settings in the top right of the Mac window and look below Appearance." />

On Android, if your chosen destination strips or cannot keep the `.chirplog` extension, pick another folder or choose **Save to Downloads on this device**. Once you finish troubleshooting, remember to clean up Downloads and any cloud-synced copies.

## Which log entry should I check first? {#examples}

The two excerpts below come from **isolated tests**, ordered by `seq` within a single recording segment with timestamps and random segment IDs omitted. Switch to the Windows tab to see a common real-world pattern: a fault recorded by event name alone, with no accompanying error code.

<ChirpLogDiagram />

The first trace comes from the [Apple pre-login test](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Tests/ClientLogTests.swift). The second exercises the [Windows logging interface](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/log_actions.go) on a Mac to record simulated capture, playback, and file-export events. All counters shown are synthetic test inputs rather than hardware measurements.

## Inspect your own file locally {#sql}

Install the [SQLite command-line shell](https://www.sqlite.org/cli.html), open a terminal or PowerShell in the folder containing your exported copy, replace the filename below while keeping the quotes, and run:

```sh
sqlite3 -readonly -header -column "./sample.chirplog"
```

On a phone, swipe horizontally to read the full command or tap **Copy** to grab the block. At the `sqlite>` prompt, paste the SQL snippets below in order within the same session. Start with the format check: stop here if the two values differ from `1128813136` and `1`. Those markers confirm the file format, though they cannot prove where the file originated.

<<< @/.vitepress/snippets/log-format.sql

### Check versions, connections and sign-ins {#session}

<<< @/.vitepress/snippets/log-session.sql

The first query returns up to five environment snapshots. Look for `settings.recordingEnabled` when you enabled recording manually; on Windows and Android, relaunching the app while recording is already enabled logs `application.launch` at the start of a new segment. Match the timestamp and `segment` to your reproduction window. Apple records platform, OS version, and app version when available, while Android and Windows also include `protocol` and `profile`.

Keep in mind that an older start row may have aged out, and clearing logs while recording is on opens a fresh segment. If you cannot locate the environment header for your segment, toggle recording off and back on, then reproduce the issue once more.

The second query lists the 20 most recent connection and sign-in events, newest first. A clean `connect` only confirms transport reachability—the subsequent `login` can still fail due to [pending approval or local device identity](/en/guide/help#login). On Windows, commands typically log their result upon return, so not seeing a separate `started` row is completely normal.

### Find recent failures and omissions {#failures}

This query spans 12 event tables to surface the 50 most recent failures, error codes, capture or playback faults, and queue overflows. Use `segment` and `seq` to align those rows with surrounding events in other tables. When a queue overflows, the `count` field inside the `omitted` JSON column tells you how many entries were folded away. If you spot an `error_code`, [look up its meaning](/en/reference/error-codes); an empty column simply means no value was recorded for that row.

<<< @/.vitepress/snippets/log-errors.sql

### What changed when you switched headsets? {#output}

Audio routing switches often leave no error code behind, so start by looking around the timestamp you noted. On Apple devices, manual input or output switches appear as `selectInput`, `selectOutput`, and `preferOutput`. On Windows, `deviceChanged` also captures reset failures, so pair it with the capture and playback rows that immediately follow to confirm whether the switch took effect. During Android calls, check `lifecycle` events in the `call` table for `audioRouteChanged` inside the `event` field of `details`.

<<< @/.vitepress/snippets/log-output.sql

### Read voice send and receive counters {#voice}

[Windows voice statistics](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/voice_diagnostics.go) flush roughly every five seconds and again when the call ends, writing rows only for metrics with samples or nonzero counts. To capture the final window, keep recording enabled until the call finishes and the closing summary lands, then stop recording and export.

<<< @/.vitepress/snippets/log-voice.sql

**Sending.** The `count` on `voicePayloadTooLarge` reports how many outgoing frames this device skipped because they exceeded the frame size limit.

**Receiving.** In `voiceDecrypt`, `frames` counts timed decryption attempts—failed attempts included—with `total_ns` and `max_ns` measured in nanoseconds. `voiceDropsWhileStaged` tallies a subset of receive failures occurring while the next round’s keys are being staged: early or duplicate frames can increment it, while packets lost on the network before reaching this layer never appear here. **Do not use this counter to estimate network packet loss.**

### Why didn’t the mic work on Android? {#mic}

When Android rejects a microphone request, the explanation may appear only inside `details` on a `microphone` event, which a plain failure filter would overlook. The query below pulls the 50 most recent related rows; if the moment you tapped the mic is still missing, swap the `WHERE` clause to `WHERE event = 'microphone'` and run it again.

<<< @/.vitepress/snippets/log-mic.sql

### Did Windows save the chat attachment? {#save}

`prepareExport` is logged before the folder picker opens, so cancelling the dialog leaves no matching `exportAttachment` row afterward. Match the attempt by timestamp and sequence number: once `exportAttachment` records `succeeded` in `outcome`, the original file should be waiting in the folder you chose. Note that `settings.exportLogs` tracks exporting diagnostics rather than saving chat attachments, and Windows writes it only after the log export finishes while recording is still on—so the file you just exported will never contain a row for its own export.

<<< @/.vitepress/snippets/log-save.sql

When you’re finished, type `.quit` and press Enter. For your privacy, never upload a `.chirplog` file to an online SQLite viewer.

## Find an event by symptom {#events}

| Symptom | Where to look |
| --- | --- |
| Silence after switching headsets | [Check input and output changes](#output) around your noted time and segment, including rows with no error |
| Tapping the Android mic does nothing | [Inspect mic events](#mic). When `details` shows `action=rejected`, read `reason`; `open` confirms the app accepted the tap, `captured` confirms local audio capture, and `microphoneSender` tracks transmission |
| A saved chat attachment is missing on Windows | [Check the save trace](#save) for a matching `exportAttachment` row, then inspect the folder you picked |
| A file transfer stalls partway through | Cross-check the transfer in `attachment` against `uploadChunk` and `downloadChunk` in `network`; a failed chunk often succeeds on retry |
| No update notice appeared at launch | Failed background checks can log `network.automaticUpdateCheck`. The direct-download Mac build tries up to four times, and Windows and Android up to three; with recording on, exhausting all attempts logs one failure, so the absence of a row does not prove you are on the latest release |
| A span of log entries is missing | Check `details.count` on `application.storageOverflow` for omitted queued entries, and verify whether recording was toggled, logs were cleared, or the app terminated unexpectedly |

Notation like `network.connect` refers to event `connect` in table `network`. Timestamps in `time_ms` are Unix milliseconds formatted as UTC by the queries above, and `duration_us` is measured in microseconds. Within a single `segment`, `seq` provides a consistent cross-table ordering; separate segments may reuse sequence numbers.

## How long do logs last? {#retention}

Clients bucket diagnostic records by UTC hour and export everything still retained from the preceding **24 hours** according to the device clock. Sleep, clock adjustments, manual clearing, or disk write failures can shorten what remains available. If the in-memory write queue grows past 2,048 entries, the oldest 512 are folded into a single omission notice so logging never blocks normal use.

By design, these logs exclude message bodies, audio recordings, account identifiers, and cryptographic keys. Even so, after leaving a room clears chat locally, timing and metadata clues—such as when a message was sent or when audio hardware changed—can still remain in the trace. Because logs carry no user signature, they also cannot prove who said what.

Choosing **Clear logs** wipes in-app diagnostics for **all accounts** on this device, while previously exported `.chirplog` files, shared excerpts, and backups must be deleted separately.

## Where should site operators look? {#server}

The official container image writes daily application logs to `log/chirp-YYYY-MM-DD.log` using Hong Kong dates, and routine cleanup retains today plus the previous six days. Convert timestamps into the same time zone before lining server logs up against UTC client exports. The bundled Compose setup disables Docker stdout logging for both the Chirp app and LiveKit; see [server log commands](/en/hosting/troubleshooting#logs) for how to read them.

Remember that toggling client-side diagnostics does not turn off reverse-proxy logs or external monitoring. Before sharing any troubleshooting excerpt, scrub full URLs, IP addresses, and temporary credentials, and keep raw signaling data private. See the [privacy notes](/en/privacy) for full boundaries.

[Apple recorder](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientLog.swift) · [Android events](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/LogEvent.kt) · [Windows queue](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/journal.go) · [Server logs](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/logging/daily.go)
