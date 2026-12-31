(
  set -eu
  cd /data/chirp
  image=docker.io/youzifeile/chirp-server:2027.1.1.B1-beta
  digest=sha256:ec6a8b4edb9777256945365564e23b4cc49a21ba463f2aae272f269e763e0030
  docker compose config -q
  images=$(docker compose config --images)
  echo "$images"
  for required in "$image" docker.io/livekit/livekit-server:v1.14.1; do
    echo "$images" | grep -Fxq "$required" || { echo "Missing $required"; exit 1; }
  done
  test "$(echo "$images" | wc -l)" -eq 2 || { echo 'Check COMPOSE_PROFILES'; exit 1; }
  docker compose pull
  docker image inspect --format '{{json .RepoDigests}}' "$image" | grep -F "$digest"
  docker run --rm --pull never --network none "$image" version
)
