---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:11:46+08:00'
description: "Build the Chirp server from source, start an isolated loopback site, check the gateway responses and choose Go, Rust and SQLite tests."
---

# Build the server

If you want to talk with friends, start with the [prebuilt Docker image](/en/hosting/). This page is for building a local binary, checking which code it represents and testing changes.

[Compile](#build) · [Start a temporary site](#local) · [Check responses](#check) · [Choose tests](#tests) · [Find fixtures](#fixtures)

## Compile from the public repository {#build}

Use Git and [Go 1.27.5](https://github.com/YouZiFeiLe/Chirp/blob/main/go.mod) on macOS or Linux. Start in a directory without an existing `chirp-dev` folder. The commands pin the revision used here and download dependencies on the first build. If a step fails, stop and fix the error. Run the new binary only after the build succeeds. Run the remaining examples from the repository root.

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-dev &&
cd chirp-dev &&
git switch --detach 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7 &&
go version &&
sh scripts/go.sh build -o .build/chirp ./cmd/chirp &&
.build/chirp help &&
.build/chirp version
```

[`scripts/go.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/go.sh) calls Go. Unless you specify your own cache paths, it keeps modules and build caches under `.build` in the repository.

### Why does the binary say 0.14.0-dev? {#version}

That’s the [CLI’s default](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) when the build supplies no version string. For this revision, look for `"protocol":6`, `"profile":"chirp-room-security-v1"`, `"schema":102` and `"sqlite_target_version":"3.54.1"` in the JSON output. They describe what the program expects. Check upgrade compatibility separately before using an existing database.

To use the version recorded in [VERSION](https://github.com/YouZiFeiLe/Chirp/blob/main/VERSION), build a second binary for comparison.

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

The resulting `2027.1.1.B1-beta` label came from a local build flag. Check [GitHub Releases](https://github.com/YouZiFeiLe/Chirp/releases) for published releases. For a local container build, [pass the version to Docker](/en/hosting/manual#build) too.

## Start a temporary site in an empty directory {#local}

Make sure nothing is listening on port `18115`. **Keep this test away from a live site database.** Starting `serve` retires the previous process’s sessions and transfers. This subshell creates a new directory and binds the gateway to loopback. Enter a temporary offline root password twice at the prompts. Use 16 to 1024 bytes.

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

`invite` prints the link and QR code before `serve` tries to listen on the port. **Keep this terminal open and check that the process is still running.** In the temporary directory printed above, open today’s `log/chirp-YYYY-MM-DD.log`. Look for `http.listening` with `listen` set to `127.0.0.1:18115`. Stop here if the port was already in use. Otherwise the next steps could test a different service.

The site advertises `https://localhost`. This example starts only the HTTP gateway. It has no HTTPS front end or LiveKit server, so keep this invite to yourself. For a real call, [set up a separate test site](/en/development/testing).

## Check the responses in a second terminal {#check}

From the same repository root, send GET requests. A successful `healthcheck` prints nothing. It always requests `127.0.0.1:18115/healthz`. If you changed the listening port, use `curl` with that port instead.

```sh
.build/chirp healthcheck
for endpoint in livez healthz .well-known/chirp/v6 rtc; do
  curl --noproxy '*' -sS -o /dev/null \
    -w "$endpoint %{http_code} %{content_type} %{size_download}\n" \
    "http://127.0.0.1:18115/$endpoint"
done
```

| Path | Expected result | What you learn |
| --- | --- | --- |
| `/livez` | 200 | The process can answer a request |
| `/healthz` | 200 | The gateway’s health check passes |
| `/.well-known/chirp/v6` | 200, `application/cbor`, nonzero length | The gateway serves a binary site discovery document |
| `/rtc` | 404 | Expected when you contact the gateway directly |

Clients exchange room signaling through `POST /room/signal` inside the tunnel. The GET requests above check the gateway only. They can’t tell you whether a call works.
When you’re done, press `Ctrl+C` in the first terminal. Verify the path printed at startup and remove only the temporary directory created for this run. It contains the database, logs, test root backup and online private key under `data/keys/`. If you keep the directory to reproduce a problem, remember that it contains keys.

## Choose the tests for your change {#tests}

**For an initial check**, run the short suite and static checks. Short mode skips some interoperability tests that build the native library.

```sh
sh scripts/go.sh test -short -count=1 ./...
sh scripts/go.sh vet ./...
```

**For identity, file, database or room changes**, run the native tests and the default Go suite as well. Install [Rust 1.101.0 and Cargo](https://github.com/YouZiFeiLe/Chirp/blob/main/rust-toolchain.toml), Git and a C compiler available as `cc`. Go’s race detector requires cgo and a [supported platform](https://go.dev/doc/articles/race_detector). A [test bridge](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/bridge.go) exercises the native library from Go. The deployed gateway doesn’t need that client library.

```sh
cargo test --locked --manifest-path Client/apple/MLS/native/Cargo.toml
sh scripts/test-sqlite.sh local
```

[`test-sqlite.sh local`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-sqlite.sh) runs race tests for all Go packages with isolated test files, then runs `go vet`. Each package gets 30 minutes. The default tests omit the `integration` and `voice_soak` build tags. Some tests wait for actual rotation timers, so you may see long pauses between lines of output.

Alternatively, `sh scripts/test-sqlite.sh docker` runs the [Dockerfile’s test stage](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile). You’ll need to build and run `linux/amd64` images. This stage runs the Go tests and `vet`. Run the Rust unit tests separately.

### Reproducing one problem? {#focus}

The first group checks the first admin’s fingerprint prompt and rejection of stale proofs and attempts to delete the last available admin. The second covers messages and files during admission, a ten-person room and the review site. `TestDemoReview` needs the `integration` tag. Check for a `PASS` line for each of the three tests. Keep only the test names you need in each expression.

```sh
sh scripts/go.sh test -race -count=1 \
  ./cmd/chirp ./internal/store \
  -run '^(TestBootstrapRequiresLocalFingerprint|TestDeletionRequiresFreshProofAndSurvivingAdmin)$'

sh scripts/go.sh test -race -count=1 -v \
  -tags=integration -timeout=30m ./internal/testv6 \
  -run '^(TestContentAcrossAdmission|TestTenMemberRoomSimulation|TestDemoReview)$'
```

## Which fixtures do the tests use? {#fixtures}

| Behavior | Fixtures and code |
| --- | --- |
| Reading identity data across languages | [Identity fixtures](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/identity/testdata) and [Go and native interop tests](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go) |
| Wire formats for waiting, adding members and switching rounds | [Request, state and event samples](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/group/testdata) checked by the [wire tests](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/waiting_test.go). See also the [room simulation](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_simulation_test.go) |
| Trust records, verification reports and rotation clocks | [Room protocol fixtures](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/testv6/testdata/room-security-v1) |
| Reading an attachment descriptor | [Attachment fixture](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/testdata/attachment.cbor) and `TestAppleAttachmentVector` |
| Voice frames and status packets | [Rust tests](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tests.rs) read [frame](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-ratchet-vectors.json) and [state fixtures](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-state-vectors.json). The [Go sample check](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/voice_sample_test.go) uses separate data generated for a ten-person room |

Continue to [building the apps](/en/development/clients) or [interop and listening tests](/en/development/testing).
