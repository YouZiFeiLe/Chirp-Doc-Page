(
  set -eu
  cd /data/chirp
  umask 077
  for marker in .initializing .renew-incomplete; do
    if [ -e "$marker" ] || [ -L "$marker" ]; then
      echo "NOTICE · $marker · inspect only, keep the site stopped" >&2
    fi
  done
  python3 -I - <<'PY'
import base64, contextlib, hashlib, os, shutil, sqlite3, tempfile
from pathlib import Path

def encoded(data):
    return base64.urlsafe_b64encode(data).decode().rstrip("=")

src = Path("data")
if src.is_symlink() or os.path.lexists(src / "chirp.db-journal"):
    raise SystemExit("Check data path and journal first")
with tempfile.TemporaryDirectory(prefix="chirp-check-") as directory:
    for name in ("chirp.db", "chirp.db-wal"):
        file = src / name
        if file.is_symlink():
            raise SystemExit("Unexpected symlink")
        if name.endswith("-wal") and not file.exists():
            continue
        if not file.is_file():
            raise SystemExit("Missing or invalid data file")
        shutil.copyfile(file, Path(directory) / name)
    uri = (Path(directory).resolve() / "chirp.db").as_uri() + "?mode=ro"
    with contextlib.closing(sqlite3.connect(uri, uri=True)) as db:
        db.execute("PRAGMA trusted_schema=OFF")
        db.execute("BEGIN")
        if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
            raise SystemExit("Integrity check failed")
        if db.execute("PRAGMA foreign_key_check").fetchone():
            raise SystemExit("Foreign key check failed")
        print("schema", db.execute("PRAGMA user_version").fetchone()[0])
        row = db.execute("SELECT origin,sid,root,generation FROM instance WHERE id=1").fetchone()
        if row is None:
            raise SystemExit("No site record")
        origin, sid, root, generation = row
        print(origin, "sid", encoded(sid), "root", encoded(hashlib.sha384(root).digest()))
        print("generation", generation)
        token = src / "keys" / str(generation) / "delegation.cose"
        if token.is_file() and not token.is_symlink():
            print("delegation SHA-384", hashlib.sha384(token.read_bytes()).hexdigest())
        else:
            print("Check the delegation file")
PY
  find data/keys -exec ls -ldn {} +
)
