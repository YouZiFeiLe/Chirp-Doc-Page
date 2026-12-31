(
  set -eu
  cd /data/chirp-review
  unset CHIRP_IMAGE CHIRP_LIVEKIT_IMAGE CHIRP_HTTP_PUBLISH_IP CHIRP_PUBLIC_ORIGIN \
    CHIRP_LOG_LEVEL CHIRP_ROOM_WAIT_IDLE CHIRP_ROOM_WAIT_BUILD COMPOSE_FILE COMPOSE_PROFILES
  review_compose() {
    docker compose -p chirp-review --env-file .env -f compose.yaml -f compose.override.yaml "$@"
  }
  review_compose config --images
  printf 'App image ID (sha256:...): '
  IFS= read -r expected
  test "$(docker image inspect -f '{{.Id}}' chirp-server:review)" = "$expected"
  review_compose up -d --no-build --pull never --wait --wait-timeout 90
  review_compose ps
  review_compose exec -T app /usr/local/bin/chirp healthcheck
  review_compose exec -T app /usr/local/bin/chirp invite
)
