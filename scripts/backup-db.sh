#!/usr/bin/env bash
# Pakai: source scripts/tidb.sh   lalu   scripts/backup-db.sh
set -euo pipefail
: "${DB_HOST:?Jalankan dulu: source scripts/tidb.sh}"
command -v mysqldump >/dev/null || { echo "mysqldump belum terpasang. Ubuntu/Debian: sudo apt install mysql-client"; exit 1; }
mkdir -p backups
F="backups/rohana_$(date +%Y%m%d_%H%M).sql"
MYSQL_PWD="$DB_PASSWORD" mysqldump -h "$DB_HOST" -P "${DB_PORT:-4000}" -u "$DB_USERNAME" \
    --ssl-ca="$MYSQL_ATTR_SSL_CA" --single-transaction "$DB_DATABASE" > "$F"
echo "Tersimpan: $F ($(du -h "$F" | cut -f1))"
