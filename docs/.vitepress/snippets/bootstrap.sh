(
  set -eu
  cd /data/chirp
  printf 'Request ID: '
  IFS= read -r request
  if ! printf '%s\n' "$request" | LC_ALL=C grep -Eq '^[0-9a-f]{64}$'; then
    printf '%s\n' 'Invalid request ID. Copy all 64 lowercase hex characters without spaces.' >&2
    exit 1
  fi
  docker compose exec app /usr/local/bin/chirp admin bootstrap --request "$request"
)
