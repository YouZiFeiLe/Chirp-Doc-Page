(
  set -eu
  test "$(git rev-parse HEAD)" = 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7
  changes=$(git status --porcelain)
  test -z "$changes"
  test "$(cat VERSION)" = 2027.1.1.B1-beta
  docker buildx build --platform linux/amd64 -f deploy/Dockerfile \
    --target app --build-arg CHIRP_VERSION="$(cat VERSION)" \
    --load -t chirp-local:2027.1.1.B1-beta .
  docker run --rm --network none --pull never chirp-local:2027.1.1.B1-beta version
  docker image inspect -f '{{.Id}}' chirp-local:2027.1.1.B1-beta
)
