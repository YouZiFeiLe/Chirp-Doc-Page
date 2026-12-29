---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Verify Chirp V6 container mounts and discovery manifest, generate the site connection code, bootstrap the first administrator with 96-hex SHA-384 confirmation, and run the two-account room check.
---

# Verification & First Admin

Once the stack is up, follow these four steps in order: **verify mounts & discovery → retrieve the connection code → register and bootstrap the first administrator → verify your first two-account room**.

Re-run Step 1 and Step 4 after every software upgrade, online certificate rotation, or server migration.

## 1. Verify Containers & Public Discovery

### Check Running Containers and Read-Only Mounts

Run in your deployment directory:

```sh
docker compose ps
docker compose port app 18115
docker inspect -f '{{range .Mounts}}{{println .Source .Destination .RW}}{{end}}' \
  "$(docker compose ps -aq app)" "$(docker compose ps -aq livekit)"
docker compose exec app chirp version
docker compose exec app chirp healthcheck
```

Verify that:
- `app` is `healthy` and `livekit` is running/healthy.
- `chirp version` returns JSON containing `"protocol":6`, `"profile":"chirp-room-security-v1"`, and `"schema":102`.
- `chirp healthcheck` exits `0` silently.
- `/data/keys` and `/etc/livekit.keys` report `.RW` as `false`, and no `.chirproot` backup is mounted into any long-running container.
- Neither `18115/TCP` nor `7880/TCP` is reachable from the public internet.

### Compare Direct Upstream vs Public HTTPS Discovery {#compare-discovery}

Replace `origin` with your site URL (if your server cannot hair-pin its own public domain, fetch from an external trusted machine and compare SHA-384 digests):

```sh
(
  set -eu
  umask 077
  origin=https://voice.example.org
  upstream=http://127.0.0.1:18115
  tmp=$(mktemp -d)
  trap 'rm -f "$tmp/local" "$tmp/public"; rmdir "$tmp"' EXIT
  chirp_get() { curl -q -sS --noproxy '*' --max-time 15 "$@"; }
  chirp_check_origin() {
    for endpoint in livez healthz; do
      code=$(chirp_get -o /dev/null -w '%{http_code}' "$1/$endpoint")
      printf '%s %s\n' "$1/$endpoint" "$code"
      test "$code" = 200
    done
    result=$(chirp_get -o "$2" -w '%{http_code} %{content_type}' "$1/.well-known/chirp/v6")
    printf '%s %s\n' "$1/.well-known/chirp/v6" "$result"
    test "$result" = '200 application/cbor'
    test -s "$2"
  }
  chirp_check_origin "$upstream" "$tmp/local"
  chirp_check_origin "$origin" "$tmp/public"
  cmp "$tmp/local" "$tmp/public"
  for endpoint in rtc admin; do
    code=$(chirp_get -o /dev/null -w '%{http_code}' "$origin/$endpoint")
    printf '%s %s\n' "$origin/$endpoint" "$code"
    test "$code" = 404
  done
  echo 'Direct upstream and public discovery manifests match, and /rtc + /admin return 404.'
)
```

::: tip `/livez` vs `/healthz`
- `/livez` checks only that the HTTP process responds.
- `/healthz` also verifies that the **inner online certificate is not expired** and that the **in-memory key generation matches the database**.
- Neither endpoint tests WebSocket upgrades, login, UDP voice, or attachment chunks — always finish with real clients.
:::

## 2. Generate the Site Connection Code

```sh
docker compose exec app chirp invite
```

The first line starts with `chirp://connect?` (encoding origin, `sid`, and `root=` root public key fingerprint), followed by a terminal QR code of the same URI.

- `chirp invite` is idempotent: it **never creates accounts or one-time tokens**.
- The URI remains verbatim identical across normal online certificate rotations because it pins the offline site root.
- Share the URI privately and verify the domain and `root=` fingerprint out-of-band.

## 3. Bootstrap the First Administrator (One-Time Only)

Chirp V6 ships with no default admin account and no web registration portal. The first administrator registers on a native client, and the host operator approves that request after checking its full device certificate fingerprint.

### Register on the Applicant Device

1. Enter or scan the connection code, compare the **Server Root Fingerprint** against `root=`, and connect.
2. Choose **Register Account**, pick an ordinary nickname (reserved names like `admin` are rejected even for the first administrator), and save the client’s `.chirpkey` file and auto-generated **20-character random recovery password** `.txt` separately.
3. Re-select the saved `.chirpkey` to complete byte-for-byte read-back decryption verification and wait out the **5-second confirmation countdown** (personal `.chirpkey` files are unrelated to the server’s `.chirproot`).
4. Submit the approval request and leave the **Request Submitted** receipt visible.

