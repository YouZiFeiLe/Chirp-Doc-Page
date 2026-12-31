(
  set -eu
  umask 077
  origin=https://voice.example.org
  upstream=http://127.0.0.1:18115
  tmp=$(mktemp -d)
  trap 'rm -f "$tmp/local" "$tmp/public"; rmdir "$tmp"' EXIT
  chirp_get() {
    curl -q -sS --noproxy '*' --max-time 15 "$@"
  }
  chirp_check_origin() {
    for endpoint in livez healthz; do
      code=$(chirp_get -o /dev/null -w '%{http_code}' "$1/$endpoint")
      printf '%s %s\n' "$1/$endpoint" "$code"
      test "$code" = 200
    done
    result=$(chirp_get -o "$2" -w '%{http_code} %{content_type}' "$1/.well-known/chirp/v6")
    printf '%s %s\n' "$1/.well-known/chirp/v6" "$result"
    test "$result" = '200 application/cbor'
    test -s "$2"
  }
  chirp_check_origin "$upstream" "$tmp/local"
  chirp_check_origin "$origin" "$tmp/public"
  cmp "$tmp/local" "$tmp/public"
  for endpoint in rtc admin; do
    code=$(chirp_get -o /dev/null -w '%{http_code}' "$origin/$endpoint")
    printf '%s %s\n' "$origin/$endpoint" "$code"
    test "$code" = 404
  done
  echo 'OK'
)
