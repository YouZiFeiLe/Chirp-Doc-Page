(
  set -eu
  mountpoint -q /mnt/chirp-offline || { echo 'Mount /mnt/chirp-offline first.' >&2; exit 1; }
  printf 'App image ID (sha256:...): '
  IFS= read -r expected
  test "$(docker image inspect -f '{{.Id}}' chirp-local:2027.1.1.B1-beta)" = "$expected"
  docker image tag "$expected" chirp-server:review
  docker pull --platform linux/amd64 docker.io/livekit/livekit-server:v1.14.1
  printf 'HTTPS origin: '
  IFS= read -r origin
  printf 'Public IPv4 for media: '
  IFS= read -r ip
  test "$(docker image inspect -f '{{.Id}}' chirp-server:review)" = "$expected"
  mountpoint -q /mnt/chirp-offline || { echo 'Check the offline drive.' >&2; exit 1; }
  sh deploy/init-demo.sh "$origin" "$ip" /mnt/chirp-offline
)
