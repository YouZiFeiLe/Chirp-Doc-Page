(
  set -eu
  umask 077
  cd /root/chirp-first
  test ! -e site-data.tar && test ! -L site-data.tar || exit 1
  tar --numeric-owner -cpf site-data.tar data
  tar -df site-data.tar
  sha256sum site-data.tar
)
