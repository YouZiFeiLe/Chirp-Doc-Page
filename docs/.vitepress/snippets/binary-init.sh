(
  set -eu
  umask 077
  cd /srv/chirp
  mountpoint -q /mnt/chirp-offline
  test -w /mnt/chirp-offline
  printf 'HTTPS origin: '
  IFS= read -r origin
  case "$origin" in https://?*) ;; *) exit 1 ;; esac
  mkdir -m 700 data
  mkdir -m 700 /mnt/chirp-offline/site
  export CHIRP_DATABASE_PATH=/srv/chirp/data/chirp.db
  chirp init --origin "$origin" --root /mnt/chirp-offline/site/server-root.chirproot
  test -s /mnt/chirp-offline/site/server-root.chirproot
)
