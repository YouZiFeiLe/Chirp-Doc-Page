(
  set -eu
  cd /data/chirp
  for dir in data data/keys log; do
    printf '\n%s/%s\n' "$PWD" "$dir"
    findmnt --target "$dir" --output SOURCE,TARGET,FSTYPE
  done
  for service in app livekit; do
    id=$(docker compose -p chirp -f compose.yaml ps --all --quiet "$service")
    test -n "$id" || { echo "Missing $service"; exit 1; }
    docker inspect --format '{{.Name}}{{println}}{{range .Mounts}}{{println .Type .Source .Destination .RW}}{{end}}' "$id"
  done
)
