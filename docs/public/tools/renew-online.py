#!/usr/bin/env python3
"""Optional companion to the Chirp knowledge base. Read before running as root.
For an intact, stopped, standard Linux Docker Compose site only. No network
downloads, shell evaluation, password files or automatic stop/start/retry.
Run in the directory containing compose.yaml, after stopping app cleanly.
Keep a consistent backup of database, keys and settings. This tool makes no backup.
  python3 -I /root/renew-online.py --check
  python3 -I /root/renew-online.py /mnt/offline/server-root.chirproot
"""
import argparse
import base64
import contextlib
import fcntl
import hashlib
import json
import os
from pathlib import Path
import sqlite3
import stat
import subprocess
import sys
import tempfile

SITE = Path.cwd()
DATA = SITE / "data"
KEYS = DATA / "keys"
PENDING = SITE / ".renew-incomplete"
DOCKER = ["docker", "--host", "unix:///var/run/docker.sock"]


class Stop(Exception):
    pass


def require(ok, message):
    if not ok:
        raise Stop(message)


def output(*args):
    return subprocess.check_output(args, text=True).strip()


def private_file(path, owner=65532):
    info = path.lstat()
    require(stat.S_ISREG(info.st_mode) and info.st_uid == owner and
            info.st_nlink == 1 and info.st_size > 0 and not info.st_mode & 0o077,
            f"Expected a nonempty private file owned by UID {owner}, no links: {path}")
    return info


def private_dir(path, owner):
    info = path.lstat()
    require(stat.S_ISDIR(info.st_mode) and info.st_uid == owner and
            not info.st_mode & 0o077, f"Expected a private directory owned by UID {owner}: {path}")


def container():
    cid = output(*DOCKER, "compose", "ps", "-aq", "app").splitlines()
    require(len(cid) == 1, "Expected exactly one existing app container")
    app, = json.loads(output(*DOCKER, "inspect", cid[0]))
    labels = app["Config"]["Labels"]
    require(labels.get("com.docker.compose.service") == "app" and
            labels.get("com.docker.compose.project.working_dir") == str(SITE),
            "Wrong Compose project or working directory")
    require(app["State"]["Status"] == "exited" and app["State"]["ExitCode"] == 0,
            "Stop app cleanly first. Do not rotate during a failed startup.")
    mounts = {m["Destination"]: m for m in app["Mounts"]}
    for target, source, write in [("/data", DATA, True), ("/data/keys", KEYS, False)]:
        m = mounts.get(target, {})
        require(m.get("Source") == str(source) and m.get("RW") is write
                and m.get("Type") == "bind", f"Check mount {target}")
    env = dict(s.split("=", 1) for s in app["Config"]["Env"] if "=" in s)
    require(env.get("CHIRP_DATABASE_PATH") == "/data/chirp.db", "Nonstandard database")
    return app["Id"], app["Image"], env.get("CHIRP_PUBLIC_ORIGIN")


def check_files():
    for path in (DATA, KEYS):
        private_dir(path, 65532)
    private_file(KEYS / "livekit.keys")
    db = DATA / "chirp.db"
    private_file(db)
    for suffix in ("-wal", "-journal", "-shm"):
        require(not os.path.lexists(str(db) + suffix),
                "SQLite sidecar found. Stop and inspect a consistent backup. Do not delete files.")
    # Never open the live database with a writer or create root-owned SQLite sidecars.
    with contextlib.closing(sqlite3.connect(db.as_uri() + "?mode=ro&immutable=1", uri=True)) as conn:
        conn.execute("PRAGMA trusted_schema=OFF")
        require(conn.execute("PRAGMA user_version").fetchone() == (102,), "Expected schema 102")
        require(conn.execute("PRAGMA quick_check").fetchall() == [("ok",)], "Check database")
        row, = conn.execute("SELECT origin, sid, root, generation FROM instance WHERE id=1")
    origin, sid, root, generation = row
    require(origin.startswith("https://") and origin.isascii() and origin.isprintable()
            and len(sid) == 32 and len(root) == 2592 and generation > 0, "Check site identity")
    for entry in KEYS.iterdir():
        name = entry.name
        require(not entry.is_symlink() and not name.startswith(".issuing-"),
                "Unfinished issuance or unexpected link. Investigate before rotating.")
        if name.isdecimal():
            require(str(int(name)) == name and 1 <= int(name) <= generation,
                    "Unexpected key generation. Verify issuance history.")
            private_dir(entry, 65532)
            if int(name) != generation:
                require(not os.path.lexists(entry / "online.key"), "Old online.key still present")
    current = KEYS / str(generation)
    for name in ("online.key", "root.der", "online.der", "delegation.cose", "manifest.cose"):
        private_file(current / name)
    digest = hashlib.sha384((current / "delegation.cose").read_bytes()).hexdigest()
    return row, digest


def show(state):
    (origin, sid, root, generation), digest = state
    def b64(data):
        return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")
    print("Site:", origin, "\nsid:", b64(sid), "\nroot:", b64(hashlib.sha384(root).digest()))
    print("Generation:", generation, "\nSHA-384 (delegation.cose):", digest)
    print(output("openssl", "x509", "-inform", "DER", "-in",
                 KEYS / str(generation) / "online.der", "-noout", "-dates"))


