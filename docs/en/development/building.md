---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-02T05:05:00+08:00'
description: "Build the Chirp server from source, spin up an isolated loopback gateway, probe its endpoints, and pick the right Go, Rust, and SQLite tests for your change."
---

# Build the server

If you just want a voice room up and running for friends, start with the [prebuilt Docker image](/en/hosting/). This guide is for compiling a local server binary, verifying exactly which revision it represents, and running the test suites behind your changes.

[Compile](#build) · [Start a temporary site](#local) · [Check responses](#check) · [Choose tests](#tests) · [Find fixtures](#fixtures)

## Compile from the public repository {#build}

Install Git and [Go 1.27.5](https://github.com/YouZiFeiLe/Chirp/blob/main/go.mod) on macOS or Linux, and start in a directory that doesn’t already contain `chirp-dev`. The commands below check out the exact revision documented on this page and fetch module dependencies on the first build. If any command fails, stop and fix it before running the binary; every command that follows assumes you’re at the repository root.

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-dev &&
cd chirp-dev &&
git switch --detach 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7 &&
go version &&
sh scripts/go.sh build -o .build/chirp ./cmd/chirp &&
.build/chirp help &&
.build/chirp version
```

[`scripts/go.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/go.sh) wraps the `go` toolchain directly. Unless you override cache paths in your environment, it keeps module and build caches tidy inside the repository’s `.build` directory.

### Why does the binary say 0.14.0-dev? {#version}

That’s the fallback string built into the [CLI entrypoint](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) whenever no version flag is injected at link time. Inspect the four JSON fields printed by `version` for this revision: `"protocol":6`, `"profile":"chirp-room-security-v1"`, `"schema":102`, and `"sqlite_target_version":"3.54.1"`. Keep in mind that these values state what the binary expects—they do not guarantee that an existing site database can be upgraded in place.

To stamp your local binary with the version stored in [VERSION](https://github.com/YouZiFeiLe/Chirp/blob/main/VERSION), compile a second copy under a distinct filename for comparison:

```sh
(
  set -eu
  tag=$(cat VERSION)
  test -n "$tag"
  sh scripts/go.sh build -trimpath -ldflags "-X main.version=$tag" \
    -o .build/chirp-tagged ./cmd/chirp
  .build/chirp-tagged version
)
```

The `2027.1.1.B1-beta` label printed here comes purely from your local `-ldflags` argument. To verify what has actually been published upstream, check [GitHub Releases](https://github.com/YouZiFeiLe/Chirp/releases). When building a container image locally, [pass the version to Docker](/en/hosting/manual#build) in the same way.

## Start a temporary site in an empty directory {#local}

Confirm that port `18115` is free first, and **never aim this scratch run at a live site database**—starting `serve` clears sessions and in-flight transfers left over from any prior process. The subshell below creates a restricted temporary directory and binds the gateway strictly to loopback. When prompted, enter a temporary offline root password twice (16 to 1024 bytes).

```sh
(
  set -eu
  umask 077
  bin="$PWD/.build/chirp"
  work=$(mktemp -d /tmp/chirp-dev.XXXXXXXX)
  printf 'Chirp → %s\n' "$work"
  cd "$work"
  export CHIRP_DATABASE_PATH="$PWD/data/chirp.db"
  export CHIRP_LISTEN_ADDR=127.0.0.1:18115 CHIRP_LOG_LEVEL=info
  unset CHIRP_ROOM_WAIT_IDLE CHIRP_ROOM_WAIT_BUILD
  "$bin" init --origin https://localhost --root "$PWD/test.chirproot"
  "$bin" invite
  exec "$bin" serve
)
```

`invite` prints the connection link and QR code first, and only then does `serve` try to bind the port. **Leave this terminal running and confirm the process hasn’t exited with an error.** Open today’s `log/chirp-YYYY-MM-DD.log` inside the temporary directory printed at startup and verify there is an `http.listening` entry with `listen` set to `127.0.0.1:18115`. If the port was already occupied, stop right here so the next step doesn’t accidentally probe another local service.

Although the site declares `https://localhost`, this scratch setup starts only the plain HTTP gateway—without an HTTPS reverse proxy or a LiveKit media server—so keep the invite to yourself. To test a real voice call, [spin up a dedicated test site](/en/development/testing).

## Check the responses in a second terminal {#check}

Open a second terminal at the same repository root and probe the gateway endpoints. A healthy `healthcheck` exits silently; it always targets `127.0.0.1:18115/healthz`, so use `curl` directly if you changed the listening port.

```sh
.build/chirp healthcheck
for endpoint in livez healthz .well-known/chirp/v6 rtc; do
  curl --noproxy '*' -sS -o /dev/null \
    -w "$endpoint %{http_code} %{content_type} %{size_download}\n" \
    "http://127.0.0.1:18115/$endpoint"
done
```

| Path | Expected result | What it confirms |
| --- | --- | --- |
| `/livez` | 200 | The gateway process is alive and answering HTTP requests |
| `/healthz` | 200 | Internal gateway health checks pass |
| `/.well-known/chirp/v6` | 200, `application/cbor`, nonzero length | The binary site discovery document is served properly |
| `/rtc` | 404 | Normal when talking directly to the gateway without a proxy |

Real clients exchange room signaling via `POST /room/signal` inside the encrypted tunnel, so the GET probes above validate only the gateway itself—not media or calling.
When finished, press `Ctrl+C` in the first terminal, double-check the path printed at startup, and remove only that temporary directory. It holds the scratch database, logs, test root backup, and online private key under `data/keys/`; if you keep it around to reproduce an issue, treat it as key-bearing material.

## Choose the tests for your change {#tests}

**For a quick sanity pass**, run the short Go suite and `go vet`. Short mode skips interoperability tests that compile the native Rust library on the fly.

```sh
sh scripts/go.sh test -short -count=1 ./...
sh scripts/go.sh vet ./...
```

**Whenever your change touches identity, attachments, the database, or room behavior**, run both the native Rust tests and the full default Go suite. You’ll need [Rust 1.101.0 and Cargo](https://github.com/YouZiFeiLe/Chirp/blob/main/rust-toolchain.toml), Git, and a C compiler available as `cc`; Go’s race detector also requires cgo on a [supported platform](https://go.dev/doc/articles/race_detector). Go exercises the native library via a [test bridge](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/bridge.go), though the production Go gateway never needs to ship that client library.

```sh
cargo test --locked --manifest-path Client/apple/MLS/native/Cargo.toml
sh scripts/test-sqlite.sh local
```

[`test-sqlite.sh local`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-sqlite.sh) runs race-enabled tests across every Go package using isolated temporary SQLite files and finishes with `go vet`, allowing up to 30 minutes per package. Default runs exclude the `integration` and `voice_soak` build tags; some tests wait on real key-rotation timers, so brief quiet stretches in the terminal are expected.

You can also run `sh scripts/test-sqlite.sh docker` to execute the [Dockerfile’s test stage](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile) if your machine can build and run `linux/amd64` containers. That stage covers the Go test suite and `vet`; run the Rust unit tests separately.

**Whenever your change touches Rust verification reports, one-shot tickets, authorization, permit deadlines, the voice ratchet, round rotation, or frame delivery**, on trees carrying the signed-off Batch 1 formal verification suite (see public [commit `4c52973`](https://github.com/YouZiFeiLe/Chirp/commit/4c529730b1f5a548eb06b9aafcb9d4cf818163be)), also run `python3 verification/mls/verify.py` (optionally with `--mutations` for V1 mutation controls) and `python3 -B verification/mls/test-verify.py` to execute Kani proofs, TLC model checks, and shared replays. Ordinary Cargo builds and the regressions above never compile `#[cfg(kani)]` proof modules; see [Formal verification](/en/reference/formal-verification#reproduce) for setup and SHA-256 fingerprint checks.

### Reproducing one problem? {#focus}

The first command targets first-admin local fingerprint verification along with guards against stale proofs and deleting the last active administrator. The second exercises messaging and file transfers during room admission, a ten-member room simulation, and the app-review demo environment. `TestDemoReview` requires the `integration` tag—verify that all three print `PASS`, or trim the regex to whichever test you’re debugging.

```sh
sh scripts/go.sh test -race -count=1 \
  ./cmd/chirp ./internal/store \
  -run '^(TestBootstrapRequiresLocalFingerprint|TestDeletionRequiresFreshProofAndSurvivingAdmin)$'

sh scripts/go.sh test -race -count=1 -v \
  -tags=integration -timeout=30m ./internal/testv6 \
  -run '^(TestContentAcrossAdmission|TestTenMemberRoomSimulation|TestDemoReview)$'
```

## Which fixtures do the tests use? {#fixtures}

| Behavior | Fixtures and test code |
| --- | --- |
| Reading identical identity records across languages | [Identity fixtures](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/identity/testdata) and [Go–native interop tests](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go) |
| Wire formats for waiting, member additions, and round switches | [Request, state, and event samples](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/group/testdata) verified by [wire tests](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/waiting_test.go); see also the [room simulation](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_simulation_test.go) |
| Trust records, verification reports, and rotation clocks | [Room protocol fixtures](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/testv6/testdata/room-security-v1) |
| Cross-platform round-tripping of an attachment descriptor | [Attachment fixture](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/testdata/attachment.cbor) and `TestAppleAttachmentVector` |
| Voice frame ratchets and status packets | [Rust tests](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tests.rs) validate the [frame](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-ratchet-vectors.json) and [state fixtures](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-state-vectors.json), while the [Go sample check](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/voice_sample_test.go) validates fresh data generated from a ten-person room |
| Shared core formal verification (Phases 1–4 · signed off) | [TLA+ models, set spec, and shared JSON traces](https://github.com/YouZiFeiLe/Chirp/tree/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls) drive both TLC and Rust control/frame replays; see [Formal verification](/en/reference/formal-verification) |

Next, head to [building the apps](/en/development/clients) or the [integration and listening test guide](/en/development/testing).
