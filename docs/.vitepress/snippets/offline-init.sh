(
  set -eu
  umask 077
  origin=https://voice.example.org
  media=/mnt/chirp-offline
  test "$origin" != https://voice.example.org
  mountpoint -q "$media"
  image=docker.io/youzifeile/chirp-server:2027.1.1.B1-beta
  id=$(docker image inspect -f '{{.Id}}' "$image")
  docker image inspect -f '{{json .RepoDigests}}' "$id" |
    grep -F 'sha256:ec6a8b4edb9777256945365564e23b4cc49a21ba463f2aae272f269e763e0030'
  mkdir /root/chirp-first
  cd /root/chirp-first
  mkdir "$media/site"
  install -d -m 0700 -o 65532 -g 65532 data "$media/site"
  docker run --rm -it --pull never --user 65532:65532 \
    --read-only --network none --log-driver none \
    --cap-drop ALL --security-opt no-new-privileges \
    -e CHIRP_DATABASE_PATH=/data/chirp.db \
    --mount "type=bind,src=$PWD/data,dst=/data" \
    --mount "type=bind,src=$media/site,dst=/offline" \
    "$id" init --origin "$origin" --root /offline/server-root.chirproot
  test -s "$media/site/server-root.chirproot"
  test -s data/chirp.db
  test -s data/keys/1/online.key
  test -s data/keys/livekit.keys
  echo 'OK'
)
