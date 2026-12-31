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
  id=$(docker compose -p chirp -f compose.yaml ps -aq app)
  test -n "$id"
  test "$(docker inspect -f '{{.State.Status}}' "$id")" = exited
  project=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project.working_dir"}}' "$id")
  test "$project" = "$PWD"
  mounts=$(docker inspect -f '{{range .Mounts}}{{println .Type .Source .Destination .RW}}{{end}}' "$id")
  printf '%s\n' "$mounts" | grep -Fxq "bind $PWD/data /data true"
  printf '%s\n' "$mounts" | grep -Fxq "bind $PWD/data/keys /data/keys false"
  docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$id" |
    grep -Fxq 'CHIRP_DATABASE_PATH=/data/chirp.db'
  image=$(docker inspect -f '{{.Image}}' "$id")
  docker run --rm -it --pull never --user 65532:65532 \
    --read-only --network none --log-driver none \
    --cap-drop ALL --security-opt no-new-privileges \
    -e CHIRP_DATABASE_PATH=/data/chirp.db \
    --mount "type=bind,src=$PWD/data,dst=/data" \
    --mount "type=bind,src=$backup,dst=/server-root.chirproot,readonly" \
    "$image" rotate-online-key --root /server-root.chirproot
)
