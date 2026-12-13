---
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

3. **Go ↔ Apple Smooth-Join Wire Fixture Replay**:
   ```sh
   sh scripts/go.sh test -count=1 -v -run 'TestReportWireSample|TestAdditionWireSample|TestSwitchWireSample' ./internal/group
   swift test --package-path Client/apple \
     --filter 'waitingMatchesGoSnapshotsAndReportBytes|additionMatchesGoTargetAndPairBytes|switchAndPermitsMatchGoBytes|additionWaitsForOrderedDecisionThenImmediatelyRenewsOnce'
   ```

## 2. Three-Device End-to-End Manual QA Checklist

Prepare a fresh test site and three devices on three distinct accounts (Admin Alice, Member Bob, Member Carol — **never sign two devices into the same account to simulate two users**):

### Phase 1: Site Setup, Bootstrap, Profiles & Device Handoff
- [ ] Initialize site, verify `chirp.db`, `data/keys/1/`, `livekit.keys`, offline `.chirproot`, and `chirp invite` root fingerprint.
- [ ] Bootstrap first admin: intentionally select a mismatched `.chirpkey` first to verify read-back rejection, then verify the real file, approve via `chirp admin bootstrap` (96-hex fingerprint), and activate on the original device.
- [ ] Confirm bootstrap cannot run a second time; test **closing new registrations** (new registrations blocked, pending + recovery allowed) and **passworded rooms** (wrong password rejected, right password still requires device verification).
- [ ] Relaunch and cancel biometric unlock to verify auth does not bypass; test landscape/portrait/oversized avatar upload & removal without altering private notes or fingerprints.
- [ ] Pair a backup admin device and test Space Management; practice `.chirpkey` recovery on a member account and confirm old devices remain until manually revoked and friends must re-verify the new device.

### Phase 2: Three-Device Room, Waiting, Voice & Files
- [ ] Alice and Bob join first and send `"before join"`; Carol requests join while only one side has trust. Exercise invite, decline, cancel, and simultaneous-invite flows while Alice and Bob keep talking uninterrupted.
- [ ] Complete mutual 3×4-digit PQ-SAS verification, confirm cutover to 3-member round in Rotation Details, send `"after join"`, and verify Carol receives `"after join"` but not `"before join"`.
- [ ] **Voice & Controls**: Join muted → deny then grant mic permission → speak across two 60s automatic rotations (>2 minutes); verify per-peer volume (`65%`, per-peer mute, full deafen/undeafen preserves `65%` across rotations and resets on leave), Mac close-mutes, and iOS lock/audio-route recovery.
- [ ] **Chat & Files**: Send an exact `4096 B` non-blank message, then verify `4097 B` preserves draft; send an empty file, an image, and a `> 1 MiB` file, checking pause/resume, voice-first throttling, byte-identical export, and sender `Confirmed / Pending / Skipped` counters.
- [ ] **Kick, Takeover & Permanent Revocation**: Kick Carol, send `"after leave"`, verify old entry receives nothing; on a disposable test device verify session takeover and permanent self-revocation (cannot sign in again while keeping a valid admin device intact).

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

**Source references**: [`scripts/test-apple-api.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-api.py) · [`scripts/test-v5-docker.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-v5-docker.py) · [`internal/testv6/room_simulation_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_simulation_test.go) · [`Client/apple/Scripts/Stage5Integration.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Scripts/Stage5Integration.swift)
