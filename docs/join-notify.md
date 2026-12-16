# Лист про заявку на вступ (`join-notify`)

Форма «Send request» / «Надіслати заявку» на `/join` записує заявку в `contact_requests` (kind = `join`), як і раніше. Після запису Database Webhook Supabase викликає Edge Function `join-notify`, і вона надсилає лист через Resend на адресу з секрету `JOIN_NOTIFY_TO` (з 16.12.2026: президент клубу). Reply-To листа: email заявника, тож «Відповісти» в пошті пише одразу йому. Заявка також лишається в адмінці → «Заявки». Повідомлення з форми «Контакти» (kind = `contact`) листом не йдуть.

Код: `supabase/functions/join-notify/index.ts` (вхід) і `lib.ts` (логіка, тести в `tests/unit.test.mjs`). Адреси отримувачів у репо немає: репо публічне.

## Секрети (Supabase → Edge Functions → Secrets)
| Назва | Значення |
|---|---|
| `RESEND_API_KEY` | ключ Resend (API Keys, доступ Sending) |
| `JOIN_NOTIFY_TO` | отримувач; кілька адрес через кому |
| `JOIN_NOTIFY_FROM` | відправник на підтвердженому в Resend домені, напр. `Lviv International Lions Club <noreply@lviv-international.com>` |
| `WEBHOOK_SECRET` | довгий випадковий рядок; той самий у заголовку вебхука |
| `SITE_URL` | необов'язково, за замовчуванням https://lions.lviv-international.com |

## Налаштування з нуля
1. **Resend** (resend.com, безкоштовно до 3000 листів на місяць): Domains → Add Domain → `lviv-international.com`. Записи DNS, які покаже Resend (DKIM `resend._domainkey`, MX і TXT для `send`), додати в one.com → DNS. Дочекатися статусу Verified. API Keys → Create API Key (Sending access).
2. **Функція:** Supabase → Edge Functions → Deploy a new function → Via Editor, назва `join-notify`, вставити `index.ts` і `lib.ts` з репо (два файли), у налаштуваннях функції вимкнути «Verify JWT with legacy secret» (або CLI: `npx supabase functions deploy join-notify --project-ref lyoicjdpqzvsfluromvo --no-verify-jwt`).
3. **Секрети** з таблиці вище.
4. **Вебхук:** Supabase → Database → Webhooks → Create a new hook: назва `join_notify`, таблиця `contact_requests`, подія Insert, тип Supabase Edge Functions, функція `join-notify`, метод POST, HTTP header `x-webhook-secret` = значення `WEBHOOK_SECRET`.
5. **Перевірка:** надіслати тестову заявку на `/join`, лист має прийти за хвилину. Якщо ні: Edge Functions → join-notify → Logs (401: не збігається секрет, 500: бракує секрету, 502: помилка Resend, текст у лозі) і Resend → Emails.

Змінити отримувача: лише секрет `JOIN_NOTIFY_TO`, без коду і деплою.
