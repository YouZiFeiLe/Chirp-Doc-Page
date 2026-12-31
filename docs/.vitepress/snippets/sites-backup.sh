(
  set -eu
  umask 077
  cd /data/chirp
  test ! -L .deploy.lock
  exec 9>.deploy.lock
  flock -n 9 || { echo 'STOP · .deploy.lock' >&2; exit 1; }
  for marker in .initializing .renew-incomplete; do
    if [ -e "$marker" ] || [ -L "$marker" ]; then
      echo "STOP · $marker" >&2
      exit 1
    fi
  done
  test ! -L data && test ! -L data/keys && test ! -L data/chirp.db || exit 1
  test -s data/chirp.db && test -d data/keys || exit 1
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
  media=$(docker compose -p chirp -f compose.yaml ps -aq livekit)
  test -n "$media"
  docker inspect -f '{{range .Mounts}}{{println .Type .Source .Destination .RW}}{{end}}' "$media" |
    grep -Fxq "bind $PWD/data/keys/livekit.keys /etc/livekit.keys false"
  backup=$(mktemp -d /root/chirp-backup.XXXXXXXX)
  docker inspect -f '{{.Image}}' "$id" > "$backup/image-id"
  tar --numeric-owner -cpf "$backup/site.tar" .env compose.yaml deploy/start.sh deploy/site.sh data
  tar -df "$backup/site.tar"
  cd "$backup"
  sha256sum image-id site.tar > SHA256SUMS
  sha256sum -c SHA256SUMS
  pwd
)
