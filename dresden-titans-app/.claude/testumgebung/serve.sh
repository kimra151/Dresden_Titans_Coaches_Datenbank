#!/usr/bin/env bash
# Startet Datenbank und Server aus der Kopie, die .claude/scripts/testumgebung.sh anlegt. Aufruf: serve.sh dev|prod
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$PATH:/opt/homebrew/bin" LC_ALL=en_US.UTF-8 PGOPTIONS='-c client_min_messages=warning'

root=$(dirname "$PWD")
port=${root##*dresden-titans-test-}
[[ $port =~ ^[1-9][0-9]{3,4}$ ]] || { echo "Nur aus der Kopie starten, siehe .claude/scripts/testumgebung.sh"; exit 1; }
dbport=$((port + 20000))
db="postgresql://postgres@127.0.0.1:$dbport/test"
# Die Prozessnummer zählt auch, solange der Port noch frei ist: Ein zweiter Start würde dem ersten sonst die Datenbank löschen
if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null ||
  ps -p "$(cat "$root/serve.pid" 2>/dev/null)" -o command= 2>/dev/null | grep -q serve.sh; then
  echo "Die Testumgebung läuft schon, oder Port $port ist anderweitig belegt."; exit 1
fi
echo $$ >"$root/serve.pid"

# Leere Umgebung: Zugangsdaten aus der Shell erreichen die Kopie nicht. R2 ist erfunden (.invalid gibt es nie),
# Upload-Links entstehen trotzdem, und die Browser-Tests fangen das Hochladen ab.
clean() { env -i PATH="$PATH" HOME="$HOME" LC_ALL="$LC_ALL" NEXT_TELEMETRY_DISABLED=1 \
  DATABASE_URL="$db" DIRECT_URL="$db" NEXT_PUBLIC_URL="http://localhost:$port" \
  R2_ENDPOINT=https://r2.invalid R2_PUBLIC_DOMAIN=https://dateien.invalid R2_BUCKET_NAME=test \
  R2_ACCESS_KEY_ID=test R2_SECRET_ACCESS_KEY=test "$@"; }
sql() { psql -h 127.0.0.1 -p "$dbport" -U postgres -qX -v ON_ERROR_STOP=1 "$@"; }

server=
# Läuft direkt im Signal statt über `exit`: Die Desktop-App schickt TERM zweimal, und in der Bash von macOS
# bricht das zweite Signal das `exit` des ersten ab. Dann bliebe Postgres stehen.
finish() {
  local code=$?
  trap '' INT TERM HUP; trap - EXIT
  # $server ist nur die Zwischen-Shell, Next läuft als ihr Kind
  if [ -n "$server" ]; then pkill -P "$server" || true; fi
  pg_ctl -D "$root/pg" -m fast stop >/dev/null || true
  rm -f "$root/serve.pid"
  exit "$code"
}
trap finish EXIT INT TERM HUP

[ -f "$root/pg/PG_VERSION" ] || initdb -D "$root/pg" -U postgres -A trust -E UTF8 >/dev/null
pg_ctl -D "$root/pg" status >/dev/null || pg_ctl -D "$root/pg" -w -l "$root/pg.log" \
  -o "-p $dbport -h 127.0.0.1 -k '' -c timezone=UTC -c fsync=off" start >/dev/null

sql postgres -c 'DROP DATABASE IF EXISTS test WITH (FORCE)' -c 'CREATE DATABASE test'
out=$(clean node_modules/.bin/prisma generate 2>&1) || { echo "$out"; exit 1; }
out=$(clean node_modules/.bin/prisma migrate deploy 2>&1) || { echo "$out"; exit 1; }
sql test -1 -f testumgebung/seed.sql

mode=dev
if [ "${1:-dev}" = prod ]; then
  # Im Hintergrund, sonst wartet ein Stoppsignal, bis der Build fertig ist
  clean node_modules/.bin/next build & server=$!
  wait "$server"; mode=start
fi
clean node_modules/.bin/next "$mode" -H 127.0.0.1 -p "$port" & server=$!
wait "$server"
