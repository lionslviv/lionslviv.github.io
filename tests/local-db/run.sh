#!/usr/bin/env bash
# Проганяє всі міграції і тести ролей на порожній базі PostgreSQL із заглушкою Supabase (stub.sql).
# Підключення: стандартні змінні PGHOST / PGPORT / PGUSER / PGPASSWORD (потрібне право створювати бази).
#   локально:  sudo -u postgres bash tests/local-db/run.sh
#   у CI:      job «sql» у .github/workflows/ci.yml (сервіс postgres:16)
# Необов'язковий аргумент: шаблон міграцій, які пропустити (для перевірки, що тест падає на старій схемі).
set -euo pipefail
cd "$(dirname "$0")/../.."
db="${LIONS_TEST_DB:-lions_rls_test}"
export PGOPTIONS="${PGOPTIONS:-} -c client_min_messages=warning"
skip="${1:-}"

psql -q -v ON_ERROR_STOP=1 -d postgres -c "drop database if exists $db" -c "create database $db"
run() { psql -q -v ON_ERROR_STOP=1 -d "$db" "$@"; }
run -f tests/local-db/stub.sql >/dev/null
for m in supabase/migrations/*.sql; do
  if [ -n "$skip" ] && [[ "$m" == *$skip* ]]; then echo "пропущено: $m"; continue; fi
  run -f "$m" >/dev/null 2>/tmp/lions-migration.log || { echo "Міграція не застосувалась: $m"; cat /tmp/lions-migration.log; exit 1; }
done

fail=0
check() { # check <назва> <файл>
  local line
  line="$(psql -q -At -v ON_ERROR_STOP=1 -d "$db" -f "$2" 2>/tmp/lions-test.log | tail -1)" || { echo "$1: помилка виконання"; cat /tmp/lions-test.log; fail=1; return; }
  local passed="${line%%|*}" rest="${line#*|}"; local total="${rest%%|*}"
  echo "$1: $line"
  [ -n "$passed" ] && [ "$passed" = "$total" ] || fail=1
}
check "tests/rls_roles.sql" tests/rls_roles.sql
if [ -z "$skip" ]; then check "tests/local-db/storage.sql" tests/local-db/storage.sql; fi
exit $fail