<figure class="compact-figure">
  <img src="/images/mac-receipt.png" alt="macOS registration approval receipt showing the 64-hex request ID and 96-hex device certificate SHA-384 fingerprint" />
  <figcaption>Registration receipt: share only the 64-hex Request ID and 96-hex Device Certificate SHA-384 fingerprint with the operator — never your .chirpkey or password</figcaption>
</figure>

| Field | Format | Usage |
| --- | --- | --- |
| **Request ID** | 64 lowercase hex chars | Passed to `--request` (Account ID has the same length — do not confuse them) |
| **Full Fingerprint** | 96 hex chars | Entered interactively to verify the device's ML-DSA-87 certificate SHA-384 digest |

### Approve on the Server Host

Read the request ID interactively to keep it out of shell history, then run `bootstrap`:

```sh
printf 'Request ID > '
IFS= read -r request_id
docker compose exec app chirp admin bootstrap --request "$request_id"
```

The CLI prints `First administrator`, `Account`, and `Certificate SHA-384`. Verify the applicant and read the 96-hex fingerprint **directly from the applicant device** (never blindly copy the terminal's own output or enter the server root fingerprint). Enter it and press Return. On success:

```text
Approved. Confirm the verified account backup on the device to activate.
```

### Activate & Sign In on the Original Device

1. Return to the applicant device and click **Check Status** (the page switches to an explicit **Approved** confirmation state with **Activate & Sign In** / **Unlock & Sign In**). Submitting the verified-backup activation proof unlocks your lobby session.
2. Confirm **Admin** (iOS/iPadOS/Android) or **Space Management** (macOS/Windows) appears along with the default room (`friends`).

::: danger One-Time Bootstrap Slot
- Once `chirp admin bootstrap` commits, the host bootstrap slot is **permanently consumed**.
- There is currently no CLI command to reset bootstrap, promote another account to admin, or approve account recovery.
- Do not reinstall or wipe the device before first activation. Right after signing in, **[pair a backup admin device](/en/guide/devices)** and test signing in to Space Management — if all active admin devices are lost, nobody remains to approve a `.chirpkey` recovery request.
:::

#### Common Bootstrap Errors

| Symptom / Error | Resolution |
| --- | --- |
| No Request ID after verifying `.chirpkey` | Tap **Submit Approval Request**; if offline during submit, retry or check via **Unlock & Sign In** on the original device |
| `chirp: not found` | Check target site and confirm you did not pass Account ID instead of Request ID; after fingerprint entry, it can also mean bootstrap was already completed |
| `chirp: state changed or key already registered` | Confirm the request is still a pending **registration** (not recovery) and the fingerprint is complete; a typo does not consume the bootstrap slot |
| Terminal disconnected before seeing `Approved.` | Check status and try signing in from the original applicant device before retrying |

## 4. Verify Your First Two-Account Room

From an **external network**, test end-to-end with **two distinct accounts** and non-sensitive data:

1. **Approval & Direct Auto-Join (TOFU)**: Register a second account with the same connection code and approve it in-app under **Space Management → Registrations & Approvals** after checking full ID + 96-hex fingerprint. Without adding friends out-of-room, join the default room directly (mic ON by default) and confirm amber “Security Level Restricted” (`0/1`) with bidirectional audio and text working.
2. **In-Room PQ-SAS Upgrade**: Tap the peer card or “View Security Status” inside the room, complete [3×4-digit PQ-SAS verification](/en/guide/first-call) with an account note, and confirm the banner turns green (“Security Level Ready” `1/1`) with the recovery chime.
3. **Seamless 60-Second Rotation**: Stay in the call **past 60 seconds** to verify `chirp-voice-tree-v2` hands over seamlessly with zero audio dropout or badge flicker.
4. **Multi-Chunk Attachment**: Send a test file **larger than 1 MiB** so multiple `1 MiB` chunk tickets are exercised; download, export, and verify byte-for-byte integrity.
5. **Rejoin Forward Isolation**: Leave and rejoin from one device, confirm prior messages are not replayed, and exchange new messages once the roster settles.

Record the image digests, online key generation, and expiry date, then review [In-App Space Management](/en/hosting/admin-console).

---

**Source references**: [`cmd/chirp/main.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) · [`internal/authorization/keys.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) · [`internal/store/registration.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/registration.go) · [`internal/store/login.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/login.go)
