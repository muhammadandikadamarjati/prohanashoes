# Pakai dengan: source scripts/tidb.sh
# Menghubungkan TERMINAL INI ke database produksi (TiDB). Password tidak tersimpan di riwayat.
read -rp "Host TiDB: " DB_HOST
read -rp "Nama database: " DB_DATABASE
read -rp "User: " DB_USERNAME
read -rsp "Password: " DB_PASSWORD; echo
export DB_CONNECTION=mysql DB_HOST DB_PORT=4000 DB_DATABASE DB_USERNAME DB_PASSWORD
export MYSQL_ATTR_SSL_CA=/etc/ssl/certs/ca-certificates.crt
OLD_PS1="$PS1"
export PS1="[TIDB-PRODUKSI] $PS1"
tidb_off() {
    unset DB_CONNECTION DB_HOST DB_PORT DB_DATABASE DB_USERNAME DB_PASSWORD MYSQL_ATTR_SSL_CA
    export PS1="$OLD_PS1"
    echo "Terlepas dari TiDB."
}
echo "Terminal ini sekarang terhubung ke database PRODUKSI. Ketik tidb_off kalau sudah selesai."
