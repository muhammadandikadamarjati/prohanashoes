#!/usr/bin/env bash
# Pakai: scripts/cek-produksi.sh [alamat]   (bawaan: https://prohanashoes.vercel.app)
U="${1:-https://prohanashoes.vercel.app}"
ok()  { echo "  OK       $1"; }
bad() { echo "  PERIKSA  $1"; }
code() { curl -s -o /dev/null -w "%{http_code}" "$1"; }
echo "Memeriksa $U"

for path in register forgot-password .env; do
    [ "$(code "$U/$path")" = "404" ] && ok "/$path tertutup (404)" || bad "/$path tidak menjawab 404"
done

c="$(code "$U/admin")"
[ "$c" = "302" ] && ok "/admin meminta login" || bad "/admin menjawab $c (seharusnya 302)"

body="$(curl -s -X POST -H 'Accept: application/json' "$U/login")"
if echo "$body" | grep -q '"trace"\|"exception"'; then bad "APP_DEBUG tampaknya masih true"; else ok "APP_DEBUG mati"; fi

h="$(curl -sI "$U/login")"
for hd in x-frame-options x-content-type-options referrer-policy strict-transport-security; do
    echo "$h" | grep -qi "^$hd:" && ok "header $hd" || bad "header $hd belum ada"
done

s="$(echo "$h" | grep -i '^set-cookie:.*session=' || true)"
if [ -z "$s" ]; then
    bad "cookie sesi tidak terlihat"
else
    echo "$s" | grep -qi 'secure'   && ok "cookie sesi Secure"   || bad "cookie sesi belum Secure"
    echo "$s" | grep -qi 'httponly' && ok "cookie sesi HttpOnly" || bad "cookie sesi belum HttpOnly"
fi
