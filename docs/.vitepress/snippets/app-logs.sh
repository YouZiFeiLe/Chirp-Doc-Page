(
  set -eu
  cd /data/chirp
  ls -lt log/
  tail -n 50 "log/chirp-$(TZ=Asia/Hong_Kong date +%F).log"
)