def rotate(backup):
    app = container()
    image = app[1]
    sandbox = DOCKER + ["run", "--rm", "--pull", "never", "--user", "65532:65532",
                        "--read-only", "--network", "none", "--log-driver", "none",
                        "--cap-drop", "ALL", "--security-opt", "no-new-privileges"]
    version = json.loads(output(*sandbox, image, "version"))
    require((version.get("service"), version.get("protocol"), version.get("schema"),
             version.get("profile")) == ("chirp", 6, 102, "chirp-room-security-v1"),
            "Unexpected server version. Check the release notes.")
    print("Image:", image, "\nVersion:", version.get("version"))
    before = check_files()
    (origin, sid, root, old), digest = before
    require(origin == app[2], "Container and database disagree on site address")
    show(before)
    if backup is None:
        print("Read-only site checks complete. Compare with independent records.")
        print("Backup media, password, interactive terminal and /run have not been checked.")
        return
    require(sys.stdin.isatty() and sys.stdout.isatty(), "Use a private interactive terminal")
    require(backup.is_absolute() and backup.resolve(strict=True) == backup and
            SITE not in backup.parents and backup.suffix == ".chirproot",
            "Use the absolute path to an offline .chirproot file outside the deployment")
    require(private_file(backup, 0).st_size <= 65536, "Unexpected root backup size")
    require(output("findmnt", "-n", "-o", "FSTYPE", "-T", "/run") == "tmpfs",
            "Expected tmpfs at /run")
    print("\nConfirm sole writer, trusted image, matching history and a consistent backup")
    print("of the database, keys and settings. This tool does not make backups.")
    print(f"Record the attempt off this server now: generation {old} -> {old + 1}.")
    print("This invalidates current logins. Everyone must sign in again.")
    print("The app stays stopped. Ignore the CLI restart reminder until this tool finishes.")
    try:
        answer = input("Type the recorded HTTPS origin and current generation, separated by a space: ")
    except (EOFError, KeyboardInterrupt):
        raise Stop("Cancelled. No rotation attempted.") from None
    require(answer == f"{origin} {old}", "Cancelled. No rotation attempted.")
    with tempfile.TemporaryDirectory(prefix="chirp-renew-", dir="/run") as folder:
        # Only a copy of the encrypted file is presented to the temporary container.
        copy = Path(folder) / "server-root.chirproot"
        copy.write_bytes(backup.read_bytes())
        copy.chmod(0o400)
        os.chown(copy, 65532, 65532)
        require(container() == app and check_files() == before, "Site changed during checks")
        with PENDING.open("x") as record:
            record.write(f"{origin} {old} -> {old+1}\n{digest}\n")
            record.flush()
            os.fsync(record.fileno())
        subprocess.run([*sandbox, "-it", "--name", "chirp-renew-" + app[0][:12],
                        "-e", "CHIRP_DATABASE_PATH=/data/chirp.db",
                        "--mount", f"type=bind,src={DATA},dst=/data",
                        "--mount", f"type=bind,src={copy},dst=/server-root.chirproot,readonly",
                        image, "rotate-online-key", "--root", "/server-root.chirproot"],
                       check=True)
    require(container() == app, "App state changed. Inspect before restarting.")
    after = check_files()
    require(after[0] == (origin, sid, root, old + 1), "Check generation and site identity")
    show(after)
    PENDING.unlink()
    print("Verified one rotation. Unmount and disconnect backup media.")
    print("Record the new details off this server and back up the new generation.")
    print("Follow the restart checks in the guide.")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--check", action="store_true", help="Inspect only, after stopping app")
    group.add_argument("backup", type=Path, nargs="?", help="Absolute path to encrypted site root")
    args = parser.parse_args()
    os.umask(0o077)
    require(sys.platform == "linux" and os.geteuid() == 0, "Use a trusted rootful Linux host")
    require(not any(c in str(SITE) for c in ',\n\r"') and (SITE / "compose.yaml").is_file(),
            "Run from the standard deployment directory")
    private_dir(SITE, 0)
    for name in (".initializing", "root-backup", ".renew-incomplete"):
        require(not os.path.lexists(SITE / name), f"Inspect {name} before proceeding")
    require(not any(os.environ.get(k) for k in ("DOCKER_HOST", "DOCKER_CONTEXT", "COMPOSE_FILE")),
            "Use local Docker without host, context or file overrides")
    options = output(*DOCKER, "info", "--format", "{{.SecurityOptions}}")
    require("rootless" not in options and "userns" not in options, "User namespace mapping detected")
    lock_fd = os.open(".deploy.lock", os.O_WRONLY | os.O_NOFOLLOW | os.O_CREAT, 0o600)
    with os.fdopen(lock_fd, "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        rotate(args.backup)


if __name__ == "__main__":
    try:
        main()
    except (Stop, OSError, subprocess.CalledProcessError, sqlite3.Error,
            ValueError, KeyError, EOFError, KeyboardInterrupt) as exc:
        print("Stopped:", str(exc) or "Interrupted by operator", file=sys.stderr)
        if os.path.lexists(PENDING):
            print("Rotation may have committed even on error. Keep .renew-incomplete.",
                  "Do not retry or restart. Check that the maintenance container has exited,",
                  "then unmount and disconnect backup media. Verify the database generation",
                  "and key files using the interrupted rotation guide.", file=sys.stderr)
        else:
            print("If signing started, check the database generation even without a marker.",
                  "Keep the app stopped if uncertain.",
                  "Disconnect backup media after checking that no maintenance process is running.",
                  file=sys.stderr)
        sys.exit(1)
