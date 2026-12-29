---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Build Chirp V6 Go server and shared Rust core from source, launch an isolated local test site, and run race, SQLite, cross-language vector, and 10-member deniability suites.
---

# Server Build & Protocol Tests

Run all commands below from the root of the [`YouZiFeiLe/Chirp`](https://github.com/YouZiFeiLe/Chirp) source repository. **Never point local dev commands at a production site directory** (`chirp serve` resets active logins and in-flight transfers on startup).

## 1. Toolchain Requirements

| Tool | Pinned Version / Notes |
| --- | --- |
| **Go** | **`1.27.5`** ([`go.mod`](https://github.com/YouZiFeiLe/Chirp/blob/main/go.mod)); [`scripts/go.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/go.sh) caches under `.build/go-mod` and `.build/go-cache` |
| **Rust** | **`1.101.0`** ([`rust-toolchain.toml`](https://github.com/YouZiFeiLe/Chirp/blob/main/rust-toolchain.toml)) with Cargo & `cc`; Go interop tests compile [`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native) via C bridge |
| **Python 3** | `3.12+` recommended for dependency staging, cross-platform integration scripts, and repo checks |
| **Docker** | Needed for Linux `amd64` container tests and [`deploy/Dockerfile`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile) |

::: tip Keep `modernc.org/libc` Matched to `modernc.org/sqlite`
The Go server uses pure-Go `modernc.org/sqlite v1.64.0` (SQLite `3.54.1`) paired with `modernc.org/libc v1.80.1`. Follow upstream driver guidance and **do not** bump `modernc.org/libc` independently ahead of what `modernc.org/sqlite` pins in its own `go.mod`.
:::

## 2. Build & Run a Temporary Local Site

```sh
mkdir -p .build
sh scripts/go.sh build -o .build/chirp ./cmd/chirp
.build/chirp version   # verify "protocol":6, "profile":"chirp-room-security-v1", and "schema":102
```

Initialize and serve in a disposable temporary directory (prompts twice for a 16–1024 byte test password):

```sh
(
  set -eu
  umask 077
  bin="$PWD/.build/chirp"
  dir=$(mktemp -d)
  printf 'Temp site: %s\n' "$dir"
  cd "$dir"
  export CHIRP_DATABASE_PATH="$PWD/data/chirp.db"
  export CHIRP_LISTEN_ADDR=127.0.0.1:18115 CHIRP_LOG_LEVEL=info
  unset CHIRP_ROOM_WAIT_IDLE CHIRP_ROOM_WAIT_BUILD
  "$bin" init --origin https://localhost --root "$PWD/test.chirproot"
  "$bin" invite
  exec "$bin" serve
)
```

In a second terminal, probe with `GET` (never `curl -I`):

```sh
.build/chirp healthcheck
for endpoint in livez healthz .well-known/chirp/v6 rtc; do
  curl --noproxy '*' -sS -o /dev/null \
    -w "$endpoint %{http_code} %{content_type} %{size_download}\n" \
    "http://127.0.0.1:18115/$endpoint"
done
```

Expected: `/livez` `200`, `/healthz` `200`, `/.well-known/chirp/v6` `200 application/cbor` (>0 bytes), `/rtc` **`404`**. Press `Ctrl+C` and remove the temp directory afterward.

## 3. Core, SQLite & CI Regression Suites

Quick Go-only loop (skips Rust interop tests):

```sh
sh scripts/go.sh test -short -count=1 ./...
```

Full cross-language, race, and SQLite verification:

```sh
export CARGO_HOME="$PWD/.build/cargo-home" CARGO_TARGET_DIR="$PWD/.build/mls-native"
cargo test --locked --manifest-path Client/apple/MLS/native/Cargo.toml
sh scripts/test-sqlite.sh local
```

- `sh scripts/test-sqlite.sh local` runs `go test -race -count=1 -timeout=30m ./...` plus `go vet ./...` (covering 10-peer rooms, seamless 60s rotation, `TestDemoReview`, account deletion, and 100 MiB attachments; use `docker` for a Linux `amd64` test container).

## 4. Targeted Protocol & Deniability Suites

```sh
# 1. CLI, SQLite transactions & HTTP API
sh scripts/go.sh test -race -count=1 ./cmd/chirp ./internal/store ./internal/httpapi

# 2. Go <-> Rust identity, COSE_Sign1, recovery v2 & PQ TLS handshake
sh scripts/go.sh test -race -count=1 -v ./internal/identity ./scripts/identity-vectors

# 3. 10-member simulation, smooth add, cross-cutover content & attachment vector
sh scripts/go.sh test -race -count=1 -timeout=30m -v \
  -run '^(TestRoomAdmissionAtCutover|TestAdditionPreservesNativeRound|TestContentAcrossAdmission|TestTenConcurrentReservations|TestTenMemberRoomSimulation|TestThreeMemberDeparture|TestAppleAttachmentVector)$' \
  ./internal/testv6

# 4. Room security reports, seamless rotation clocks & isolated demo/review site
sh scripts/go.sh test -race -count=1 -v -run '^(TestRotation|TestDemoReview)' ./internal/testv6

# 5. 10-member offline deniability simulation (incl. 26B/42B trust boxes; never pass -short)
sh scripts/go.sh test -race -count=1 -timeout=30m -v -run '^TestRoomDeniabilitySimulation$' ./internal/testv6

# 6. Audit transitive OpenMLS dependency tree
cargo tree --locked --manifest-path Client/apple/MLS/native/Cargo.toml -e normal -i ed25519-dalek
```

## 5. Cross-Language Test Vectors

| Domain | Fixtures | Verifiers |
| --- | --- | --- |
| **Identity & Backup v2** | [`internal/identity/testdata/v6.cbor`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/testdata/v6.cbor) & [`nist.cbor`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/testdata/nist.cbor) | `scripts/identity-vectors/interop_test.go`, Rust `tests.rs`, Swift `IdentityTests.swift` / `RecoveryVectorTests.swift` |
| **Room Security v1 & Seamless Rotation (7 suites)** | [`internal/testv6/testdata/room-security-v1/`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/testv6/testdata/room-security-v1) (`directory`, `relay`, `reports`, `rotation`, `rotation-clock`, `three`, `trust-store` `.json`) | Go `internal/testv6/{reports,rotation,rotation_clock,rotation_echo}_test.go`, Rust `reports/`, and native client tests |
| **Attachments & Thumbnails** | [`internal/testv6/testdata/attachment.cbor`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/testdata/attachment.cbor) | `TestAppleAttachmentVector` & Apple `AttachmentTests.swift` |
| **Voice Frames & State** | [`docs/voice-frame-ratchet-vectors.json`](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-ratchet-vectors.json) & [`docs/voice-frame-state-vectors.json`](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-state-vectors.json) | Rust `include_str!` & Go `internal/testv6/voice_sample_test.go` |
| **Smooth Join & Switch** | [`internal/group/testdata/{waiting,adding,switch}.json`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/group/testdata) | Go `waiting_test.go` & Apple `GroupSessionTests.swift` |

---

**Source references**: [`cmd/chirp/main.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) · [`scripts/test-sqlite.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-sqlite.sh) · [`scripts/identity-vectors`](https://github.com/YouZiFeiLe/Chirp/tree/main/scripts/identity-vectors) · [`internal/testv6`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/testv6)
