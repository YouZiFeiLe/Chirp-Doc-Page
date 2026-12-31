(
  set -eu
  umask 077
  cd /data/chirp
  test ! -L .deploy.lock
  exec 9>.deploy.lock
  flock -n 9 || { echo 'STOP · .deploy.lock' >&2; exit 1; }
  test ! -e data && test ! -L data || exit 1
  test ! -e log && test ! -L log || exit 1
  for name in root-backup .initializing .image.env .renew-incomplete; do
    test ! -e "$name" && test ! -L "$name" || exit 1
  done
  docker compose config -q
  ids=$(docker compose ps -aq)
  test -z "$ids"
  test ! -L /root/site-data.tar
  test -s /root/site-data.tar
  tar --numeric-owner -xpf /root/site-data.tar
  test -s data/chirp.db
  test -s data/keys/livekit.keys
  test -s data/keys/1/online.key
  install -d -m 0700 -o 65532 -g 65532 log
  docker compose up -d --no-build --pull never --wait --wait-timeout 600
  docker compose ps
  docker compose exec -T app /usr/local/bin/chirp invite
)
