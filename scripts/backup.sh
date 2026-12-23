#!/usr/bin/env bash
# Резервна копія Supabase: схема public, дані (public, auth), файли сховища
# і міграції з репозиторію. Результат шифрується паролем (gpg, AES256).
# Запускається щомісяця з .github/workflows/backup.yml. Відновлення: docs/backup.md.
#
# Потрібні змінні середовища:
#   SUPABASE_DB_URL     рядок підключення Session pooler (з паролем бази)
#   BACKUP_PASSPHRASE   пароль для шифрування архіву
# Необовʼязкові: OUT_DIR (backup-out), MEDIA_BASE, MEDIA_BUCKET (public-media),
#   SUPABASE_SECRET_KEY   секретний ключ Supabase для файлів побажань (приватний бакет feedback-files).
#                         Без нього копія створюється, але без цих файлів.
set -euo pipefail

: "${SUPABASE_DB_URL:?Немає SUPABASE_DB_URL: додай секрет у GitHub (див. docs/backup.md)}"
: "${BACKUP_PASSPHRASE:?Немає BACKUP_PASSPHRASE: додай секрет у GitHub (див. docs/backup.md)}"

# Перевіряємо формат рядка до першого підключення: з помилкою в ньому psql
# друкує ім'я користувача, і пароль може потрапити в публічний лог.
url_re='^postgres(ql)?://([^:@/]+):([^@]+)@([^:/@]+)(:[0-9]+)?/[^/?]+'
if [[ ! "$SUPABASE_DB_URL" =~ $url_re ]]; then
  echo "SUPABASE_DB_URL має неправильний формат. Потрібно: postgresql://postgres.<проєкт>:<пароль>@<хост>:5432/postgres (див. docs/backup.md)" >&2
  exit 1
fi
# У GitHub Actions ховаємо пароль у логах, навіть якщо він з'явиться частинами
[ -n "${GITHUB_ACTIONS:-}" ] && echo "::add-mask::${BASH_REMATCH[3]}"

OUT_DIR=${OUT_DIR:-backup-out}
MEDIA_BUCKET=${MEDIA_BUCKET:-public-media}
MEDIA_BASE=${MEDIA_BASE:-https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public}
STAMP=$(date -u +%Y-%m-%d)
NAME="lionslviv-backup-$STAMP"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
dir="$work/$NAME"
mkdir -p "$dir/media" "$OUT_DIR"

db() { psql "$SUPABASE_DB_URL" -X -v ON_ERROR_STOP=1 -At "$@"; }

server_version=$(db -c 'show server_version')
echo "Сервер: $server_version"
echo "Клієнт: $(pg_dump --version)"

# 1. Схема public (для звірки; при відновленні основа: міграції з репозиторію)
pg_dump "$SUPABASE_DB_URL" --schema-only --no-owner --no-privileges --schema=public -f "$dir/schema.sql"

# 2. Дані public і auth. Тимчасові й службові таблиці auth не беремо.
#    Схему storage не беремо: бакет створює міграція, а записи файлів
#    зʼявляються знову, коли файли з media/ завантажують у новий проєкт.
pg_dump "$SUPABASE_DB_URL" --data-only --no-owner --no-privileges \
  --schema=public --schema=auth \
  --exclude-table-data='auth.sessions' \
  --exclude-table-data='auth.refresh_tokens' \
  --exclude-table-data='auth.flow_state' \
  --exclude-table-data='auth.one_time_tokens' \
  --exclude-table-data='auth.mfa_challenges' \
  --exclude-table-data='auth.audit_log_entries' \
  --exclude-table-data='auth.schema_migrations' \
  -f "$dir/data.sql"

