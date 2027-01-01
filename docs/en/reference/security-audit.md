---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-02T05:05:00+08:00'
description: "Concrete verification evidence at Chirp commit 8dcbd9f: 100 cross-client scheduled rotations, ten-member 100 MiB resumed attachment verification, APK checks, source anchors and replay commands."
---

# Security checks and test evidence

On December 31, 2026, three protocol implementations completed **100 consecutive scheduled key rotations** on [Chirp commit 8dcbd9f](https://github.com/YouZiFeiLe/Chirp/commit/8dcbd9fcc4835536c38b27ce84103a1b42ba11c7). In a separate Apple media run, ten test accounts joined one room while the iOS simulator resumed an interrupted download via HTTP Range and verified the entire **100 MiB file** byte for byte.

To keep expectations grounded: these results cover only the specific commit, fixtures and test environment documented here. They catch protocol and integration regressions effectively, but they **do not constitute an independent third-party security audit, product certification or Beta release guarantee**. For the companion mathematical proofs, finite-state models, automated mutation controls and developer-signed-off Batch 1 hardening targeting the shared Rust core (public commit [`4c52973`](https://github.com/YouZiFeiLe/Chirp/commit/4c529730b1f5a548eb06b9aafcb9d4cf818163be), fixing the timing and commit-boundary defects and expanding the Rust library test suite from 104 to **131** unit tests), see [Formal verification](/en/reference/formal-verification).

[Selected output with local details removed](/evidence/8dcbd9f.txt) · [Test scope](#runs) · [Find the code](#code) · [Formal verification](/en/reference/formal-verification) · [Android package check](#apk)

<E2eeAuditChainDiagram />

## Which checks ran? {#runs}

| Check | Observed result | Repeat it |
| --- | --- | --- |
| Go gateway | The default suite passed with the race detector. `go vet` also ran successfully. Selected cases included ten members, verification invitations, revocation and waiting through rotation | [Build and test](/en/development/building#tests) |
| Shared Rust core | 104 tests passed with locked dependencies, including frame processing, reordering, rotation and reports | [Run the Rust tests](/en/development/building#tests) · [Fixtures](/en/development/building#fixtures) |
| Swift | 296 tests in 10 suites passed in a separate run | [Swift checks](/en/development/clients#swift) |
| Three protocol processes | Swift, the Windows Go engine and Android Kotlin/JNI on one Apple silicon Mac verified all three pairs, exchanged frames in six directions and completed 100 scheduled key rotations | [Peer test](/en/development/testing#peers) |
| Apple sign-in | 62 Mac, 12 iOS UI and 68 iOS logic tests passed. The simulator recovered a background login after tunnel interruptions of 2 and 62 seconds | [Sign-in](/en/development/testing#apple) |
| Apple media | An isolated Nginx, Go and LiveKit setup. Waiting spanned two scheduled rotations. A file kept its original recipients as the room grew from three to four. One separate rejoin cycle ran in a five-member room | [Room tests](/en/development/testing#apple) |

Note on counting: the `admission` and `attachments` commands select different Swift suites before driving the same live room flow, so summing those rows would double-count coverage.

To reproduce the cross-client run, pass `--rotations 100` to the peer harness. The toolchain consisted of Go 1.27.5, Rust 1.101.0, Swift 6.4.4 and JDK 27.0.1.1. That run exercised the protocol engines directly without launching the Windows desktop UI or capturing microphone audio on a physical Android handset.

In the five-member leave-and-rejoin scenario, the logged `worst` figure records the longest gap between decoded test-tone frames observed by members who stayed in the room across each roster transition—measuring disruption to the ongoing call rather than the returning member’s queue wait.

### How do I read the transfer results? {#transfer}

Both lines below come from the same ten-member room run:

```text
macOS PASS 100 MiB SHA-384, catalog/state/events, 9 verified receipts
iOS PASS iOS Range resumed at 1114112 bytes, full 100 MiB plaintext verified
```

One account pushed the file while the other nine downloaded it concurrently. The iOS simulator resumed via Range at offset `1,114,112` bytes and verified all 100 MiB of decrypted plaintext on completion. This test checked both server-side receipts and actual decrypted payload integrity; the [receipt](/en/reference/attachments#receipts) shown during normal use attests only to the first signal.

## Where can I check a claim? {#code}

Never take an architectural summary on faith—pick the invariant you care about, inspect the implementation directly and verify which edge cases the test suite exercises:

| Question | Implementation and related cases |
| --- | --- |
| What happens on the first tunnel request? | [Gateway](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) · [Profile test](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/gateway_test.go) · [First request](/en/reference/api#profile) |
| What if the directory stops halfway through? | [Chunks and end item](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [Limits, timeouts and write failures](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory_test.go) |
| Will an administrator remain after account deletion? | [Transaction](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go) · [Concurrent deletion and last admin](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion_test.go) |
| Can verification follow a friend to another device? | [Relay](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sas.go) · [Device scope, crossed invitations and expiry](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sas_test.go) |
| Which permit can a device use at rotation? | [Scheduler](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/schedule.go) · [Local checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/session.rs) · [Rotation clocks](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/rotation_clock_test.go) |
| Can a new arrival receive an earlier file? | [Recipient list](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go) · [Chat and files across admission](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_content_test.go) |
| Who qualifies for automatic approval on a review site? | [Review manifest](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/demo.go) · [Isolated case](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go) · [Review site limits](/en/hosting/app-review) |
| How are shared Rust core invariants verified? | [Verification runner](https://github.com/YouZiFeiLe/Chirp/blob/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls/verify.py) · [TLA+ models and traces](https://github.com/YouZiFeiLe/Chirp/tree/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls) · [Formal verification](/en/reference/formal-verification) |

### Dependencies and active algorithms {#dependencies}

Auditing [Cargo.lock](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.lock) reveals `ed25519-dalek` as a transitive dependency—yet presence in a lockfile does not mean a primitive is selected on the wire. To verify active room cryptography, inspect the [shared core’s suite constant and group validation](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs#L26) (pinned to `0x0022`). For the inner post-quantum tunnel, inspect [Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go) and [Rust](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/tunnel.rs). Outer HTTPS, WebRTC media transport and package signing each maintain separate configurations.

The same caveat applies to deployment manifests. In [Compose](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml), `CHIRP_IMAGE` can override the `app` image (default tag `latest`); `app` and LiveKit configure the `none` container logging driver while bundled Nginx uses `json-file`. Always verify the [actual running image and mounts](/en/hosting/verification#mounts) alongside [where application logs land](/en/reference/chirplog#server).

## Why did the APK check fail after signature verification? {#apk}

The verified artifact was `Chirp-Android-2027.1.1.1-release.apk`, whose full SHA-256 digest is recorded in the [selected output](/evidence/8dcbd9f.txt) (this result applies exclusively to that file).

- `apksigner` verified the APK v3 signature cleanly. [Check the signer](/en/guide/clients#android)
- Running the [package content check](/en/development/clients#apk) against an all-LF repository checkout flagged `modified packaged license assets/ThirdPartyNotices.txt`.
- Comparing all six packaged notices revealed four files with CRLF endings and two with LF; after line-ending normalization, all six texts matched identically. Re-checking out with line endings matching the packaged files let the original checker pass.

These two checks answer orthogonal questions: one verifies signer identity and package integrity, while the other performs a byte-for-byte comparison against repository sources. Whenever a similar mismatch appears, preserve the initial failure output and inspect every version and text diff.

## What still needs checking? {#limits}

Before rolling out to friends, walk through the [three-person call checklist](/en/development/testing#call) to test headset swaps and background lock-screen behavior. Separately, test on a degraded link: stay silent for a few seconds, speak again, and listen for clipped opening syllables—logging devices, OS builds, app versions, network conditions and reproduction steps. Cleanly decoding a synthetic test tone never replaces human listening tests.

Likewise, these runs do not prove that every copy of every key vanishes across hardware memory or that an outside observer can never correlate a call. Review [security boundaries](/en/reference/security) and [message origin](/en/reference/deniability#evidence), and report suspected vulnerabilities privately under the [security policy](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md).
