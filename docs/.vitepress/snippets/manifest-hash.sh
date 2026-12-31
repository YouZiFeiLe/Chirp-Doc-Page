(
  set -eu
  umask 077
  base=https://voice.example.org
  tmp=$(mktemp)
  trap 'rm -f "$tmp"' EXIT
  result=$(curl -q -fsS --noproxy '*' --max-time 15 -o "$tmp" -w '%{http_code} %{content_type}' "$base/.well-known/chirp/v6")
  test "$result" = '200 application/cbor'
  test -s "$tmp"
  openssl dgst -sha384 < "$tmp"
)