# 3. Файли зі сховища (публічний бакет)
media_ok=0; media_fail=0
while IFS= read -r path; do
  [ -z "$path" ] && continue
  # Назви файлів задають користувачі: без абсолютних шляхів і "..", щоб не писати поза $dir/media
  case "$path" in /*|*..*) echo "Пропущено небезпечний шлях: $path" >&2; media_fail=$((media_fail + 1)); continue ;; esac
  enc=$(python3 -c 'import sys, urllib.parse; print("/".join(urllib.parse.quote(p) for p in sys.argv[1].split("/")))' "$path")
  mkdir -p "$dir/media/$(dirname "$path")"
  if curl -fsS --retry 3 -o "$dir/media/$path" "$MEDIA_BASE/$MEDIA_BUCKET/$enc"; then
    media_ok=$((media_ok + 1))
  else
    media_fail=$((media_fail + 1)); echo "Не вдалося завантажити: $path" >&2
  fi
done < <(db -c "select name from storage.objects where bucket_id = '$MEDIA_BUCKET' order by name")

# 3б. Файли побажань (приватний бакет): лише з секретним ключем.
#     Логи публічні: назв цих файлів не друкуємо, ключ передаємо файлом, а не аргументом.
PRIVATE_BUCKET=feedback-files
STORAGE_API=${STORAGE_API:-https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/authenticated}
private_total=$(db -c "select count(*) from storage.objects where bucket_id = '$PRIVATE_BUCKET'")
private_ok=0; private_fail=0; private_note=""
if [ -n "${SUPABASE_SECRET_KEY:-}" ]; then
  [ -n "${GITHUB_ACTIONS:-}" ] && echo "::add-mask::$SUPABASE_SECRET_KEY"
  printf 'apikey: %s\nAuthorization: Bearer %s\n' "$SUPABASE_SECRET_KEY" "$SUPABASE_SECRET_KEY" > "$work/headers"
  while IFS= read -r path; do
    [ -z "$path" ] && continue
    case "$path" in /*|*..*) private_fail=$((private_fail + 1)); continue ;; esac
    enc=$(python3 -c 'import sys, urllib.parse; print("/".join(urllib.parse.quote(p) for p in sys.argv[1].split("/")))' "$path")
    mkdir -p "$dir/$PRIVATE_BUCKET/$(dirname "$path")"
    if curl -fsS --retry 3 -H @"$work/headers" -o "$dir/$PRIVATE_BUCKET/$path" "$STORAGE_API/$PRIVATE_BUCKET/$enc" 2>/dev/null; then
      private_ok=$((private_ok + 1))
    else
      private_fail=$((private_fail + 1))
    fi
  done < <(db -c "select name from storage.objects where bucket_id = '$PRIVATE_BUCKET' order by name")
  rm -f "$work/headers"
elif [ "$private_total" -gt 0 ]; then
  private_note=", пропущено: немає SUPABASE_SECRET_KEY"
fi

# 4. Міграції з репозиторію (якщо скрипт запущено з кореня проєкту)
[ -d supabase/migrations ] && cp -r supabase/migrations "$dir/migrations"

# 5. Опис копії
{
  echo "Lviv International Lions Club: резервна копія від $STAMP (UTC)"
  echo "Сервер PostgreSQL: $server_version"
  echo "Файлів сховища: $media_ok (помилок: $media_fail)"
  echo "Файлів побажань: $private_ok з $private_total (помилок: $private_fail$private_note)"
  echo
  echo "Кількість рядків:"
  for t in $(db -c "select format('%I.%I', table_schema, table_name) from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by 1") auth.users; do
    echo "$t $(db -c "select count(*) from $t")"
  done
} > "$dir/MANIFEST.txt"
cat "$dir/MANIFEST.txt"

# 6. Архів і шифрування
file="$OUT_DIR/$NAME.tar.gz.gpg"
tar -C "$work" -czf - "$NAME" \
  | gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-fd 3 \
        --symmetric --cipher-algo AES256 -o "$file" 3<<<"$BACKUP_PASSPHRASE"
(cd "$OUT_DIR" && sha256sum "$NAME.tar.gz.gpg" > "$NAME.tar.gz.gpg.sha256")

echo "Готово: $file ($(du -h "$file" | cut -f1))"
[ -n "${GITHUB_OUTPUT:-}" ] && echo "name=$NAME" >> "$GITHUB_OUTPUT"
if [ "$media_fail" -gt 0 ]; then echo "::warning::Не всі файли сховища збережено ($media_fail)"; fi
if [ "$private_fail" -gt 0 ]; then echo "::warning::Не всі файли побажань збережено ($private_fail)"; fi
if [ -n "$private_note" ]; then echo "::warning::Файли побажань ($private_total) не в копії: додай секрет SUPABASE_SECRET_KEY (docs/backup.md)"; fi
exit 0
