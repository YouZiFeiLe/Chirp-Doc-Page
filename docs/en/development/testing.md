---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:19:59+08:00'
description: "A three-person call checklist, repeatable commands for integration tests and a guide to what static checks, protocol processes, simulators and hardware can establish."
---

<script setup>
import CallTestChecklist from '../../.vitepress/theme/components/CallTestChecklist.vue'
</script>

# Integration tests

If the Windows engine opens a test voice frame sent by a Mac, the two agree on how to handle that frame. To find out whether a friend’s Bluetooth headset played it, ask your friend to put the headset on.

[Try a call](#call) · [Quick checks](#quick) · [Three engines](#peers) · [Apple and Docker](#apple) · [Review site](#review) · [Report a problem](#report)

## Try a call with two friends {#call}

Set up a [separate site](/en/hosting/) and three different test accounts. Use at least two platforms. If you only have a development machine, start with the [quick checks](#quick). Keep account deletion, revocation, data removal and shutdown tests off a live site.

Check an item only after observing the expected result. The selections last for this page visit. **Copy the notes before leaving.** The button copies the checklist and your selections to the clipboard. Fill in the device and build information yourself.

<CallTestChecklist />

Compare your results with [lock and window behavior](/en/guide/audio-and-profile#background), [verification progress](/en/guide/rooms-and-friends#pairs) and [file saving](/en/guide/chat#save). Switching devices still leaves just one active session per account. Use separate accounts to compare what two devices hear.

### What should I check during signup? {#backup}

| Device | Saving and reading the backup |
| --- | --- |
| Mac, iPhone or iPad | Choose a folder once. The app writes and reads both files. Use test files to check for name collisions and the option to pick another folder after a save failure |
| Windows | The app saves and checks the files in Documents. Choose **Open folder** and look for both the recovery file and the password file |
| Android | Save both files and look for **Backup ready**. If **Verify backup files** is still available, tap it. If prompted to choose files again, try an unrelated test file to check the warning, then choose the original files |

Store the checked files separately. Complete activation on the original device. [Set up the first administrator](/en/hosting/verification#bootstrap) once on an empty site. After that, have [an administrator approve new members](/en/hosting/admin-console#approval). Test lost-device recovery with a separate regular account and an available admin.

## Start with quick checks {#quick}

Run these examples from the [public repository root](/en/development/building#build) in a macOS or Linux shell. Use Go 1.27.5 and Python 3.11 or later. Go needs to download modules on the first run.

```sh
sh scripts/go.sh test -count=1 -v ./internal/group \
  -run '^(TestReportWireSample|TestAdditionWireSample|TestSwitchWireSample)$'
python3 scripts/check-android.py
python3 -X utf8 Client/windows/scripts/Check-Static.py
```

- **Go** checks [wire samples](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/waiting_test.go) for waiting, additions and switches.
- **The Android checker** compares Go’s tunnel paths with Android’s and Apple’s separately. This revision has 82 paths in each comparison. It also checks resources, permissions and interface declarations. Matching paths alone can’t establish that the requests and responses work.
- **The Windows checker** compares XAML, control commands, protocol events and native interfaces. You can run it on a Mac. For Windows Hello, tray behavior and system audio, [run the app on Windows](/en/development/clients#windows).

For gateway or database changes, add the [race and native tests](/en/development/building#tests).

## Connect three engines on one Mac {#peers}

The [peer test](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-peers.py) starts a temporary gateway and three processes. They run Swift client logic, the Windows Go engine and Android Kotlin/JNI code. They compare chat content, pass test voice frames in six directions, check all three verification pairs and exchange data around scheduled rotations.

Use a [Mac that can run the Apple client](/en/development/clients#apple) with Apple silicon, macOS 27 or later and full Xcode with Swift 6.4 support. Install Go, Rust, Git, Python 3.12 or later, and a desktop JDK with JNI headers. JDK 27 matches the project. First set `JAVA_HOME` to the JDK home directory. If no Java version appears, check the path and JNI headers.

```sh
export JAVA_HOME &&
  test -f "$JAVA_HOME/include/jni.h" &&
  "$JAVA_HOME/bin/java" -version &&
  python3 scripts/test-apple-peers.py --rotations 2
```

`--rotations` accepts 0 to 100 and defaults to 2. Zero covers initial communication and verification only. Each scheduled rotation takes about a minute on the real timer. Allow extra time for the initial build.

For the two-rotation run, wait for a successful exit and the complete line below.

```text
PASS Swift, Windows engine and Android JVM, 3 verified pairs, 6 directions, 2 rotations
```

If it fails, see `apple.log`, `windows.log` or `android.log` under `.build/apple-peers/`. A new run overwrites the logs. Record the platform, time and rotation first. Test frames travel between processes here. The exercise doesn’t involve a headset, physical mic or public media path.

## Apple apps, the simulator and Docker {#apple}

Prepare all three [Apple dependencies](/en/development/clients#mac-app), then install an iOS 27 or later simulator runtime in Xcode. Make sure `openssl`, `xcrun` and `xcodebuild` work in your shell. Run the tests one at a time because they share build directories.

**For authorization, signup and sign-in**, start here. The script starts a local Go gateway and temporary HTTPS service. It runs Swift tests on Mac, then creates an iOS simulator for the signup UI and sign-in flows. Leave that simulator alone while the test runs.

```sh
python3 scripts/test-apple-api.py authorization
```

Check for a successful exit and the final message `iOS restored the background login after tunnel loss and authorization expiry without Face ID`. If only the Mac tests passed, open `.build/stage4-identity/`. Check `ios-identity-ui.log` for registration, `ios-build.log` for compilation and `ios-identity.log` for sign-in.

**For room admission or attachments**, the local Docker engine must support mounting the working directory and running LiveKit for `linux/amd64`. The clients need access to the mapped TCP and UDP ports on the host. The script creates an iPhone 17 Pro simulator and uses a temporary site with Nginx and LiveKit.

[The two commands](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-api.py) select different Swift tests, then run the same room exercise. **Both use `.build/room-checks/`.** If you run both, wait for a successful exit, check the logs below and save a copy before starting the second test.

**Room admission**

```sh
python3 scripts/test-apple-api.py admission
```

**Attachments**

```sh
python3 scripts/test-apple-api.py attachments
```

**Check the logs after each run**

- Both `macOS.log` and `iOS.log` must contain `PASS Stage 5`, `Test roomThroughDocker() passed` and `** TEST EXECUTE SUCCEEDED **`.
- Also look for `PASS waiting across two scheduled rotations` in `macOS.log`. It confirms the waiting participant stayed through two scheduled key changes.

For the five-member rejoin test, start a fresh shell and set only the rejoin count for this command. Choose 1 to 30. Leave rotation and network simulation options unset. Read the `.build/room-five-…` directory printed after `Five-member test logs` for this run.

```sh
CHIRP_ROOM_REJOINS=1 python3 scripts/test-apple-api.py admission
```

### Take turns listening on a Mac and iPhone {#listening}

The [hardware test](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-room-devices.py) also needs Docker. Check that Xcode can sign the test bundle `cn.youzifeile.chirp.join3acheck` and clear any `CHIRP_ROOM_*` variables in this shell. Replace the variables below with the UDID of a paired, unlocked test iPhone, your team ID, the UDID of a dedicated running simulator and the Mac’s private IPv4 address reachable from the phone.

```sh
python3 scripts/test-room-devices.py \
  --device "$IPHONE_UDID" --team "$TEAM_ID" \
  --helper "$SIMULATOR_UDID" --address "$MAC_LAN_IPV4" \
  --visitor iOS --scenario listening
```

1. Allow microphone access and keep the same audio devices throughout. The Mac turns on its mic automatically. The iPhone is a listen-only visitor. Three other members share the simulator. The test panel uses Chinese labels. On the iPhone, tap **加入五人试听房** (join the five-person listening room) as soon as it appears.
2. The test waits about 12 seconds after the visitor joins before starting verification. When both devices show the code, compare all three groups of digits side by side. Only if all match, tap **三组一致** (all three match) on both devices in quick succession. Otherwise choose **不一致，结束测试** (mismatch, end test).
3. Speak into the Mac right after confirming. The simulator also sends a test tone. Note how the tone and voice each sound on the iPhone. The test ends automatically. A successful run prints `PASS five-member device room iOS listening`. Run again with `--visitor macOS` to switch roles.

If the iPhone build fails, read `iOS-build.log` in the folder printed after `Device room results`.

## Check review-site recovery {#review}

Prepare the [Go race test environment](/en/development/building#tests) with Cargo, a C compiler and cgo enabled. The [review-site test](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go) requires the `integration` tag. Confirm you see `--- PASS: TestDemoReview`. A package name and `ok` alone can appear when no test matched.

```sh
sh scripts/go.sh test -race -tags=integration -count=1 -v -timeout=30m \
  -run '^TestDemoReview$' ./internal/testv6
```

Before submitting an app, walk through the [separate review site](/en/hosting/app-review) with the actual submission build. Keep demo accounts and data off ordinary sites.

## Make a problem reproducible {#report}

Record the revision, builds, platforms, devices, audio outputs and networks. Then describe what you did, what you expected and exactly when it went wrong. For example, “Both listeners were using wired headsets. When the third member joined, the Mac heard the whole sentence and the iPhone missed the first two words. It didn’t happen on the second try.”

Review [diagnostic logs](/en/reference/chirplog) before sharing. Leave out invites, backups, recovery passwords, device private keys, verification digits and full-screen captures containing real account details.
