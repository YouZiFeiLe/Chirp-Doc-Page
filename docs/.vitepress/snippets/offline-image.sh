(
  set -eu
  image=docker.io/youzifeile/chirp-server:2027.1.1.B1-beta
  digest=sha256:ec6a8b4edb9777256945365564e23b4cc49a21ba463f2aae272f269e763e0030
  docker pull --platform linux/amd64 "$image"
  docker image inspect -f '{{json .RepoDigests}}' "$image" | grep -F "$digest"
  docker run --rm --network none --pull never "$image" version
)
