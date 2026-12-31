(
  set -eu
  docker compose config -q
  python3 -I - <<'PY'
import json, subprocess

def read(*args):
    return subprocess.check_output(["docker", *args], text=True).strip()

services = json.loads(read("compose", "config", "--format", "json"))["services"]
if set(services) not in ({"app", "livekit"}, {"app", "livekit", "nginx"}):
    raise SystemExit("Check the service list")
for name, service in services.items():
    ids = read("compose", "ps", "-aq", name).splitlines()
    if len(ids) != 1:
        raise SystemExit(f"{name} · expected one container")
    old = read("inspect", "-f", "{{.Image}}", ids[0])
    local = read("image", "inspect", "-f", "{{.Id}}", service["image"])
    if not old or old != local:
        raise SystemExit(f"{name} · image ID changed")
    print(name, old)
print("OK")
PY
)
