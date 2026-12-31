---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:19:59+08:00'
description: "What was tested at commit 8dcbd9f? Read selected output from 100 rotations, a ten-member room, a resumed transfer and package checks. Find the code and repeat the tests."
---

# Security checks and test evidence

On December 31, 2026, three protocol processes completed **100 scheduled key rotations** on [Chirp commit 8dcbd9f](https://github.com/YouZiFeiLe/Chirp/commit/8dcbd9fcc4835536c38b27ce84103a1b42ba11c7). In a separate Apple media run, ten test accounts joined one room. The iOS simulator resumed an interrupted transfer and verified the complete **100 MiB file**.

These results apply to the source, samples and environment named here. They can help track down regressions. They provide no independent security audit, product certification or confirmation of a Beta release.

[Selected output with local details removed](/evidence/8dcbd9f.txt) · [Test scope](#runs) · [Find the code](#code) · [Android package check](#apk)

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

The `admission` and `attachments` commands select different Swift tests, then run the same room scenario. Adding the counts would overstate coverage.

To reproduce the peer run, pass `--rotations 100` to the test script. We used Go 1.27.5, Rust 1.101.0, Swift 6.4.4 and JDK 27.0.1.1. It did not launch the Windows desktop UI or record audio on an Android phone.

In the five-person call, one person left and came back. For those who stayed, `worst` measures the longest gap in the decoded test tone around each roster change. It tells us how much the original call was affected. The returning member’s wait time is a separate question.

### How do I read the transfer results? {#transfer}

These two lines come from the same ten-member test.

```text
macOS PASS 100 MiB SHA-384, catalog/state/events, 9 verified receipts
iOS PASS iOS Range resumed at 1114112 bytes, full 100 MiB plaintext verified
```

One account sent the file to nine others. The iOS download resumed at offset 1,114,112 bytes and the test checked the final plaintext. This run checked both the receipts recorded by the site and the content on the test device. The [receipt](/en/reference/attachments#receipts) you see in normal use provides only the first of those signals.

## Where can I check a claim? {#code}

Start with the behavior you care about. Read the implementation, then check which conditions the tests exercise.

| Question | Implementation and related cases |
| --- | --- |
| What happens on the first tunnel request? | [Gateway](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go) · [Profile test](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/gateway_test.go) · [First request](/en/reference/api#profile) |
| What if the directory stops halfway through? | [Chunks and end item](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go) · [Limits, timeouts and write failures](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory_test.go) |
| Will an administrator remain after account deletion? | [Transaction](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go) · [Concurrent deletion and last admin](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion_test.go) |
| Can verification follow a friend to another device? | [Relay](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sas.go) · [Device scope, crossed invitations and expiry](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/sas_test.go) |
| Which permit can a device use at rotation? | [Scheduler](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/schedule.go) · [Local checks](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/session.rs) · [Rotation clocks](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/rotation_clock_test.go) |
| Can a new arrival receive an earlier file? | [Recipient list](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go) · [Chat and files across admission](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_content_test.go) |
| Who qualifies for automatic approval on a review site? | [Review manifest](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/demo.go) · [Isolated case](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go) · [Review site limits](/en/hosting/app-review) |

### Dependencies and active algorithms {#dependencies}

The [lockfile](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.lock) includes `ed25519-dalek`. To see what a room actually selects, check the [shared core’s suite constant and group validation](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs#L26). It selects `0x0022`. For the inner tunnel, see [Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpserver/tunnel.go) and [Rust](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/tunnel.rs). Outer HTTPS, media transport and package signing each have their own settings.

Likewise, a deployment template gives you a starting point. In [Compose](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml), `CHIRP_IMAGE` can override the `app` image. The default tag is `latest`. The app and LiveKit use the `none` container logging driver. The bundled Nginx service uses `json-file`. Check the [running image and mounts](/en/hosting/verification#mounts) and [where application logs go](/en/reference/chirplog#server) on your site.

## Why did the APK check fail after signature verification? {#apk}

The file was `Chirp-Android-2027.1.1.1-release.apk`. Its full SHA-256 digest appears in the [selected output](/evidence/8dcbd9f.txt). This result applies only to that file.

- `apksigner` verified the APK v3 signature. [Check the signer](/en/guide/clients#android)
- The [package content check](/en/development/clients#apk) reported `modified packaged license assets/ThirdPartyNotices.txt` in a checkout with LF line endings throughout.
- Four of the six notices in the APK used CRLF and two used LF. All six texts matched after normalizing line endings. With a checkout matching each packaged file’s line endings, the original checker passed.

One check verifies the package signature. The other compares bytes against the repository. If you get a similar warning, check the versions and each difference. Keep the original failure output.

## What still needs checking? {#limits}

Before going live, use the [three-person call checklist](/en/development/testing#call) to try switching headsets and locking the screen. Separately, try a call on a weak connection. Pause for a few seconds and listen for missing words when you start talking again. Record devices, systems, versions, network and steps. Decoding a test tone cannot predict what a conversation will sound like.

These tests also cannot establish that every copy of every key disappears or that an outside observer could never identify a conversation. See [security boundaries](/en/reference/security) and [message origin](/en/reference/deniability#evidence). Report suspected security issues privately under the [security policy](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md).
