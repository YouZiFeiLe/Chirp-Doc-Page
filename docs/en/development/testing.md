---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: "Chirp V6 isolated integration scripts and pre-release manual QA checklist: auth/login integration, Docker 10-member calls, 3-device QA flow, coverage limits, and pre-commit checks."
---

# Integration & Manual QA

Run every reset, outage, revocation, invalid-input, and load test exclusively against a **disposable test site** — never reuse production identities, `.chirpkey`, or `.chirproot` backups.

## 1. Isolated Integration Scripts (macOS Dev Machine)

With Apple dependencies, iOS 27+ simulators, Docker, and OpenSSL (`req -addext`) ready, run the two integration suites **sequentially** (they share `.build` staging):

1. **Identity, Activation & Foreground Recovery**:
   ```sh
   python3 scripts/test-apple-api.py authorization
   ```
   Verify macOS Swift test pass and `.build/stage4-identity/` iOS logs (cold-start recovery + background disconnect recovery).

2. **Docker Room Voice, Rotation & Attachment Suite** (retains legacy filename while testing full **V6**; quit running Mac Chirp first and ensure `~/Library/Caches/ChirpRoomChecks` does not exist):
   ```sh
   python3 scripts/test-v5-docker.py
   ```
   Confirm both `macOS.log` and `iOS.log` under `.build/room-checks/` report `PASS Stage 5`, `Test roomThroughDocker() passed`, and `** TEST EXECUTE SUCCEEDED **`.

3. **Three-Platform Room Interop** (runs Apple Swift, Windows Go engine, and Android Kotlin/JNI together in one room for staging, encrypted trust reports, and seamless rotation):
   ```sh
   python3 scripts/test-apple-peers.py
   ```

4. **Go ↔ Apple Smooth-Join Fixtures, Demo Site & Static Route Checks**:
   ```sh
   sh scripts/go.sh test -count=1 -v -run 'TestReportWireSample|TestAdditionWireSample|TestSwitchWireSample' ./internal/group
   sh scripts/go.sh test -race -count=1 -v -run 'TestDemoReview' ./internal/testv6
   swift test --package-path Client/apple \
     --filter 'waitingMatchesGoSnapshotsAndReportBytes|additionMatchesGoTargetAndPairBytes|switchAndPermitsMatchGoBytes'
   ```
   Static route verification now covers **82** inner tunnel paths (adding `/account/delete/challenge` and `/account/delete`).

5. **WebRTC DTLS 1.3 Hybrid PQ (`X25519MLKEM768`) Verification**:
   - Against **`livekit/livekit-server:v1.14.1`** and the matching Go gateway, verify all three platforms send `Chirp-Media-SDK: swift | android | windows` on `/room/signal` and negotiate **`DTLS 1.3 (0xFEFC)` + `X25519MLKEM768 (0x11ec)`** (`1120`-byte server share in `ServerHello`).
   - On Windows, run verification with `-RequireHybridDTLS` alongside classical `X25519` fallback peer interop; on Android and Apple, verify `150.7871.10` + FFI `0.20.0` handshakes on device.

## 2. Three-Device End-to-End Manual QA Checklist

Prepare a fresh test site and three devices on three distinct accounts (Admin Alice, Member Bob, Member Carol — **never sign two devices into the same account to simulate two users**):

### Phase 1: Site Setup, Bootstrap, Profiles & Device Handoff
- [ ] Initialize site, verify `chirp.db`, `data/keys/1/`, `livekit.keys`, offline `.chirproot`, and `chirp invite` root fingerprint.
- [ ] Bootstrap first admin: save `.chirpkey` and the auto-generated 20-char recovery password `.txt` separately, intentionally select a mismatched file first to verify read-back rejection, then select the real file and wait out the 5-second countdown before submitting; approve via `chirp admin bootstrap` (96-hex fingerprint) and confirm the **Check Status → Approved → Activate & Sign In** flow on the original device.
- [ ] Confirm bootstrap cannot run twice; test closing registrations, passworded rooms, and **self-service account deletion across all four platforms (macOS, iOS/iPadOS, Windows, Android)** on disposable accounts (confirm exact CBOR `null` receipt on `200 /account/delete`, nickname release, old `.chirpkey` invalidation, and `409 LAST_ADMIN` protection on the final admin).
- [ ] Relaunch and cancel biometric unlock to verify auth does not bypass; test landscape/portrait/oversized avatar upload & removal without altering account private notes or fingerprints.
- [ ] Pair a backup admin device and test Space Management; practice `.chirpkey` recovery on a member account and confirm old devices remain until manually revoked.

