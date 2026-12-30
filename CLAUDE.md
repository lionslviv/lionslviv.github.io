# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Сайт Lviv International Lions Club (запис LCI погоджується з Lions International; District 134 розформовано в березні 2026). Другий Lions club у Львові: ніколи не позиціонуй його як єдиний чи головний.
Повне ТЗ: документ «ТЗ: сайт Lviv International Lions Club» (розділ 0: стан реалізації і план). Документація: `docs/site.md` (технічна), `docs/editor-guide.md` (для редакторів). Оновлюй їх разом зі змінами функціоналу.

## Стан
- Astro 7 + Tailwind 4, статична збірка, GitHub Pages, власний домен https://lions.lviv-international.com/ (`public/CNAME`; адреса з CNAME має пріоритет над SITE_URL в `astro.config.mjs`; стара lionslviv.github.io переадресовує).
- Бекенд: Supabase (проєкт lyoicjdpqzvsfluromvo, організація lionslviv Org). Публічні параметри в `src/lib/supabase-config.ts`, схема і RLS у `supabase/migrations`.
- Клієнтський API: `src/scripts/api.ts` (вхід за посиланням на email, профілі й ролі, новини, події, коментарі, відгуки, заявки, фото, журнал).
- Збірка бере новини, події і схвалені фото з бази (`src/data/live.ts`), статичні дані в `src/data/content.ts` лише запасний варіант. GitHub Actions перезбирає сайт кожні 30 хвилин.
- Резервна копія: щомісяця `.github/workflows/backup.yml` + `scripts/backup.sh`, зашифрований артефакт 90 днів (docs/backup.md). Файли побажань потрапляють у копію лише з секретом `SUPABASE_SECRET_KEY`.
- Контакти членів: поля в `profiles`, показ через функцію `member_contacts(slug)` лише членам; привʼязка акаунта до профілю (`member_slug`) лише редакторами через `set_member_slug`.
- Побажання до сайту: форма `/feedback` → таблиця `site_feedback` (+ приватний бакет `feedback-files`, файли лише після входу, у папці `<uid>/`), вкладка адмінки «Побажання» (статуси new/in_progress/done/declined, «Скопіювати як завдання»). Міграція `20261128000000_site_feedback.sql`.
- Помічник сайту (чат на Claude API): віджет `src/components/ChatWidget.astro` + `src/scripts/chat.ts`, Edge Function `chat` з адресою `quick-api` (`chat.slug` у `site.ts`; код у `supabase/functions/chat`, логіка в `lib.ts`, тестується в Node), база знань `dist/chat-knowledge.json` з `scripts/chat-knowledge.mjs`, ліміти в міграції `20261130000000_chat_assistant.sql`. Вмикає `chat.enabled` у `site.ts`. Ключ лише в секретах Supabase. Функції розгортає `.github/workflows/functions.yml` після змін у `supabase/functions/`, якщо задано секрет GitHub `SUPABASE_ACCESS_TOKEN`; інакше вручну (`docs/chat-assistant.md`). GitHub Pages їх не деплоїть. Статистика тем (з 02.12.2026): модель додає службовий рядок `[[stats topic=... answered=...]]`, функція його вирізає (`splitStats`) і рахує в `chat_topics` через `chat_stat` (міграції `20261204000000_chat_topics.sql` і `20261223000000_chat_stat_danish.sql` для мови da), без текстів запитань; адмінка → «Помічник». Список тем `TOPICS` у `lib.ts` має збігатися з перевіркою в міграції і з `cs.topics` у `src/scripts/i18n.ts`.
- Заявка на вступ (`/join`) після запису в `contact_requests` іде листом: Database Webhook → Edge Function `supabase/functions/join-notify` → Resend; отримувач лише в секреті `JOIN_NOTIFY_TO` (не в репо). Денна межа листів `JOIN_NOTIFY_DAILY` (30). Та сама функція надсилає нові побажання (`site_feedback`) на `FEEDBACK_NOTIFY_TO`, якщо секрет і другий вебхук задано. Налаштування: `docs/join-notify.md`.
- Галерея: альбоми з коду (`albums` у `content.ts`) + таблиця `albums` (назва, дата, обкладинка, «приховано»; створюється автоматично з першим схваленим фото) + схвалені фото з підписами `caption_en/uk`, злиття в `buildAlbums()` (`src/lib/albums.ts`). Адмінка: вкладка «Альбоми», підписи в «Модерації», «Хто буде» у «Подіях». Міграція `20261203000000_albums_captions.sql`. Приховання альбому з коду збірка перевіряє через `album_visible(slug)` (`src/data/live.ts`).
- Залежності: `overrides` у `package.json` піднімає css-select і css-what для svgo (npm audit); прибрати, коли svgo оновить їх сам. Dependabot (`.github/dependabot.yml`) пропонує PR для GitHub Actions щомісяця і для npm щотижня (minor і patch одним PR, мажорні окремо); зливати після зеленого CI. `@types/node` тримаємо на мажорній версії Node з workflow (зараз 26 LTS, мажорні Dependabot не пропонує): оновлювати разом із `node-version`. TypeScript 7 не ставити, доки `@astrojs/check` не підтримує його в peerDependencies (0.9.12 приймає лише 5 і 6, `npm ci` падає).
- Ролі видаються через `role_invites` (адмінка → Учасники). Секретні ключі Supabase в репозиторій не додавати.
- Вхід: посилання на email або Google (провайдер у Supabase; кнопка на `/login` з'являється, лише якщо `/auth/v1/settings` каже, що Google увімкнено). Налаштування в `docs/google-login.md`.
- У `main` регулярно пушать інші: деплой за cron і нічне завдання Claude (01:35 Київ, виправляє очевидне і пише звіт у `docs/nightly-report.md`, `docs/site.md` розділ 10). Перед змінами роби `git pull`.

## Команди
- `npm run dev` (localhost:4321), `npm run build` (у `dist/`), `npm run preview`.
- `npm run check`: astro check (типи). CI (`ci.yml`) запускає check + build + `npm test` + `tests/smoke.py` на збірці з живими даними бази.
- `npm test`: `tests/rls-anon.test.mjs` (RLS для аноніма через живий REST Supabase, потрібен інтернет, у базі нічого не створює) + `tests/unit.test.mjs` (функції безпеки, без мережі; окремо `npm run test:unit`). Node 26 (типи TS знімаються вбудовано, прапорець `--experimental-strip-types` лишено для сумісності), тож тести імпортують `.ts` напряму. Один тест: `node --experimental-strip-types --test --test-name-pattern "<назва>" tests/unit.test.mjs`.
- `npm run test:ui`: `tests/smoke.py` (Python + Playwright) по зібраному `dist/`, тож спершу `npm run build`. Шлях до Chrome за замовчуванням `/usr/bin/google-chrome`; на Windows задати `PLAYWRIGHT_CHROME`. Перевіряє обидві мови, desktop/mobile, внутрішні посилання, відсутність довгих тире.
- `npm run links:internal`: усі внутрішні посилання `dist/` (сторінки, файли, якорі `#id`), без мережі; є в CI. `npm run links`: також зовнішні (потрібен інтернет); щопонеділка і вручну в `.github/workflows/links.yml`. Facebook і сайти із захистом від ботів (lionsclubs.org віддає GitHub 403) потрапляють у список «перевірити вручну», поламаними вважаються 404, 410, 5xx і помилки мережі (`scripts/check-links.mjs`).
- `npm run brand:import -- <папка>`: копіює офіційні файли бренду в `public/brand/` (розпізнає за назвою, див. `docs/brand/README.md`).
- `tests/rls_roles.sql`: RLS для всіх ролей, запускається вручну в Supabase SQL Editor (весь файл, очікується `passed = total`).
- Міграції з `supabase/migrations/` застосовуються вручну за датою в назві: Actions → Database migration (`check`, потім `apply`; `scripts/migrate.sh`) або SQL Editor; автодеплою бази немає. `apply` змінює живу базу: лише за прямою згодою Віктора на цю міграцію. Змінюючи RLS, додавай перевірки в `tests/rls_roles.sql` (і в `rls-anon.test.mjs`, якщо стосується аноніма).
- `sudo -u postgres bash tests/local-db/run.sh`: усі міграції і `tests/rls_roles.sql` на порожньому PostgreSQL 16 із заглушкою Supabase (той самий скрипт у CI, job `sql`). Нову міграцію спершу проганяй так: `run.sh <дата міграції>` пропускає її і показує, що нові тести без неї падають.
- Деплой (`deploy-pages.yml`) збирає з `REQUIRE_LIVE_DATA=1`: якщо Supabase недоступний, збірка падає і на сайті лишається попередня версія. Локально і в CI без цієї змінної беруться статичні дані.

## Архітектура (що не видно з одного файлу)
- Два шари даних: збірка рендерить статичний HTML з `src/data/live.ts` (top-level await до REST Supabase, злиття зі статичними даними за slug, база має пріоритет), а в браузері `src/scripts/api.ts` підтягує свіже і все, що потребує входу (коментарі, кабінет, адмінка, RSVP). Новина, створена після останньої збірки, відкривається через `/news/post/?slug=...` (`src/pages/[...lang]/news/post.astro`), а не через `[slug].astro`.
- Ролі `user < member < editor < admin`; у клієнті перевірки через `can.*` в `api.ts`, але справжній захист лише RLS, тригери (`protect_role`, `set_comment_author`, `set_audit_actor`) і `security definer` функції в міграціях. Клієнтські перевірки не замінюють правил у базі.
- Локальна збірка без доступу до Supabase бере статичні дані, а продакшн-збірка бере новини й події з бази: статичні події база замінює повністю, крім регулярних зустрічей (`regular: true`, `regularMeetings()` у `content.ts`). Зміни в подіях перевіряй на живому сайті або в CI, а не лише локально.
- Учасники (`members` у `src/data/content.ts`) поки редагуються в коді, а не в адмінці; дні народження (`MM-DD`, без року) з них публічно ідуть у розклад, календар і `/events.ics` (`src/lib/birthdays.ts`, `src/lib/ics.ts`), це єдине джерело днів народження (у базі їх немає, міграція `20261223100000`); телефони й email з анкет лише в базі (`member_directory`, тільки адмін), бачать їх лише члени клубу через `member_contacts(slug)`. Коротке біо публічне (`bio` у коді), детальне лише в базі (`member_bios`, читають тільки члени клубу), блок «Більше про ...» на профілі.
- `/admin`, `/account`, `/login` статичні оболонки, весь вміст рендерить клієнтський скрипт.
- `BASE_PATH` і `SITE_URL` задаються змінними середовища в `astro.config.mjs` (workflow деплою їх виставляє).

## Типові зміни, що зачіпають кілька файлів
- Нова сторінка: файл у `src/pages/[...lang]/`, ключ у `nav` (`src/data/site.ts`) і словнику `src/i18n/index.ts`, адреса в `src/pages/sitemap.xml.ts` і в `PAGES` у `tests/smoke.py`.
- Перейменування клубу: `name`, `shortName`, `heroWord` у `src/data/site.ts`; назва також є в текстах і описах сторінок (`grep -rn "Lviv International" src`). Суфікс UID у `src/lib/ics.ts` не міняти.
- Зміна бази: новий файл міграції з датою в назві + тести в `tests/rls_roles.sql` + за потреби функції в `api.ts`.
- Більше типових змін і обмежень: `docs/site.md` розділи 11-12.

## Жорсткі правила
- Емблему Lions не малювати і не генерувати. Лише офіційні файли в `public/brand/` (маніфест `src/data/brand-assets.ts`, вивід через `BrandAsset.astro`).
- Жодних довгих тире в текстах UI і контенті: тільки дефіс (-) або двокрапка.
- Граматична коректність обома мовами. Кожен новий чи змінений текст перевіряй на граматику, пунктуацію, узгодження і стиль:
  - EN: британський правопис (organisation, colour, programme), «Lions club» з малою c у загальному значенні, артиклі, однаковий час у переліках (історія в минулому часі), однина/множина (`photoCount`).
  - UA: звертання на «ви» в інтерфейсі, узгодження числівників (`ukPlural`: 1 член, 2-4 члени, 5+ членів), апостроф ’, лапки «», без русизмів і активних дієприкметників на -уч/-юч, без конструкції «X це Y» (замість тире пиши «X є Y» або перебудуй речення).
  - Без подвійних крапок після «р.», пробілів перед розділовими знаками і повторів на кшталт «з Lions International ... Lions International».
  - `npm run test:ui` перевіряє типові огріхи автоматично (тест «без типових граматичних огріхів»).
- Не вигадувати факти, імена, цифри, партнерів. Демо-режиму і тестового контенту на сайті немає (прибрано 19.12.2026), не додавати.
- Усі внутрішні посилання через `u()` з `src/lib/url.ts` (підтримка BASE_PATH для GitHub Pages).
- CSP: `scripts/csp.mjs` після збірки додає `<meta http-equiv="Content-Security-Policy">` у кожну сторінку (вбудовані скрипти за хешем, без `'unsafe-inline'`). Нові атрибути `on*=` у розмітці і `javascript:` посилання не працюватимуть; новий зовнішній скрипт чи API додавати в `policy()`. Smoke-тест ловить порушення CSP у консолі.
- Дату створення і автора записів задає база (тригери `stamp_created_at`, `set_comment_author`, `set_audit_actor`): ліміти рахуються за `created_at`, тож нова таблиця з лімітом теж має отримати тригер `a_stamp_created_at`. Значення з jsonb (наприклад, `site_feedback.files`) перед виводом приводити до типів (`feedbackFiles` у `src/lib/safe.ts`).
- Текст з бази в HTML лише через `esc()`/`textContent`; JSON у `<script>` через `jsonForScript`; адреси повернення через `safeNext` (усе в `src/lib/safe.ts`).
- Скрипти сторінок ініціалізувати в `astro:page-load` (ClientRouter).
- Жовтий (#EBB700) не використовувати як колір тексту на білому.
- Без cookies-аналітики, без секретів у репо (репо публічне).

## Дизайн
- Бренд: Lions International Brand Guidelines V4.0 (05/23), конспект у `docs/brand/README.md`, дані в `src/data/brand.ts`. Лише кольори палітри бренду.
- Roboto Flex, широкі заголовки (font-stretch 110-128%), токени в `src/styles/global.css`.
- Один «гучний» момент: слово club.heroWord у hero між шарами силуету Львова (scroll-driven).
- Без великих літер у мітках, без стрілок у кнопках, без однакових карток-шаблонів.

## Мови (EN, UA, DA)
- EN основна на `/`, UK на `/uk/`, данська на `/da/` (з 16.12.2026, для членів клубу з Данії). Перемикач у шапці: EN, UA, DA.
- Данська без окремих полів у даних і базі: словник `DA` у `src/i18n/da.ts` (файли `src/i18n/da/ui.ts`, `content.ts`, `live.ts`), ключ = точний англійський текст. `tr()`, `pick()`/`s()` і `trList()` для `lang === 'da'` беруть `v.da`, потім словник, інакше англійську. Новий англійський текст без перекладу показується англійською: після збірки `npm run da:check` покаже, що додати в словник. Рядки з `${...}` передавай третім аргументом `s(en, uk, da)`. Клієнтські скрипти: `cpick(en, uk, da)` і об'єкт `da` у `src/scripts/i18n.ts`.
- Адмінка лише EN і UK (`/da/admin` не генерується); помічник AI Leo відповідає англійською, українською або данською (з 23.12.2026, рішення Віктора), сторінки `/da/` є в його базі знань.
- Данські тексти: природна данська, а не калька. «Serve/service» передаємо як hjælpe, hjælp, gøre en forskel, frivilligt arbejde, а не tjene/tjeneste (tjene передусім «заробляти»; Lions Danmark пише «hjælper»); гасло We Serve не перекладаємо. Звертання du, час 18.30, число 50.000.
- Додаючи новину, подію чи профіль, додай данський переклад у `src/i18n/da/` (новини й події з бази: `live.ts`). Нова сторінка створюється в `src/pages/[...lang]/` з `export const getStaticPaths = langPaths` (для `[slug]` комбінуємо `[undefined, 'uk']` з переліком slug).
- Внутрішні посилання: `lp(lang, '/path')` (додає `/uk` і BASE_PATH). Мова в компоненті: `langFromUrl(Astro.url)`.
- Тексти даних: тип `L = { en, uk }`, виводимо через `tr(lang, value)`. Рядки інтерфейсу: `t(lang)` або локальна `s(en, uk)` на сторінці; у клієнтських скриптах `ct()` з `src/scripts/i18n.ts`.
- Будь-який новий текст додаємо обома мовами. Без довгих тире.
