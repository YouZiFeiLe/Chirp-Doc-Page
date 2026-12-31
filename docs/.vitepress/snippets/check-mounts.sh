(
  set -eu
  cd /data/chirp
  docker compose ps
  docker compose port app 18115
  for service in app livekit; do
    id=$(docker compose ps -q "$service")
    test -n "$id"
    docker inspect -f '{{.Image}} {{.State.Status}}' "$id"
    docker inspect -f '{{range .Mounts}}{{println .Source .Destination .RW}}{{end}}' "$id"
  done
  docker compose exec -T app /usr/local/bin/chirp version
  docker compose exec -T app /usr/local/bin/chirp healthcheck
)
