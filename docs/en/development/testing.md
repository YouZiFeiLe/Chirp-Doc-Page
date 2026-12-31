---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "A three-person call checklist alongside repeatable integration test commands—distinguishing what static checks, live protocol processes, simulators, and real hardware each prove."
---

<script setup>
import CallTestChecklist from '../../.vitepress/theme/components/CallTestChecklist.vue'
</script>

# Integration tests

When the Windows engine decrypts a test voice frame sent by a Mac, you know both sides agree on the wire format and cipher state. To know whether your friend’s Bluetooth headset actually played it cleanly—without clipping the first syllable—your friend still has to put the headset on and listen.

[Try a call](#call) · [Quick checks](#quick) · [Three engines](#peers) · [Apple and Docker](#apple) · [Review site](#review) · [Report a problem](#report)

## Try a call with two friends {#call}

Use a [dedicated test site](/en/hosting/) and three test accounts spanning at least two platforms. If you only have a single development machine handy, start with the [quick checks](#quick) below. Never test account deletion, device revocation, local wipes, or maintenance shutdowns on a live site you rely on.

Check off an item only after you actually observe the expected behavior. Selections live only in the current page session, so **copy your notes before navigating away**—the button places the checklist and its checked states on your clipboard, leaving device and build details for you to fill in.

<CallTestChecklist />

Cross-check what you saw against [lock and window behavior](/en/guide/audio-and-profile#background), [verification progress](/en/guide/rooms-and-friends#pairs), and [file saving](/en/guide/chat#save). Remember that each account still allows only one active session at a time—to compare what two devices hear side by side, sign them in as two different accounts.

### What should I check during signup? {#backup}

| Device | Saving and reading back the backup |
| --- | --- |
| Mac, iPhone, or iPad | Pick one private folder; the app should write and read back both files automatically. Use scratch files to confirm existing names aren’t overwritten and that a failed save lets you pick another folder |
| Windows | The app saves and verifies both files in Documents. Click **Open folder** and confirm both the recovery file and password file are present |
| Android | Save both files and watch for **Backup ready**; if **Verify backup files** still appears, tap it. If asked to pick files again, try an unrelated test file first to verify the error prompt, then select the real files |

Store the verified files in separate places, and finish activation on the applying device before switching hardware. On a brand-new site, [bootstrap the first administrator](/en/hosting/verification#bootstrap) once, then let [an administrator approve regular members](/en/hosting/admin-console#approval). When testing lost-device recovery, use a separate regular account and keep an active admin available to approve it.

## Start with quick checks {#quick}

Run these commands from the [public repository root](/en/development/building#build) in a macOS or Linux shell with Go 1.27.5 and Python 3.11 or later (Go fetches modules on the first run):

```sh
sh scripts/go.sh test -count=1 -v ./internal/group \
  -run '^(TestReportWireSample|TestAdditionWireSample|TestSwitchWireSample)$'
python3 scripts/check-android.py
python3 -X utf8 Client/windows/scripts/Check-Static.py
```

- **Go tests** verify the [wire samples](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/waiting_test.go) for waiting, member additions, and round switches.
- **The Android checker** compares Go’s tunnel paths against Android’s and Apple’s independently—82 paths in each comparison for this revision—and also validates assets, permissions, and interface declarations. Matching route names alone don’t prove request payloads or responses behave properly at runtime.
- **The Windows checker** validates XAML, control commands, protocol events, and native bindings, and runs fine on macOS. For Windows Hello, tray interactions, and local audio hardware, still [run the app on Windows](/en/development/clients#windows).

If you touched the gateway or SQLite store, add the [race and native tests](/en/development/building#tests) as well.

## Connect three engines on one Mac {#peers}

The [three-peer harness](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-peers.py) launches a temporary gateway alongside three live protocol processes: Swift client logic, the Windows Go engine, and Android Kotlin/JNI code. Together they cross-check chat text, pass test voice frames across all six directed paths, verify all three device pairs, and confirm continuity across scheduled key rotations.

You’ll need a [Mac capable of building the Apple client](/en/development/clients#apple) (Apple silicon, macOS 27 or later, full Xcode with Swift 6.4), plus Go, Rust, Git, Python 3.12 or later, and a desktop JDK with JNI headers (JDK 27 matches the project). Point `JAVA_HOME` at the JDK root—if no Java version prints, verify both the path and the JNI headers first.

```sh
export JAVA_HOME &&
  test -f "$JAVA_HOME/include/jni.h" &&
  "$JAVA_HOME/bin/java" -version &&
  python3 scripts/test-apple-peers.py --rotations 2
```

`--rotations` accepts 0 through 100 (default 2). Passing 0 checks initial setup, messaging, and verification quickly without testing scheduled rotations; each rotation waits roughly one real-time minute on top of initial compile time.

Wait for the script to exit cleanly and print this exact line before counting the two-rotation run as passed:

```text
PASS Swift, Windows engine and Android JVM, 3 verified pairs, 6 directions, 2 rotations
```

If anything fails, inspect `apple.log`, `windows.log`, or `android.log` inside `.build/apple-peers/`. Subsequent runs overwrite those logs, so record the failing platform, rotation, and timestamp first. Remember that test frames move strictly between local processes here—they never touch a physical microphone, headset, or public media relay.

## Apple apps, the simulator and Docker {#apple}

Prepare all three [Apple dependencies](/en/development/clients#mac-app), make sure Xcode has an iOS 27 or later simulator runtime installed, and confirm `openssl`, `xcrun`, and `xcodebuild` are available in your shell. Run these harnesses one at a time since they share build directories.

**To test authorization, signup, and sign-in only**, run the entry point below. It brings up a local Go gateway with temporary HTTPS, runs the macOS Swift tests, and boots a fresh iOS simulator to walk through the registration UI and sign-in flows. Leave that simulator untouched while the test runs.

```sh
python3 scripts/test-apple-api.py authorization
```

The authorization suite concludes with background session recovery—verify a clean exit and the message `iOS restored the background login after tunnel loss and authorization expiry without Face ID`. If macOS passes while iOS fails, inspect `.build/stage4-identity/`: `ios-identity-ui.log` covers signup UI, `ios-build.log` covers compilation, and `ios-identity.log` covers sign-in.

**To test room admission or attachments**, your local Docker engine must be able to bind-mount the workspace and run `linux/amd64` LiveKit containers, with host TCP and UDP ports reachable by the clients. The harness creates an iPhone 17 Pro simulator and spins up a temporary Nginx + LiveKit site.

[Both commands](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-api.py) run their own Swift test selections before entering the same Docker room exercise. **Both reuse `.build/room-checks/`**, so if you run both, wait for the first to exit cleanly, check and archive its logs, and only then launch the second.

**Room admission**

```sh
python3 scripts/test-apple-api.py admission
```

**Attachments**

```sh
python3 scripts/test-apple-api.py attachments
```

**Verify the logs after every run**

- Both `macOS.log` and `iOS.log` must contain `PASS Stage 5`, `Test roomThroughDocker() passed`, and `** TEST EXECUTE SUCCEEDED **`.
- `macOS.log` must also contain `PASS waiting across two scheduled rotations`, confirming the waiting member stayed healthy across two scheduled key rotations.

To exercise five-member leave-and-rejoin cycles specifically, open a clean shell and pass only the rejoin count (1 to 30; don’t combine it with custom rotation counts or network simulation flags). Rejoin logs land in the `.build/room-five-…` folder printed after `Five-member test logs`.

```sh
CHIRP_ROOM_REJOINS=1 python3 scripts/test-apple-api.py admission
```

### Take turns listening on a Mac and iPhone {#listening}

The [real-hardware listening harness](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-room-devices.py) also requires Docker. Verify Xcode can sign the test bundle `cn.youzifeile.chirp.join3acheck` and clear any `CHIRP_ROOM_*` variables in your shell. Substitute the UDID of a paired, unlocked test iPhone, your development team ID, the UDID of a dedicated running simulator, and the Mac’s LAN IPv4 address reachable from the phone:

```sh
python3 scripts/test-room-devices.py \
  --device "$IPHONE_UDID" --team "$TEAM_ID" \
  --helper "$SIMULATOR_UDID" --address "$MAC_LAN_IPV4" \
  --visitor iOS --scenario listening
```

1. Grant microphone access and avoid switching audio devices mid-test. The Mac unmutes automatically, the iPhone joins as a listen-only visitor, and three other participants run in the simulator. The test panel uses Chinese labels—tap **加入五人试听房** (join the five-person listening room) on the iPhone as soon as it appears.
2. About 12 seconds after the visitor joins, verification begins. Once both devices display the safety code, compare all three groups of digits side by side. If every group matches, tap **三组一致** (all three match) on both devices in quick succession; if anything differs, tap **不一致，结束测试** (mismatch, end test).
3. Speak into the Mac right after confirming. Because the simulator also transmits a test tone, note how both the tone and your voice sound on the iPhone. The harness wraps up automatically and prints `PASS five-member device room iOS listening` on success. Swap directions by running again with `--visitor macOS`.

If the iPhone build fails, check `iOS-build.log` inside the directory printed after `Device room results`.

## Check review-site recovery {#review}

Set up the full [Go race test environment](/en/development/building#tests) (Cargo, a C compiler, and cgo enabled). The [review-site test](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go) requires the `integration` tag—look specifically for `--- PASS: TestDemoReview`, since a bare package line with `ok` can appear when a regex matches zero tests.

```sh
sh scripts/go.sh test -race -tags=integration -count=1 -v -timeout=30m \
  -run '^TestDemoReview$' ./internal/testv6
```

Before submitting an app for store review, still walk through the [separate review site](/en/hosting/app-review) using the actual submission build. Keep demo accounts and demo data completely off regular sites.

## Make a problem reproducible {#report}

Include the commit revision, build numbers, platforms, hardware models, audio output routes, and network conditions, followed by what you did, what you expected, and the exact moment things diverged—for example: “Both listeners wore wired headsets. When the third member joined, the Mac heard the full sentence while the iPhone clipped the first two words; it did not reproduce on the second attempt.”

Audit any [diagnostic logs](/en/reference/chirplog) before attaching them, and never post real invite links, backups, recovery passwords, device private keys, verification codes, or full-screen screenshots that expose real account details.
