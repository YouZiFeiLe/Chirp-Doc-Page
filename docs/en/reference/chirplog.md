---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:21:07+08:00'
description: "Export a short diagnostic trace from any Chirp client and read the SQLite file locally. Check connection, sign-in, microphone, file and audio events."
---

# Export and read diagnostic logs

If a friend can’t hear you, start with [microphone and output checks](/en/guide/help#sound). If it happens every time you switch headsets, ask Chirp to record what changes during the switch. **There’s no need to record the conversation.**

[Export](#export) · [Read two examples](#examples) · [Local queries](#sql) · [Find events](#events) · [Retention](#retention) · [Server logs](#server)

## Capture one occurrence {#export}

1. Note the time, time zone, device and app version. Diagnostics are off by default. Open Settings before sign-in or use the paths below once signed in.
2. Turn recording on and repeat the action once. **Wait for it to finish or show an error before switching recording off.** For Windows voice statistics, allow one reporting interval (about five seconds). Stopping keeps existing events but can miss results still in progress.
3. Export to a private folder. A `.chirplog` is an **unencrypted SQLite database**. It can include activity from several accounts on this device. Inspect it first and share only the lines you need for support.

| App | After sign-in | Recording and export |
| --- | --- | --- |
| Mac | Account Settings → Log management | Record client activity → Export Logs |
| iPhone, iPad | Me → Log management | Record client activity → Export Logs |
| Android | Me → Diagnostics | Record diagnostics → Export logs |
| Windows | System settings → Diagnostics | Record client logs → Export to folder |

<ClientShot screen="mac-settings" alt="Mac settings before connection, with Log management and Licenses below Appearance" caption="You can record a connection problem before signing in. Open Settings in the top right of the Mac window and look below Appearance." />

On Android, if the destination can’t preserve the `.chirplog` extension, choose another location or use **Save to Downloads on this device**. Check Downloads and synced copies when you’re done.

## Which log entry should I check first? {#examples}

These excerpts come from **two isolated tests**. Rows are ordered by `seq` within one segment. Times and random segment IDs are omitted. Switch to Windows to see failures recorded with an event name alone.

<ChirpLogDiagram />

The first trace comes from the [Apple pre-login test](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Tests/ClientLogTests.swift). The second uses the [Windows logging interface](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/log_actions.go) on a Mac to record simulated capture, playback and file export events. The sample numbers are test inputs and say nothing about hardware performance.

## Inspect your own file locally {#sql}

Install the [SQLite command-line shell](https://www.sqlite.org/cli.html). In a terminal or PowerShell, open the folder holding your exported copy. Substitute its name below and keep the quotes. On a phone, swipe across a command or use **Copy** for the full block.

```sh
sqlite3 -readonly -header -column "./sample.chirplog"
```

At the `sqlite>` prompt, paste the following SQL snippets in order in the same session. Start with the format checks. Stop if the values differ from `1128813136` and `1`. Those numbers identify the format. They can’t tell you where the file came from.

<<< @/.vitepress/snippets/log-format.sql

### Check versions, connections and sign-ins {#session}

<<< @/.vitepress/snippets/log-session.sql

The first result shows up to five environment records. Look for `settings.recordingEnabled` when recording was turned on. On Windows and Android, restarting with recording still on adds `application.launch` to a new segment. Match the time and `segment` to your test. Apple records the platform, OS version and app version when available. Android and Windows also report `protocol` and `profile`.

The start event may have expired. Clearing logs while recording also starts a new segment. If you can’t find the environment for that segment, turn recording off and back on, then repeat the steps.

The second result shows the last 20 connection and sign-in events, newest first. A successful `connect` can be followed by a failed `login` because of [approval or device identity](/en/guide/help#login). Windows usually records the result when a command returns. You may not see a separate `started` row.

### Find recent failures and omissions {#failures}

This query returns the 50 most recent failures, error codes, capture or playback faults and queue overflows across 12 tables. Use `segment` and `seq` to compare events across tables. On overflow, `count` in the JSON in the `omitted` column tells you how many entries were dropped. [Look up an error code](/en/reference/error-codes) if you see one. An empty field only means no value was recorded there.

<<< @/.vitepress/snippets/log-errors.sql

### What changed when you switched headsets? {#output}

A switch can happen without an error code. Look around the time you noted. For manual changes on Apple devices, look for `selectInput`, `selectOutput` or `preferOutput`. Windows can also log `deviceChanged` when a reset fails. Check the subsequent capture and playback events to confirm the switch. During Android calls, find `lifecycle` in the `call` table and check for `audioRouteChanged` in the `event` field of `details`.

<<< @/.vitepress/snippets/log-output.sql

### Read voice send and receive counters {#voice}

[Windows voice statistics](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/voice_diagnostics.go) are collected about every five seconds and at the end of the call. Only metrics with samples or positive counts get a row. To include the last interval, leave recording on until the call ends and the final counters are written. Then stop and export.

<<< @/.vitepress/snippets/log-voice.sql

**Sending.** The `count` for `voicePayloadTooLarge` tells you how many outgoing frames this device skipped because they were too large.

**Receiving.** In `voiceDecrypt`, `frames` counts timed decryption attempts, including failures. Both `total_ns` and `max_ns` use nanoseconds. `voiceDropsWhileStaged` counts some reception failures during key preparation. Early or duplicate frames can count. Frames lost before reaching this layer cannot. **You can’t calculate network packet loss from this number.**

### Why didn’t the mic work on Android? {#mic}

A rejected request may leave a reason only in `details` for the `microphone` event. Filtering for failures can miss it. This query returns the last 50 relevant events. If the moment you tapped the mic is missing, replace the `WHERE` line with `WHERE event = 'microphone'` and try again.

<<< @/.vitepress/snippets/log-mic.sql

### Did Windows save the chat attachment? {#save}

`prepareExport` appears before the folder picker opens. Cancelling the picker can leave no `exportAttachment` event. Use the time and sequence number to find the same attempt. If the latter event shows `succeeded` in `outcome`, look in the folder you chose. The separate event `settings.exportLogs` refers to exporting logs. Windows records that result only if recording is on and only after export, so it won’t appear in the file you just exported.

<<< @/.vitepress/snippets/log-save.sql

Type `.quit` and press Enter when done. Keep your file out of online SQLite viewers.

## Find an event by symptom {#events}

| Symptom | Where to look |
| --- | --- |
| Silence after switching headsets | [Check input and output changes](#output) for that time and segment. Include events without errors |
| Tapping the Android mic does nothing | [Look up mic events](#mic). For `action=rejected`, check `reason` inside `details`. The app accepted the request at `open`. Local capture is confirmed at `captured`. Follow `microphoneSender` for sending activity |
| A chat attachment is missing after saving on Windows | [Check the save result](#save) for `exportAttachment`, then check the folder you chose |
| A transfer stalls | Compare the transfer in `attachment` with `uploadChunk` and `downloadChunk` in `network`. A failed chunk may still succeed on retry |
| No update notice at launch | An automatic check can log `network.automaticUpdateCheck`. The direct-download Mac app makes up to four attempts, Windows and Android up to three. With recording enabled, exhausting all attempts can produce one failure. A missing row doesn’t prove you’re up to date |
| A section is missing | The `details.count` for `application.storageOverflow` counts omitted queued entries. Check recording settings, cleanup and interruptions too |

`network.connect` means event `connect` in table `network`. The timestamp `time_ms` is Unix time in milliseconds. These queries show UTC. Duration `duration_us` uses microseconds. Use `seq` to order events across tables within one `segment`. Different segments can reuse sequence numbers.

## How long do logs last? {#retention}

Clients store events by UTC hour. Exports include retained events from the preceding **24 hours** by the device clock. Suspension, clock changes, cleanup and failed writes can affect retention. When the queue exceeds 2048 entries, the oldest 512 are folded into one omission notice.

These diagnostics omit message bodies, recordings, account IDs and keys. Even after leaving a room clears chat, timing and activity such as sending a message or switching devices can remain in the logs. The records carry no user signature and can’t establish who said what.

Clearing logs affects in-app logs for **all accounts** on this device. Handle exports, shared copies and backups separately.

## Where should site operators look? {#server}

The official image writes application logs to `log/chirp-YYYY-MM-DD.log` by Hong Kong date. Normal cleanup keeps today and the previous six days. Convert times to the same zone before comparing them with UTC client results. The supplied Compose setup disables Docker logging for the app and LiveKit. [Check server logs](/en/hosting/troubleshooting#logs).

The client setting doesn’t turn off proxy logs or monitoring. Review full URLs, addresses and temporary credentials before sharing a report. Keep raw signaling data private. See the [privacy notes](/en/privacy).

[Apple recorder](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientLog.swift) · [Android events](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/LogEvent.kt) · [Windows queue](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/journal.go) · [Server logs](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/logging/daily.go)
