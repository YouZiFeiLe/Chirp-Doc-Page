(
  set -eu
  cd /data/chirp
  test ! -L .deploy.lock
  exec 9>.deploy.lock
  flock -n 9 || { echo 'STOP · .deploy.lock' >&2; exit 1; }
  for marker in .image.env .initializing .renew-incomplete; do
    if [ -e "$marker" ] || [ -L "$marker" ]; then
      echo "STOP · $marker" >&2
      exit 1
    fi
  done
  test ! -L data && test ! -L data/keys && test ! -L data/chirp.db || exit 1
  test ! -L data/keys/livekit.keys && test ! -L log || exit 1
  test -s data/chirp.db && test -s data/keys/livekit.keys || exit 1
  test -d log && test -d data/keys || exit 1
  docker compose -p chirp -f compose.yaml up -d --no-build --pull never --wait --wait-timeout 600
  docker compose -p chirp -f compose.yaml exec -T app /usr/local/bin/chirp version
  docker compose -p chirp -f compose.yaml exec -T app /usr/local/bin/chirp healthcheck
  docker compose -p chirp -f compose.yaml ps
)
