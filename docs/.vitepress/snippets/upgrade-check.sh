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
  image=docker.io/youzifeile/chirp-server:2027.1.1.B1-beta
  digest=sha256:ec6a8b4edb9777256945365564e23b4cc49a21ba463f2aae272f269e763e0030
  media=docker.io/livekit/livekit-server:v1.14.1
  proxy=docker.io/linuxserver/swag:5.10.0-ls503
  docker compose -p chirp -f compose.yaml config -q
  services=$(docker compose -p chirp -f compose.yaml config --services)
  set -- "$image" "$media"
  if echo "$services" | grep -Fxq nginx; then set -- "$@" "$proxy"; fi
  actual=$(docker compose -p chirp -f compose.yaml config --images)
  test "$(echo "$actual" | sort)" = "$(printf '%s\n' "$@" | sort)"
  docker image inspect -f '{{json .RepoDigests}}' "$image" | grep -F "$digest"
  docker run --rm --network none --pull never "$image" version
  for ref in "$@"; do
    id=$(docker image inspect -f '{{.Id}}' "$ref")
    printf '%s %s\n' "$ref" "$id"
  done
  echo 'OK'
)
