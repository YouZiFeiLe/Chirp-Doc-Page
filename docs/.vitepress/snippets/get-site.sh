(
  set -eu
  umask 077
  mkdir -p /data
  mkdir /data/chirp
  cd /data/chirp
  mkdir deploy
  base=https://raw.githubusercontent.com/YouZiFeiLe/Chirp/8dcbd9fcc4835536c38b27ce84103a1b42ba11c7
  for file in compose.yaml deploy/start.sh deploy/site.sh; do
    curl -q -fsSL "$base/$file" -o "$file"
  done
  sha256sum -c <<'SUMS'
3983663a2e96877974fbd212d317a3a4e688d394cf38f31ae1a7ffd06013b542  compose.yaml
5bf1b03f08f46c3bef6891b7e3cabba6dd60b188107d67c53be654bbebad8043  deploy/start.sh
b3251abdf420abbe3a1998d8d3316bf53c20b714c78f637031d182c32ebd1a63  deploy/site.sh
SUMS
)
