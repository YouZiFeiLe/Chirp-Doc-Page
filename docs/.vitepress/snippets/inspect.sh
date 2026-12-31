(
  set -u
  cd /data/chirp || exit 1
  for path_name in .initializing .renew-incomplete root-backup; do
    if [ -L "$path_name" ]; then
      echo "SYMLINK · $path_name"
    elif [ -e "$path_name" ]; then
      echo "FOUND · $path_name"
    else
      echo "ABSENT · $path_name"
    fi
  done
  df -h .
  ls -ldn . data data/keys log
  for file in data/chirp.db data/chirp.db-wal data/keys/livekit.keys; do
    if [ -e "$file" ] || [ -L "$file" ]; then
      ls -ldn "$file"
    else
      echo "ABSENT · $file"
    fi
  done
  docker compose config -q || exit 1
  docker compose ps -a &&
    docker compose config --images
)
