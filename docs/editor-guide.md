# Editor guide / Інструкція для редакторів

Website: https://lions.lviv-international.com/ · Admin panel: https://lions.lviv-international.com/admin/

[English](#english) · [Українська](#українська)

---

## English

### Signing in

1. Open **/login**. Press **Sign in with Google**, or enter your email and get a sign-in link (no password).
2. Open the link on the same device. You land in **My account**.
3. Your role decides what you see. A new account is a plain user until an admin gives it a role (member, editor or admin).

Tip: sign-in emails are limited to a few per hour for now. If the email does not arrive, wait a few minutes and check spam before trying again.

### Admin panel (editors and admins)

Open **/admin**. Tabs:

| Tab | What you do there |
| --- | --- |
| Overview | Numbers, quick actions, latest changes, link to visitor statistics |
| News | Write, edit, publish or unpublish news |
| Events | See who is coming, add meetings and events, edit or delete them |
| Moderation | Approve or reject photos (and add captions), comments and reviews |
| Albums | Rename gallery albums, set the date and cover, hide an album, create an album for a project |
| Assistant | What visitors ask AI Leo: topics, questions per day, what the website could not answer |
| Requests | Read messages from the Join and Contact forms |
| Feedback | Ideas, errors and materials for the website from the /feedback form: take them on, add a note, mark as done |
| Members | Give access by email, change roles (admins), link accounts to website profiles |
| Log | Who changed what and when |

### Writing news

1. News → fill in **Title, Summary, Text** in English and in Ukrainian. If one language is empty, the other is shown.
2. Text format: an empty line starts a new paragraph, a line starting with `## ` becomes a heading, a line starting with `> ` becomes a quote.
3. Add a cover photo (it is resized automatically).
4. The web address (slug) is created from the title; change it only if needed.
5. **Publish** puts it on the site, **Save draft** keeps it hidden. News appears on the news page at once and on the home page within 30 minutes.

### Adding an event

1. Events → title, venue (Hotel Leopolis is pre-filled) and description in both languages.
2. Date is required. Leave **Time** empty if it is not confirmed yet: the site shows "Time to be confirmed". Times are Kyiv time.
3. **Visible to:** everyone, or club members only.
4. **Save and publish.** The event appears in the list, the calendar and the calendar subscription.

### Who is coming

- Events → **Who is coming** at the top: for upcoming events and those of the last 30 days you see how many members pressed "I'm going" and who they are.
- **Copy list** copies the names and emails, for example for the venue or the meeting agenda.

### Moderation

- **Photos** uploaded by members wait for approval. Approved photos appear in the album of their event within 30 minutes. The album is created automatically with the first approved photo.
- **Caption:** under each photo there are two fields, English and Ukrainian. Write who or what is in the photo and press **Save caption**. Captions are shown under the photo in the album and help to find photos. Members cannot add captions themselves.
- **Comments** from users who are not yet members wait for approval; members' comments are published straight away. Next to the author's name you see the email of their account: check it before you approve, because anyone can type any name in their profile.
- **Reviews** from guests are published only after approval. Critical reviews can stay unpublished and be discussed by the board.

### Albums

- Admin → **Albums**: all gallery albums with their cover, date and number of photos, including photos waiting for moderation.
- **Edit** an album to change its title (both languages), date or linked event, or to pick the **Cover** from its published photos ("First photo" if none is chosen).
- **Hide from the website** hides the album and all its photos, including albums built into the website. The news story about the event keeps its own photos. An album for an event visible to club members only is created hidden: publish it only if everyone in the photos agrees.
- **New album** without an event (for example, a service project): fill in the title and date and save. Members can then choose it in My account → Add photos after the next website update (up to 30 minutes).

### Assistant

- Admin → **Assistant** shows what visitors ask AI Leo over 7, 30 or 90 days: questions per day, topics, and how many questions in each topic the website could not answer.
- Only counts are stored: no question texts and nothing about visitors. The assistant itself picks the topic, so treat the figures as a guide.
- A topic with many unanswered questions is a hint to add that information to the website (for example, membership fees on the Join page).

### Website feedback

- Anyone can send an idea, report an error or offer photos via **/feedback** (the link “Suggest a website improvement” is in the footer of every page; the form opens empty). Files can be attached after signing in.
- Admin → **Feedback**. New messages are counted on the tab. Press **Take on**, then **Mark as done** once the website is updated, or **Decline**. Add a note on what was done. The line “Updated ... by” shows who changed the status last and when.
- Files open via temporary links. Publish photos only if the sender confirmed rights and consent (“rights and consent confirmed”).
- **Copy as task** copies the whole message with file links (valid for 7 days): paste it into a chat with Claude or a task list.

### Website assistant

- **AI Leo** (“Ask AI” button) answers visitors’ questions using only what is published on the website. Nothing to do for editors: new news and events reach the assistant automatically within about 40 minutes of publishing.
- If the assistant gives a wrong answer, the website text is usually unclear or missing: fix the news, event or page, not the assistant.

### Giving access (admins)

1. Members → **Give access by email**: email + role (club member, editor, admin).
2. If the person has already signed in, the role changes at once; otherwise on their first sign-in.
3. In **Registered people** an admin can change roles. An editor can link an account to its **Website profile**, so the member's contacts appear on that profile page.

### For every member: My account

- **My profile:** name, field, short bio, "Why I am a Lion", consent to show the profile.
- **My contacts:** phone, email, Telegram, LinkedIn and the switch "Show my contacts to club members". Only signed-in members see them; guests never do.
- **Add photos:** choose the album or event and upload. Photos are resized and location data is removed automatically.
- **Events:** press "I'm going" on an event page.

### If something goes wrong

- Typo in published news: open it in News, fix, publish again.
- Deleted something by mistake: write to the admin; there is a monthly backup.
- The site looks old: refresh the page; the site rebuilds every 30 minutes.
- A visitor says a form does not send: the forms accept up to 5 messages from one address in 10 minutes (spam protection). Ask them to try again a little later.

---

## Українська

### Вхід

1. Відкрий **/login**. Натисни **Увійти через Google** або введи email і отримай посилання для входу (без пароля).
2. Відкрий посилання на тому самому пристрої. Відкриється **Мій кабінет**.
3. Що ти бачиш, залежить від ролі. Новий акаунт має роль «користувач», доки адмін не надасть роль (член клубу, редактор чи адмін).

Порада: поки що листів для входу може бути лише кілька на годину. Якщо лист не прийшов, зачекай кілька хвилин і перевір спам.

### Адмінка (редактори і адміни)

Відкрий **/admin**. Вкладки:

| Вкладка | Що там робити |
| --- | --- |
| Огляд | Цифри, швидкі дії, останні зміни, посилання на статистику відвідувань |
| Новини | Писати, редагувати, публікувати або ховати новини |
| Події | Бачити, хто буде, додавати зустрічі й події, редагувати чи видаляти |
| Модерація | Схвалювати або відхиляти фото (і додавати підписи), коментарі й відгуки |
| Альбоми | Змінювати назву альбому галереї, дату й обкладинку, приховувати альбом, створювати альбом для проєкту |
| Помічник | Що питають AI Левеня: теми, запитань за день, на що сайт не мав відповіді |
| Заявки | Читати повідомлення з форм «Приєднатися» і «Контакти» |
| Побажання | Ідеї, помилки й матеріали для сайту з форми /feedback: взяти в роботу, додати нотатку, позначити виконаним |
| Учасники | Надавати доступ за email, змінювати ролі (адміни), привʼязувати акаунти до профілів на сайті |
| Журнал | Хто, що і коли змінив |

### Як написати новину

1. Новини → заповни **Заголовок, Короткий опис, Текст** англійською і українською. Якщо одна мова порожня, показується інша.
2. Формат тексту: порожній рядок починає новий абзац, рядок з `## ` стає заголовком, рядок з `> ` стає цитатою.
3. Додай обкладинку (зменшиться автоматично).
4. Адреса сторінки (slug) створюється із заголовка; змінюй лише за потреби.
5. **Опублікувати** показує новину на сайті, **Зберегти чернетку** лишає її прихованою. На сторінці новин вона зʼявляється одразу, на головній протягом 30 хвилин.

### Як додати подію

1. Події → назва, місце (готель Leopolis уже вписано) і опис обома мовами.
2. Дата обовʼязкова. Якщо час ще не відомий, залиш **Час** порожнім: сайт напише «Час уточнюється». Час київський.
3. **Хто бачить:** усі або лише члени клубу.
4. **Зберегти й опублікувати.** Подія зʼявиться у списку, календарі і календарній підписці.

### Хто буде

- Події → блок **Хто буде** вгорі: для майбутніх подій і тих, що відбулися за останні 30 днів, видно, скільки членів клубу натиснули «Я буду» і хто саме.
- **Скопіювати список** копіює імена й email, наприклад для готелю чи порядку денного зустрічі.

### Модерація

- **Фото**, які завантажили члени клубу, чекають схвалення. Схвалені зʼявляються в альбомі своєї події протягом 30 хвилин. Альбом створюється автоматично з першим схваленим фото.
- **Підпис:** під кожним фото два поля, англійською і українською. Напиши, хто чи що на фото, і натисни **Зберегти підпис**. Підпис видно під фото в альбомі, він допомагає шукати фото. Члени клубу самі підписів не додають.
- **Коментарі** від користувачів, які ще не члени клубу, чекають схвалення; коментарі членів публікуються одразу. Поруч з іменем автора видно email його акаунта: звір його перед схваленням, бо ім’я в профілі кожен задає собі сам.
- **Відгуки** гостей публікуються лише після схвалення. Критичні можна не публікувати і обговорити на правлінні.

### Альбоми

- Адмінка → **Альбоми**: усі альбоми галереї з обкладинкою, датою і кількістю фото, зокрема тих, що чекають модерації.
- **Редагувати** альбом: назва (обома мовами), дата, повʼязана подія і **Обкладинка** з опублікованих фото («Перше фото», якщо не обрано).
- **Приховати на сайті** ховає альбом і всі його фото, зокрема альбоми, вбудовані в код сайту. Новина про подію зберігає свої фото. Альбом події «лише для членів клубу» створюється прихованим: публікуй його, лише якщо всі люди на фото згодні.
- **Новий альбом** без події (наприклад, проєкт служіння): заповни назву й дату і збережи. Члени клубу зможуть обрати його в кабінеті → «Додати фото» після найближчого оновлення сайту (до 30 хвилин).

### Помічник

- Адмінка → **Помічник** показує, що питають AI Левеня за 7, 30 або 90 днів: запитань за день, теми і скільки запитань у кожній темі лишилися без відповіді на сайті.
- Зберігаються лише лічильники: без текстів запитань і без даних про відвідувачів. Тему визначає сам помічник, тому цифри є орієнтиром.
- Тема з великою кількістю запитань без відповіді підказує, що варто додати на сайт (наприклад, внески на сторінці «Приєднатися»).

### Побажання до сайту

- Будь-хто може надіслати ідею, повідомити про помилку чи запропонувати фото через **/feedback** (посилання «Запропонувати зміни до сайту» є у футері кожної сторінки; форма відкривається порожньою). Файли можна додати після входу.
- Адмінка → **Побажання**. Кількість нових видно на вкладці. Натисни **Взяти в роботу**, а коли сайт оновлено, **Позначити виконаним**, або **Відхилити**. У нотатці запиши, що зроблено. Рядок «Оновлено ... ким» показує, хто і коли останнім змінив статус.
- Файли відкриваються за тимчасовими посиланнями. Фото публікуй лише тоді, коли автор підтвердив права і згоду («права і згоду підтверджено»).
- **Скопіювати як завдання** копіює звернення з посиланнями на файли (діють 7 днів): встав у чат із Claude або в список завдань.

### Помічник сайту

- **AI Левеня** (кнопка «Запитати AI») відповідає відвідувачам лише за тим, що опубліковано на сайті. Редакторам нічого робити не треба: нові новини й події потрапляють до помічника автоматично, приблизно за 40 хвилин після публікації.
- Якщо помічник відповів неточно, зазвичай на сайті бракує інформації або вона сформульована нечітко: виправ новину, подію чи сторінку, а не помічника.

### Як надати доступ (адміни)

1. Учасники → **Надати доступ за email**: email + роль (член клубу, редактор, адмін).
2. Якщо людина вже входила, роль зміниться одразу; якщо ні, то під час першого входу.
3. У списку **Зареєстровані** адмін змінює ролі. Редактор привʼязує акаунт до **профілю на сайті**, щоб контакти члена зʼявилися на його сторінці.

### Для кожного члена клубу: Мій кабінет

- **Мій профіль:** імʼя, сфера, коротко про себе, «Чому я в Lions», згода показувати профіль.
- **Мої контакти:** телефон, email, Telegram, LinkedIn і перемикач «Показувати мої контакти членам клубу». Бачать лише члени клубу після входу, гості ніколи.
- **Додати фото:** обери альбом або подію і завантаж. Фото зменшуються, а дані про місце зйомки видаляються автоматично.
- **Події:** натисни «Я буду» на сторінці події.

### Якщо щось пішло не так

- Помилка в опублікованій новині: відкрий її в «Новинах», виправ і опублікуй знову.
- Щось видалено помилково: напиши адміну; є щомісячна резервна копія.
- Сайт показує старе: онови сторінку; сайт перезбирається кожні 30 хвилин.
- Відвідувач каже, що форма не надсилається: форми приймають до 5 повідомлень з однієї адреси за 10 хвилин (захист від спаму). Попроси спробувати трохи пізніше.
