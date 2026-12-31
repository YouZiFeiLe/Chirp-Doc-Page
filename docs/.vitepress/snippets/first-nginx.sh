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
  chirp_compose() { docker compose -p chirp -f compose.yaml "$@"; }
  services=$(chirp_compose config --services)
  echo "$services" | grep -Fxq nginx || { echo 'Check COMPOSE_PROFILES=https'; exit 1; }
  for service in app livekit; do
    id=$(chirp_compose ps -aq "$service")
    health=$(docker inspect -f '{{.State.Health.Status}}' "$id")
    test "$health" = healthy || { echo "STOP · $service"; exit 1; }
  done
  proxy=$(chirp_compose ps -aq nginx)
  test -z "$proxy" || { echo 'STOP · nginx'; exit 1; }
  chirp_compose pull nginx
  chirp_compose up -d --no-deps --no-build --pull never \
    --wait --wait-timeout 600 nginx
  chirp_compose ps -a
)