### Phase 2: Three-Device Direct Auto-Join, In-Room SAS, Seamless Rotation & Files
- [ ] Alice and Bob join directly without pre-call friend adds (mic ON by default), confirm amber “Security Level Restricted” and send `"before join"`; complete in-room 3×4-digit PQ-SAS with account note and verify the green “Security Level Ready” upgrade and recovery chime.
- [ ] Carol joins the verified room directly: verify Alice and Bob hear the bilingual downgrade warning (replacing regular join chime, uplink held ≤ `300 ms`), the banner drops to Restricted, and Carol never sees `"before join"`. Complete in-room PQ-SAS to restore green; test local **Remove Trust** and confirm it hides the note and drops the banner **without interrupting the call**.
- [ ] **Voice & Seamless Rotation**: Speak across two 60s automatic rotations (>2 minutes) verifying zero audio dropout and steady green/mic badges; test per-peer volume (`65%`, >100% keeping cues at 100%, `0%` mute) and per-platform audio boundaries (desktop close-window mutes, Android screen-lock & external headset swap mute while earpiece↔speaker preserves mic, and **iOS/iPadOS screen-lock/background keeps mic active while incoming/outgoing cellular or system calls or mic preemption auto-leave the room and other media apps mix cleanly**).
- [ ] **Chat & Files**: Send an exact `4096 B` non-blank message, then verify `4097 B` preserves draft; send an empty file, an image, and a `> 1 MiB` file (verifying immediate direct send on all four platforms and safe re-pick cancellation if the formal roster changes mid-pick), checking pause/resume, voice-first throttling, byte-identical export, and `Confirmed / Waiting / Skipped` counters.
- [ ] **Kick, Takeover & Permanent Revocation**: Kick Carol, send `"after leave"`, verify old entry receives nothing; on a disposable test device verify session takeover and permanent self-revocation (revoked/banned devices appear in the read-only Blacklist and cannot sign in again).

## 3. Respecting What Each Suite Actually Covers

| Question | Test Harness | Scope Limit |
| --- | --- | --- |
| Does slot #11 get rejected and do rotations + files survive at 10 members? | Go + Rust `TestTenMemberRoomSimulation` | Protocol & crypto state machine only — **no real mics or speakers** |
| Do macOS & iOS negotiate and play synthetic audio at 10 members? | `scripts/test-v5-docker.py` | Synthetic audio over selected paths — not physical acoustics or Bluetooth |
| Decode-gap spikes during 5-member churn? | 5-member churn harness (asserts max decode gap `< 100 ms`) | Harness-specific assertion; still test on real public networks |
| Real acoustic quality, Bluetooth, lock screen & lossy WAN? | Physical devices (iOS/Mac/Android/Windows) | Log exact commit, OS, audio preset, network conditions, and first anomaly |

## 4. Reporting & Pre-Commit Hygiene

- Verify tests actually ran (watch for `no tests to run`, `0 tests`, or `-short` skips).
- Always sanitize `.chirplog` exports before sharing and remove temporary sites/containers afterward.
- Run formatting hygiene before committing:

```sh
git diff --check
```

---

**Source references**: [`scripts/test-apple-api.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-api.py) · [`scripts/test-apple-peers.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-peers.py) · [`scripts/test-v5-docker.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-v5-docker.py) · [`internal/testv6/room_simulation_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_simulation_test.go) · [`Client/apple/Scripts/Stage5Integration.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Scripts/Stage5Integration.swift)
