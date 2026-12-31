(
  set -eu
  umask 077
  host=admin@voice.example.org
  mkdir "$HOME/chirp-handoff"
  cd "$HOME/chirp-handoff"
  for file in server-root.chirproot root-password.txt; do
    ssh -nT -o StrictHostKeyChecking=yes "$host" \
      "sudo -n cat -- /data/chirp/root-backup/$file" > "$file"
    test -s "$file"
  done
  if command -v sha256sum >/dev/null; then
    sha256sum server-root.chirproot root-password.txt
  else
    shasum -a 256 server-root.chirproot root-password.txt
  fi
)
