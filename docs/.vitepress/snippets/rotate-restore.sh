(
  set -eu
  cd /data/chirp
  test ! -L .deploy.lock
  exec 9>.deploy.lock
  flock -n 9 || { echo 'STOP · .deploy.lock' >&2; exit 1; }
  test ! -e .initializing && test ! -L .initializing || exit 1
  test ! -e .renew-incomplete && test ! -L .renew-incomplete || exit 1
  media=/mnt/offline
  mountpoint -q "$media"
  backup="$media/server-root.chirproot"
  test -f "$backup" && test ! -L "$backup" && test -s "$backup" || exit 1
  test ! -L data && test ! -L data/keys && test ! -L data/chirp.db || exit 1
  test -f data/chirp.db && test -s data/chirp.db || exit 1
  keys=data/keys/livekit.keys
  test -f "$keys" && test ! -L "$keys" && test -s "$keys" || {
    echo 'Stop. Check data/keys/livekit.keys before renewal.' >&2
    exit 1
  }
  ids=$(docker compose -p chirp -f compose.yaml ps -aq)
  test -z "$ids"
  digest=sha256:ec6a8b4edb9777256945365564e23b4cc49a21ba463f2aae272f269e763e0030
  ref=docker.io/youzifeile/chirp-server:2027.1.1.B1-beta
  image=$(docker image inspect -f '{{.Id}}' "$ref")
  docker image inspect -f '{{json .RepoDigests}}' "$image" | grep -F "$digest"
  docker run --rm -it --pull never --user 65532:65532 \
    --read-only --network none --log-driver none \
    --cap-drop ALL --security-opt no-new-privileges \
    -e CHIRP_DATABASE_PATH=/data/chirp.db \
    --mount "type=bind,src=$PWD/data,dst=/data" \
    --mount "type=bind,src=$backup,dst=/server-root.chirproot,readonly" \
    "$image" rotate-online-key --root /server-root.chirproot
)
