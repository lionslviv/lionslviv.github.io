#!/usr/bin/env bash
# Застосовує одну міграцію з supabase/migrations до живої бази. Запуск: Actions → Database migration (docs/site.md, розділ 8).
#   MIGRATION        назва файлу, напр. 20270115000000_example.sql
#   MODE             check (виконати і відкотити) або apply (виконати і зберегти)
#   SUPABASE_DB_URL  рядок підключення Session pooler, той самий секрет, що для резервної копії
# Логи публічні: результати запитів і деталі помилок (у них бувають дані рядків) не друкуються.
set -euo pipefail

: "${SUPABASE_DB_URL:?Немає SUPABASE_DB_URL: див. docs/backup.md}"
MODE=${MODE:-check}
# Усе до цієї дати застосовано вручну; повтор старої міграції міг би повернути прибрані колонки чи функції
BASELINE=20261223100000

fail() { echo "$1" >&2; exit 1; }

# Формат рядка перевіряємо до підключення: інакше psql може надрукувати частину пароля
url_re='^postgres(ql)?://([^:@/]+):([^@]+)@([^:/@]+)(:[0-9]+)?/[^/?]+'
[[ "$SUPABASE_DB_URL" =~ $url_re ]] || fail "SUPABASE_DB_URL має неправильний формат (див. docs/backup.md)"
[ -n "${GITHUB_ACTIONS:-}" ] && echo "::add-mask::${BASH_REMATCH[3]}"

[[ "${MIGRATION:-}" =~ ^([0-9]{14})_[a-z0-9_]+\.sql$ ]] || fail "Потрібна назва файлу на зразок 20270115000000_example.sql"
[[ "${BASH_REMATCH[1]}" > "$BASELINE" ]] || fail "Цю міграцію вже застосовано вручну (усе до $BASELINE включно)"
file="supabase/migrations/$MIGRATION"
[ -f "$file" ] || fail "Немає файлу $file"
# Власні begin/commit у файлі зламали б відкат у режимі check
if grep -qiE '^[[:space:]]*(begin|commit|rollback|start)([[:space:]]+(transaction|work))?[[:space:]]*;' "$file"; then
  fail "У міграції є власні begin/commit: приберіть їх, транзакцію відкриває скрипт"
fi

case "$MODE" in
  check) finish=rollback ;;
  apply) finish=commit ;;
  *) fail "MODE має бути check або apply" ;;
esac

PGOPTIONS="-c client_min_messages=error -c lock_timeout=10s" psql "$SUPABASE_DB_URL" -X -q \
  -v ON_ERROR_STOP=1 -v VERBOSITY=terse -v SHOW_CONTEXT=never \
  -c 'begin' -f "$file" -c "$finish" >/dev/null
if [ "$MODE" = apply ]; then echo "Застосовано: $MIGRATION"; else echo "Перевірено без збереження: $MIGRATION"; fi
