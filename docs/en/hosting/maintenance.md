---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6 routine upgrades, offline 1-year post-quantum online certificate rotation, consistent backups, interrupted operation forensics, read-only SQLite checks, and three-history migration verification.
---

# Upgrades, Rotation & Recovery

This guide covers the four high-impact lifecycle operations for a Chirp V6 deployment: **routine upgrades**, **offline online-certificate rotation**, **consistent backups & interrupted-operation forensics**, and **three-history migration checks**.

::: warning Golden Rules
- **Routine upgrades** never run `chirp init` or `chirp rotate-online-key`; site identity, connection code, and key generation remain unchanged.
- On any interrupted deploy, rotation error, disk failure, or identity mismatch, **isolate ingress, stop `app`, and preserve `data/` with its matching `-wal` file intact**. Never wipe and re-run `init`, and never blindly retry `rotate-online-key` after an error.
:::

## 1. Routine Software Upgrades

### Before Upgrading

1. **Check compatibility & upgrade the server before clients**: Confirm server and client versions align (latest requires SQLite `schema 102`, `profile: chirp-room-security-v1`, and `chirp-voice-tree-v2`; no in-place upgrade from `schema 101`). Always upgrade the Go gateway (`app`) and **`livekit/livekit-server:v1.14.1`** **before** distributing `2026.12.26+` clients — newer clients send the optional `Chirp-Media-SDK` header on `/room/signal` (which older gateways reject with `400`) and expect an exact CBOR `null` receipt from `/account/delete` (older gateways returned `{}`).
2. **Start Maintenance Window**: Enable maintenance in Space Management so active calls, pairings, and file transfers drain cleanly.
3. **Take an off-box consistent backup**: Record current image digests, key generation, and follow [Consistent Backups & Read-Only Checks](#backup-and-check).
4. **Compare running vs planned images** (CI-managed hosts write `.image.env`, which plain `docker compose up` does **not** load automatically — pass both `--env-file` flags):

```sh
cd /data/chirp
docker inspect -f '{{.Name}} {{.Config.Image}} {{.Image}}' \
  "$(docker compose ps -aq app)" "$(docker compose ps -aq livekit)"
(
  set -eu
  unset CHIRP_IMAGE CHIRP_LIVEKIT_IMAGE CHIRP_PUBLIC_ORIGIN CHIRP_HTTP_PUBLISH_IP \
        CHIRP_LOG_LEVEL CHIRP_ROOM_WAIT_IDLE CHIRP_ROOM_WAIT_BUILD
  if [ -f .image.env ]; then
    docker compose --env-file .env --env-file .image.env config --images
  else
    docker compose --env-file .env config --images
  fi
)
```

### Apply the Update

- **Prebuilt root `compose.yaml`**: Run `docker compose pull` followed by `sh deploy/start.sh` (detects existing site data, skips initialization, and recreates containers cleanly).
- **Source / manual `deploy/compose.yaml`**: Build or pull the target image outside the data directory, update `.env`, verify no CI `.image.env` is present, and run:

```sh
(
  set -eu
  cd /data/chirp
  test ! -e .image.env || { echo 'CI .image.env detected — check deployment workflow.' >&2; exit 1; }
  unset CHIRP_IMAGE CHIRP_LIVEKIT_IMAGE CHIRP_PUBLIC_ORIGIN CHIRP_HTTP_PUBLISH_IP \
        CHIRP_LOG_LEVEL CHIRP_ROOM_WAIT_IDLE CHIRP_ROOM_WAIT_BUILD
  docker compose --env-file .env config --quiet
  docker compose --env-file .env up -d --no-build --wait --wait-timeout 90
)
```

Add `--force-recreate` if you replaced single-file bind mounts (`livekit.yaml`, `livekit.keys`) or changed log drivers.

### Reopen the Site

1. Run [Verification](/en/hosting/verification) to confirm mounts, generation, and discovery manifest match.
2. Sign in on the admin device (process restarts clear active logins, unclaimed pairings, and in-flight attachment transfers while keeping registered devices).
3. **Manually press End Maintenance** (expiration and restarts never clear maintenance) and run a quick two-account smoke check before reopening.

## 2. Offline Online-Certificate Rotation (`chirp rotate-online-key`) {#rotate-online-key}

A Chirp site has two independent certificates:
- **Public HTTPS certificate** for Nginx (renewed via ACME/your CA).
- **Inner post-quantum online certificate (ML-DSA-87)** signed by your offline `server-root.chirproot` (valid for **1 calendar year**), authenticating the Go tunnel and issuing 60-second device authorization snapshots.

### When to Rotate

- Admins receive an in-app alert when `0 < remaining ≤ 30 days`. Also track the exact expiry date externally.
- Inside the **final 60 seconds**, the online signer stops issuing full-TTL device authorization snapshots even if `/healthz` still returns `200`.
- Inspect the current generation (e.g. `1`):

```sh
cd /data/chirp
generation=1
openssl x509 -inform DER -in "data/keys/$generation/online.der" -noout -dates
sha384sum "data/keys/$generation/delegation.cose"
```

::: danger Verify Continuous History Before Rotating
If a previous rotation was interrupted, a disk was swapped, an old backup was restored, or another copy could have published a newer generation, complete the [Read-Only Check](#readonly-db-check) and [Three-History Audit](#three-histories) first. Seeing generation `4` in SQLite does not prove generation `5` was never published.
:::

### Standard Rotation Procedure

**Step 1: Enable maintenance, record connection code, and stop `app` (`livekit` can stay up)**

```sh
cd /data/chirp
docker inspect -f '{{range .Mounts}}{{println .Source .Destination .RW}}{{end}}' "$(docker compose ps -aq app)"
docker compose exec app chirp invite
docker compose stop app
docker compose ps -a
```

**Step 2: Mount offline root backup read-only into a `--network none` one-shot container**

Ensure the backup file is readable by UID `65532:65532` and unreadable by unrelated users (never mount the entire removable drive):

```sh
(
  set -eu
  cd /data/chirp
  media=/mnt/chirp-offline
  mountpoint -q "$media"
  backup="$media/site/server-root.chirproot"
  test -s "$backup"
  id=$(docker compose ps -aq app)
  test -n "$id"
  test "$(docker inspect -f '{{.State.Running}}' "$id")" = false
  image=$(docker inspect -f '{{.Image}}' "$id")
  docker run --rm -it --pull never --user 65532:65532 \
    --read-only --network none --log-driver none \
    --cap-drop ALL --security-opt no-new-privileges \
    -e CHIRP_DATABASE_PATH=/data/chirp.db \
    --mount "type=bind,src=$PWD/data,dst=/data" \
    --mount "type=bind,src=$backup,dst=/server-root.chirproot,readonly" \
    "$image" rotate-online-key --root /server-root.chirproot
)
```

Enter the root password once at `Offline root password:` (hidden input). Success outputs `Online key rotated. Restart chirp and return the backup offline.`. Unmount and disconnect the removable media immediately regardless of outcome:

```sh
umount /mnt/chirp-offline
```

**Step 3: Read-only verify `G+1` and restart `app`**

Run the [Read-Only Check](#readonly-db-check) to confirm `generation` incremented by exactly `1`, **only** the new generation directory contains `online.key` (`0600`), record the new `delegation.cose` SHA-384 and expiry date, retire old private-key copies, then start `app`:

```sh
cd /data/chirp
docker compose start app
docker compose ps
docker compose exec app chirp healthcheck
docker compose exec app chirp invite
```

The `chirp://connect?...` code must remain **verbatim identical** (it pins the offline root, not the online generation). Verify public discovery, sign back in, manually end maintenance, and run a call check.

### Why Errors Must Not Be Blindly Retried

```mermaid
flowchart TD
    A["1. Unlock offline root, verify site & generation G"] --> B["2. Write keys/.issuing-* exclusively, fsync, atomic rename to keys/G+1"]
    B --> C["3. SQLite txn advances generation G→G+1 & clears active logins"]
    C --> D["4. Delete old keys/G/online.key & fsync directory"]
    D --> E["5. Start app to load generation G+1"]
    B -.->|"Crash point A"| F["keys/G+1 exists on disk, DB still at G"]
    C -.->|"Crash point B"| G["DB committed at G+1, old key cleanup failed (logs 'rotation committed')"]
```

- `app` **never hot-reloads** online keys; generation mismatch causes `/healthz`, discovery, and new tunnels to return `503`.
- Rotation **does not change `livekit.keys`** and cannot recall leaked keys.
- Even if the old online certificate has expired or old `online.key` was lost, a reliable DB plus the matching `.chirproot` can still rotate forward cleanly.

## 3. Consistent Backups & Read-Only DB Check {#backup-and-check}

| Artifact | What It Restores | What It Cannot Restore Alone |
| --- | --- | --- |
| `server-root.chirproot` + separate password | Root signing capability (seals only the 32B root seed) | Database, generation history, online keys, `livekit.keys`, accounts (`init` on empty dir creates a new identity) |
| Point-in-time `chirp.db` + matching `-wal` | Site, accounts, device chains, approvals, revocations, sealed friend tables, rooms | `data/keys/`, config, and proof no later mutations occurred |
| `data/keys/` | Public cert history, active `online.key`, `livekit.keys` | Database, root backup, and proof of highest published generation |
| Personal `.chirpkey` | Lets a member request [account recovery](/en/guide/devices) on the original site | Active unbanned account, admin approval, and new device registration; cannot rebuild the server |
| `attachments` volume / `log/` | Ephemeral ciphertext chunks or diagnostics | Never restores voice or chat history |

Always stop `app` (or use SQLite's online backup API — **never hot-copy a live `chirp.db` or mix mismatched `-wal` files**), back up `data/keys/` and Nginx/Compose configs together, and maintain an independent log of every issuance/rotation and retired-key disposal.

### Read-Only Database Check {#readonly-db-check}

With all writers stopped, inspect a **copy** of `chirp.db` and `chirp.db-wal` inside a private temporary directory so read-only tools never create wrong-owner `-shm` files in production:

```sh
(
  set -eu
  cd /data/chirp
  umask 077
  python3 -I - <<'PY'
import base64, contextlib, hashlib, shutil, sqlite3, tempfile
from pathlib import Path

def encoded(value):
    return base64.urlsafe_b64encode(value).rstrip(b"=").decode("ascii")

src = Path("data")
if src.is_symlink() or (src / "chirp.db-journal").exists():
    raise SystemExit("STOP: inspect data path or leftover rollback journal")
with tempfile.TemporaryDirectory(prefix="chirp-check-") as directory:
    for name in ("chirp.db", "chirp.db-wal"):
        source = src / name
        if source.is_symlink():
            raise SystemExit("STOP: data file is a symlink")
        if name.endswith("-wal") and not source.exists():
            continue
        if not source.is_file():
            raise SystemExit("STOP: missing database or unexpected file type")
        shutil.copyfile(source, Path(directory) / name)
    uri = (Path(directory).resolve() / "chirp.db").as_uri() + "?mode=ro"
    with contextlib.closing(sqlite3.connect(uri, uri=True)) as db:
        db.execute("BEGIN")
        if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
            raise SystemExit("STOP: integrity_check failed")
        if db.execute("PRAGMA foreign_key_check").fetchone():
            raise SystemExit("STOP: foreign_key_check failed")
        print("schema", db.execute("PRAGMA user_version").fetchone()[0])
        row = db.execute("SELECT origin,sid,root,generation FROM instance WHERE id=1").fetchone()
        if row is None:
            raise SystemExit("STOP: instance row missing")
        origin, sid, root, generation = row
        print(origin, "sid", encoded(sid), "root", encoded(hashlib.sha384(root).digest()))
        print("generation", generation)
PY
  find data/keys -exec ls -ldn {} +
)
```

Confirm `schema` is `102`, `origin`/`sid`/`root` match your connection code, and `online.key` exists **only** inside the active `generation` directory.

## 4. Interrupted Initialization & Rotation Forensics {#interrupted-ops}

- **Auto-init (`sh deploy/start.sh`) interrupted**: Inspect `.initializing/`. The script writes `.initializing/root-password.txt` and `.initializing/backup/server-root.chirproot`, moves `root-backup/` into place, and moves `.initializing/data/` to `data/` last. Any leftover `.initializing/` blocks re-initialization until audited.
- **Manual `chirp init` interrupted**: SQLite creation happens before password entry, and `.chirproot` / `livekit.keys` are written before the instance row commits. If generation `1` exists in SQLite, treat as committed and verify permissions; if no instance row exists on a provably fresh site, quarantine all artifacts and initialize in a brand-new empty directory.
- **Rotation interrupted** (known pre-stop generation `G`, target `N = G + 1`):

| Read-Only Audit Finding | Action |
| --- | --- |
| DB still `G`, no `.issuing-*` or `N/` | Transaction did not commit; fix root cause and retry targeting `N` |
| DB still `G`, `.issuing-*` or `N/` exists | Only if proven to come from this uncommitted attempt and never exposed, quarantine those exact paths, destroy candidate private key, keep `G` — never activate or overwrite |
| DB already `N` (even on error/no output) | Committed and old logins cleared! Keep `N`, verify permissions, and quarantine only the retired `G/online.key` (if `rotation committed` appeared, fix storage and re-sync old directory) |
| Active generation files missing/corrupt/expired | **Never roll back to an older generation**; rotate forward from DB's current generation with the matching offline root |

## 5. Server Migration & Three-History Audit {#three-histories}

Before migrating or restoring a backup, isolate the old host and verify **three independent monotonic histories**:

1. **Online Key Generation (`instance.generation`)**: Clients persist a generation floor after inner TLS handshake and reject downgrades. Never re-issue generation `5` from a generation `4` backup if generation `5` was ever published.
2. **Account, Device Chain & Revocation Revision (`members.revision`, `revocations`)**: Tracked independently per account. Clients reject older revisions and remember permanent bans/revocations locally.
3. **Encrypted Friend Sync Table (`account_sync.version` + ciphertext digest)**: Clients reject version downgrades and **same-version different-ciphertext** conflicts whenever history exists.

**Decision**:
- **All three histories verified continuous**: Restore matched DB, `data/keys/`, and identical `livekit.keys` (YAML map with 32B API key / 64B secret encoded from 24B / 48B random bytes in unpadded Base64URL). Any new rotation must strictly exceed every previously published generation.
- **Unresolvable history gap or same-version conflict**: Keep the old site isolated and launch a [fresh independent V6 site](/en/hosting/) at a new origin — clients with pinned site roots refuse a different instance or root on the same host and port.

---

**Source references**: [`internal/authorization/keys.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/authorization/keys.go) · [`internal/store/instance.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/instance.go) · [`internal/sqliteutil/initialize.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/sqliteutil/initialize.go) · [`internal/identity/recovery.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/recovery.go) · [`deploy/site.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh)
