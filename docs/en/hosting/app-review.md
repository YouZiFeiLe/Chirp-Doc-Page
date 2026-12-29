---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Deploy an isolated Chirp V6 demo & App Review site with chirp init-demo, chirp serve --demo, pre-generated Robin/Wren/Finch kits, and strict security boundaries.
---

# Independent Demo & App Review Site (`--demo`)

When you need to give Apple App Store / Mac App Store reviewers a live site to test voice rooms, Space Management, and self-service account deletion immediately—or spin up an isolated sandbox for friends—Chirp V6 includes a dedicated **independent demo mode** (`chirp init-demo` + `chirp serve --demo`).

::: danger Hard Rule: Never Enable `--demo` on a Production Site
`chirp init-demo` accepts only a **brand-new empty data directory** and must run on an **isolated domain, isolated data directory, separate Compose project (`chirp-review`), and isolated host**. Never launch a production database with `--demo`, and never use a demo site for real daily conversations.
:::

## The Exact Security Boundary Between Demo and Production

End-to-end encryption, inner post-quantum TLS 1.3, seamless 60-second rotations, and room security levels behave **identically** to production. Only one tightly scoped exception exists:

- During initialization, `chirp init-demo` signs a root-backed `data/keys/demo-recovery` policy listing the exact ML-DSA-87 account root keys of 3 pre-generated demo accounts.
- Only when launched with **`chirp serve --demo`** and a valid root-signed `demo-recovery` file does the server **auto-approve `/recover` requests** exclusively for those 3 demo root keys (so reviewers can sign in right away without waiting for manual admin approval).
- **Every other account follows normal rules**: new registrations or recoveries for any non-listed root key still require manual admin approval, and `chirp init-demo` never writes any user recovery keys or passwords into SQLite or `data/keys/`.

## Three Pre-Generated Demo Accounts

Initialization writes `server-root.chirproot`, `Chirp-Demo.zip` (three `.chirpkey` files), and reviewer instructions `Chirp-App-Review.txt` to your offline output directory:

| Demo Account | Role | Intended Purpose |
| --- | --- | --- |
| **`Robin`** | Administrator | Test sign-in, voice/chat/files, and Space Management (approvals, rooms, kicks, maintenance window) |
| **`Wren`** | Regular Member | Pair with `Robin` on a second device to test two-party voice, in-room PQ-SAS upgrade, and seamless rotation |
| **`Finch`** | Regular Member (Deletion Test) | Dedicated account for testing irreversible self-service account deletion on any official platform (macOS, iOS/iPadOS, Windows, Android) without deleting `Robin` or `Wren` |

::: tip Rebuild Fresh Before Every New Review Submission
Once `Finch` is deleted it cannot be recovered, and reviewers may alter `Robin`/`Wren` state. Wipe the old review directory and rerun `init-demo` cleanly before each new submission.
:::

## One-Command Initialization (`deploy/init-demo.sh`)

On a blank Linux `x86_64` host, build the submitted server image tagged `chirp-server:review`:

```sh
docker build --platform linux/amd64 -f deploy/Dockerfile --target app -t chirp-server:review .
docker pull --platform linux/amd64 livekit/livekit-server:v1.14.1
```

Then run [`deploy/init-demo.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/init-demo.sh) interactively with the **isolated review origin**, **media public IPv4**, and **offline parent output directory**:

```sh
sh deploy/init-demo.sh https://review.example.org 203.0.113.10 /mnt/chirp-offline
```

The script verifies no existing `chirp` or `chirp-review` containers/volumes exist, prepares `/data/chirp-review` with `compose.yaml`, `compose.override.yaml` (from [`deploy/compose.demo.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.demo.yaml), setting project `chirp-review` and `serve --demo`), `.env`, and `livekit.yaml`, and runs `chirp init-demo` inside a `--network none --read-only --cap-drop ALL` container.

Move the offline kit (`server-root.chirproot`, `Chirp-Demo.zip`, `Chirp-App-Review.txt`) off the host, configure outer Nginx HTTPS (see [Using Existing Nginx](/en/hosting/existing-nginx)), and start the stack:

```sh
cd /data/chirp-review
docker compose -p chirp-review up -d --no-build --wait --wait-timeout 90
docker compose -p chirp-review exec app chirp healthcheck
```

## Automated Verification (`TestDemoReview`)

[`internal/testv6/demo_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go) and [`internal/store/demo_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/demo_test.go) verify that auto-recovery never activates without `--demo`, tampered `demo-recovery` manifests or non-listed roots are rejected, and the full `Robin`/`Wren`/`Finch` recovery, room call, and self-deletion cycle passes.

---

**Source references**: [`deploy/init-demo.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/init-demo.sh) · [`deploy/compose.demo.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.demo.yaml) · [`internal/authorization/demo.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/demo.go) · [`internal/store/demo.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/demo.go) · [`internal/testv6/demo_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go)
