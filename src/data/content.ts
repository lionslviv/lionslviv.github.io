// Контент сайту двома мовами (en основна, uk; данська через словник src/i18n/da/).
// Реальні дані позначені коментарями з джерелом.
import type { L } from '../i18n';

// src = справжнє фото з public/ (без EXIF), w/h = його розміри; без src показується плейсхолдер
// caption: підпис до фото (задає редактор у модерації), показується під фото і в перегляді
export type Art = { seed: string; motif?: 'city' | 'people' | 'event' | 'nature' | 'care'; src?: string; w?: number; h?: number; caption?: L };
export type LList = { en: string[]; uk: string[]; da?: string[] };

export type Post = {
  slug: string;
  type: 'news' | 'project';
  title: L;
  excerpt: L;
  date: string;
  cover: Art;
  // Додаткові фото під текстом новини (наприклад, решта фото з допису клубу в LinkedIn)
  photos?: Art[];
  tags: string[];
  body: LList; // абзаци; "## " = підзаголовок, "> " = цитата
  stats?: { value: string; label: L }[];
  status?: 'active' | 'done';
  need?: L; // поточна потреба одним реченням, показується на картці проєкту
  source?: string;
  updated?: string; // коли запис востаннє змінено в базі (lastmod у sitemap)
};

// Проєкти клубу: за презентацією «Lions Club Lviv International: Humanitarian Projects, Ukraine 2026» (передав Віктор 05.12.2026, оновлену 31.12.2026).
// Факти лише з презентації, фото з неї ж (без EXIF). Назви і номери військових частин на сайті не вказуємо.
export const projects: Post[] = [
  {
    slug: 'mobile-clinic',
    type: 'project',
    title: { en: 'Mobile emergency clinic: care where it’s needed', uk: 'Мобільна клініка: допомога там, де вона потрібна' },
    excerpt: { en: 'A fully equipped mobile medical facility that brings essential healthcare closer to people when distance, damaged infrastructure or displacement makes access difficult.', uk: 'Повністю обладнаний мобільний медичний пункт, який наближає базову медичну допомогу до людей, коли до неї важко дістатися через відстань, зруйновану інфраструктуру чи переміщення.' },
    date: '2026-12-05',
    cover: { seed: 'mobile-clinic', motif: 'care', src: '/projects/mobile-clinic/01.jpg', w: 1394, h: 929 },
    tags: ['humanitarian'],
    status: 'active',
    need: { en: 'A Ukrainian military medical team urgently needs a dedicated mobile clinic.', uk: 'Українській військовій медичній команді терміново потрібна власна мобільна клініка.' },
    stats: [{ value: '251,000+', label: { en: 'patients treated across the MEC programme since 2023', uk: 'пацієнтів отримали допомогу в програмі MEC з 2023 року' } }],
    body: {
      en: [
        'A Lions-donated mobile emergency clinic (MEC) is a fully equipped medical facility on wheels. It brings essential healthcare closer to people when distance, damaged infrastructure or displacement makes access difficult.',
        '## The current need',
        'Lions Club Denmark is considering donating this MEC. A Ukrainian military unit at the front urgently needs a dedicated mobile clinic to support its medical team and provide care closer to the front line.',
      ],
      uk: [
        'Мобільна клініка (MEC, mobile emergency clinic), яку передають Lions, є повністю обладнаним медичним пунктом на колесах. Вона наближає базову медичну допомогу до людей, коли до неї важко дістатися через відстань, зруйновану інфраструктуру чи переміщення.',
        '## Поточна потреба',
        'Lions Club Denmark розглядає можливість передати цю клініку. Українському військовому підрозділу на фронті терміново потрібна власна мобільна клініка, щоб підтримати медичну команду і надавати допомогу ближче до лінії фронту.',
      ],
    },
  },
  {
    slug: 'winter-stoves',
    type: 'project',
    title: { en: 'Stoves for winter: warmth, hot food, dignity', uk: 'Печі на зиму: тепло, гаряча їжа, гідність' },
    excerpt: { en: 'Practical heating and cooking stoves for soldiers and families in need during the cold winter months.', uk: 'Практичні печі для обігріву і приготування їжі для військових і родин, які потребують допомоги в холодні зимові місяці.' },
    date: '2026-12-05',
    cover: { seed: 'winter-stoves', motif: 'care', src: '/projects/winter-stoves/cover.jpg', w: 1200, h: 800 },
    photos: [{ seed: 'winter-stoves-2', motif: 'care', src: '/projects/winter-stoves/02.jpg', w: 1200, h: 1602 }, { seed: 'winter-stoves-3', motif: 'care', src: '/projects/winter-stoves/03.jpg', w: 1200, h: 1600 }],
    tags: ['humanitarian'],
    status: 'done',
    body: {
      en: [
        'Built for heat and hot meals: a practical response to a cold winter.',
        '## Why it mattered',
        'A stove means more than warmth. It gives people a way to heat their space and prepare a hot meal when electricity or central heating is unavailable. The aim of the project was to help soldiers and vulnerable households get through the cold winter months.',
        'The project was completed in 2026.',
      ],
      uk: [
        'Печі для обігріву й гарячої їжі: практична відповідь на холодну зиму.',
        '## Чому це було важливо',
        'Піч дає більше, ніж тепло. З нею люди можуть обігріти приміщення і приготувати гарячу їжу, коли немає електрики чи центрального опалення. Метою проєкту було допомогти військовим і вразливим родинам пережити холодні зимові місяці.',
        'Проєкт завершено у 2026 році.',
      ],
    },
  },
];

// Ідеї майбутніх проєктів від членів клубу (той самий слайд «Members’ ideas / future projects»)
export const projectIdeas: { title: L; text: L }[] = [
  { title: { en: 'Medical care in war-affected areas', uk: 'Медична допомога в районах, що постраждали від війни' }, text: { en: 'Bring essential medical services closer to communities affected by the war.', uk: 'Наблизити базові медичні послуги до громад, які постраждали від війни.' } },
  { title: { en: 'Lions Help Centre in Lviv', uk: 'Центр допомоги Lions у Львові' }, text: { en: 'Create a support centre for refugees in Lviv.', uk: 'Створити центр підтримки для біженців у Львові.' } },
  { title: { en: 'Humanitarian logistics warehouses', uk: 'Склади гуманітарної логістики' }, text: { en: 'Establish warehouses to receive, store and distribute humanitarian aid.', uk: 'Облаштувати склади для приймання, зберігання і розподілу гуманітарної допомоги.' } },
  { title: { en: 'AI for future careers', uk: 'ШІ для професій майбутнього' }, text: { en: 'An educational project for children affected by the war, introducing AI and future career opportunities.', uk: 'Освітній проєкт для дітей, які постраждали від війни: знайомство зі штучним інтелектом і професіями майбутнього.' } },
  { title: { en: 'Veteran reintegration', uk: 'Реінтеграція ветеранів' }, text: { en: 'IT and business studies, internships and support with employment in Ukraine’s domestic labour market.', uk: 'Навчання ІТ і бізнесу, стажування і допомога з працевлаштуванням на українському ринку праці.' } },
  { title: { en: 'Gaming laptops for military drone operations', uk: 'Ігрові ноутбуки для операторів дронів' }, text: { en: 'Four laptops requested for drone operators in two military units at the front.', uk: 'Запит на чотири ноутбуки для операторів дронів у двох військових підрозділах на фронті.' } },
  { title: { en: 'Accessible transport', uk: 'Доступний транспорт' }, text: { en: 'Provide a bus adapted for people with disabilities.', uk: 'Придбати автобус, пристосований для людей з інвалідністю.' } },
];

export const news: Post[] = [
  {
    // Новина з допису клубу в LinkedIn (ID 7540710764215566337) про зустріч 17.12.2026 у Львівській політехніці; 9 фото з допису завантажено через адмінку 21.12.2026
    slug: 'zustrich-u-politekhnitsi',
    type: 'news',
    title: { en: 'Leadership, education and service: our club meeting at Lviv Polytechnic', uk: 'Лідерство, освіта і служіння: зустріч клубу у Львівській політехніці' },
    excerpt: { en: 'On 17 December we held our regular club meeting at Lviv Polytechnic National University, hosted by our fellow Lion, Rector Nataliya Shakhovska.', uk: '17 грудня ми провели регулярну зустріч клубу в Національному університеті «Львівська політехніка», де нас приймала членкиня нашого клубу, ректорка Наталія Шаховська.' },
    date: '2026-12-17',
    cover: { seed: 'politekhnika', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/fe1eb0c1-61eb-48f4-851e-3dbdb34ebedd.jpg', w: 1280, h: 960 },
    photos: [
      { seed: 'politekhnika-2', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/9434be1f-bf81-429a-b656-dd46989aef64.jpg', w: 1280, h: 960 },
      { seed: 'politekhnika-3', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/37667228-cda8-46a0-8cc4-5038bb9dda23.jpg', w: 800, h: 1067 },
      { seed: 'politekhnika-4', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/babe5998-83b2-4b6a-8448-b699f60e6ea6.jpg', w: 480, h: 853 },
      { seed: 'politekhnika-5', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/c443f565-8e02-4b21-aeb8-f589da46ae18.jpg', w: 480, h: 853 },
      { seed: 'politekhnika-6', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/f9b4266b-a662-4c68-bf7a-523d1a801826.jpg', w: 480, h: 853 },
      { seed: 'politekhnika-7', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/c1edd4ce-0c0c-4817-a7c9-00bd845f8936.jpg', w: 480, h: 853 },
      { seed: 'politekhnika-8', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/32a2cc8c-c48e-4fb9-9050-d7cb0041a629.jpg', w: 800, h: 1066 },
      { seed: 'politekhnika-9', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/834fb97b-b7e2-4348-aea8-c009bca1e87d.jpg', w: 480, h: 853 },
    ],
    tags: ['club'],
    source: 'https://www.linkedin.com/company/lviv-international-lions-club/',
    body: {
      en: [
        'Leadership, education and service came together at our latest gathering. On Thursday, 17 December, Lviv International Lions Club held its regular meeting at Lviv Polytechnic National University, hosted by our fellow Lion, Rector Nataliya Shakhovska.',
        'Nataliya told us about the university’s work and development. We also talked about how to strengthen our club, develop new initiatives and do more for Ukraine and its people.',
        'The evening ended with a small birthday celebration for Nataliya.',
        'We are proud to be part of a community that brings people together around a shared commitment to service and positive change.',
      ],
      uk: [
        'Лідерство, освіта і служіння поєдналися на нашій останній зустрічі. У четвер, 17 грудня, Lviv International Lions Club провів регулярну зустріч у Національному університеті «Львівська політехніка». Приймала нас членкиня нашого клубу, ректорка Наталія Шаховська.',
        'Наталія розповіла про роботу і розвиток університету. Ми також обговорили, як зміцнити клуб, розвивати нові ініціативи і робити більше для України та її людей.',
        'Вечір завершився невеликим святкуванням дня народження Наталії.',
        'Ми пишаємося тим, що належимо до спільноти, яка об’єднує людей навколо спільного прагнення служити і змінювати життя на краще.',
      ],
    },
  },
  {
    slug: 'rizdviana-vechirka-klubu',
    type: 'news',
    title: { en: 'Our Lions Christmas party: friendship and festive cheer', uk: 'Різдвяна вечірка клубу: дружба і святковий настрій' },
    excerpt: { en: 'We came together for our Lions Christmas party: an evening of gifts, games, good food and conversation, celebrating the friendships at the heart of our club.', uk: 'Ми зібралися на різдвяну вечірку Lions: обмінялися подарунками, грали в ігри, смакували святкові страви і раділи дружбі, яка об’єднує наш клуб.' },
    date: '2026-12-16',
    cover: { seed: 'christmas-party', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/5c28367d-a03a-4b51-9fc4-9f476e98a333.jpg', w: 1600, h: 1200 },
    photos: [
      { seed: 'christmas-party-2', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/4b59e48c-1ee4-4ecd-bf2c-1c239bde46b2.jpg', w: 1600, h: 1200 },
      { seed: 'christmas-party-3', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/87f0c16f-b545-480b-933e-bfbcf574a4d0.jpg', w: 1600, h: 1200 },
      { seed: 'christmas-party-4', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/41e248f1-0a4d-4a2d-b30b-3e4ef906a0df.jpg', w: 1200, h: 1600 },
      { seed: 'christmas-party-5', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/8b496b91-472e-43a5-85ae-c4d4c9d81d27.jpg', w: 1200, h: 1600 },
      { seed: 'christmas-party-6', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/33e8b783-fd41-4f84-a164-067c25800b7e.jpg', w: 1200, h: 1600 },
      { seed: 'christmas-party-7', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/34c5088d-93ff-4160-abc2-1ec1cadfd319.jpg', w: 1200, h: 1600 },
      { seed: 'christmas-party-8', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/6acabf58-c099-4165-aa0b-db16283f3cb4.jpg', w: 1200, h: 1600 },
    ],
    tags: ['club'],
    source: 'https://www.linkedin.com/company/lviv-international-lions-club/',
    body: {
      en: [
        'We are happy to share a few moments from our Lions Christmas party, a lovely evening full of laughter, festive cheer and good company.',
        'We exchanged gifts, played games, enjoyed delicious food and had meaningful conversations. It was a wonderful chance to come together and celebrate our friendships and the community we are building.',
        'Beyond our projects and service, evenings like this remind us that strong communities grow from genuine connections, friendship and a shared wish to make a difference.',
        'We are grateful to everyone who makes our Lions community so special, and we wish you all a joyful Christmas season full of kindness, warmth and togetherness.',
        '> We serve. We connect. We grow together.',
      ],
      uk: [
        'Ділимося кількома моментами з нашої різдвяної вечірки Lions: теплого вечора, сповненого сміху, святкового настрою і приємного товариства.',
        'Ми обмінювалися подарунками, грали в ігри, смакували святкові страви і вели щирі розмови. Це була чудова нагода зібратися разом і відсвяткувати дружбу та спільноту, яку ми будуємо.',
        'Окрім проєктів і служіння, такі вечори нагадують нам: сильні спільноти тримаються на справжніх зв’язках, дружбі і спільному бажанні змінювати світ на краще.',
        'Дякуємо всім, хто робить нашу спільноту Lions особливою, і бажаємо радісних різдвяних свят, сповнених доброти, тепла і єдності.',
        '> Служимо. Єднаємося. Зростаємо разом.',
      ],
    },
  },
  {
    // Новина з допису клубу в LinkedIn (ID 7534590609895006209) про третю зустріч 03.12.2026; 13 фото з допису завантажено через адмінку 16.12.2026
    slug: 'tretia-zustrich-klubu',
    type: 'news',
    title: { en: 'Our third club meeting: new members and a new website', uk: 'Третя зустріч клубу: нові члени і новий сайт' },
    excerpt: { en: 'On 3 December we welcomed new members, presented the club’s new website and discussed our humanitarian projects, including 250 stoves for the military and civilians.', uk: '3 грудня ми привітали нових членів, презентували новий сайт клубу й обговорили гуманітарні проєкти, зокрема 250 печей для військових і цивільних.' },
    date: '2026-12-03',
    cover: { seed: 'third-meeting', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/2fd0309d-33ad-440a-8994-ca9e2a66d73c.jpg', w: 900, h: 1600 },
    photos: [
      { seed: 'third-meeting-2', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/12c40171-1b3f-46de-94ab-423c9ee305ee.jpg', w: 1280, h: 960 },
      { seed: 'third-meeting-3', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/24f09251-36cf-4846-8634-d3edd48347ec.jpg', w: 1280, h: 960 },
      { seed: 'third-meeting-4', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/4ddd06b1-bdf4-4c24-b4e4-e8653c3b10b7.jpg', w: 480, h: 853 },
      { seed: 'third-meeting-5', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/766f0134-1e3f-46ed-ab85-5ebcdc76af77.jpg', w: 480, h: 853 },
      { seed: 'third-meeting-6', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/e25ddb82-327c-4e74-8d7c-e1052afe3d53.jpg', w: 480, h: 853 },
      { seed: 'third-meeting-7', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/e4511ba9-797c-4eb9-96e5-a9ce040465ea.jpg', w: 480, h: 853 },
      { seed: 'third-meeting-8', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/645ecae7-7457-426b-b6d8-8fc68ce13ff0.jpg', w: 480, h: 853 },
      { seed: 'third-meeting-9', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/c89660b3-12a4-4313-9af3-ab7680ed8c85.jpg', w: 480, h: 853 },
      { seed: 'third-meeting-10', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/5b015bc7-e3c6-46fa-8d57-75be6e8c4bba.jpg', w: 480, h: 853 },
      { seed: 'third-meeting-11', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/11155407-6580-405a-85ae-051f6f539415.jpg', w: 800, h: 1066 },
      { seed: 'third-meeting-12', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/70416759-ebf8-4587-bb7d-e8e619d7694f.jpg', w: 1280, h: 960 },
      { seed: 'third-meeting-13', motif: 'event', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/b055c8f6-b0c0-48aa-86f5-6379b70eae45.jpg', w: 480, h: 853 },
    ],
    tags: ['club'],
    source: 'https://www.linkedin.com/company/lviv-international-lions-club/',
    body: {
      en: [
        'On 3 December, Lviv International Lions Club held its third meeting. We welcomed new members into our Lions family and presented their membership certificates, strengthening our commitment to serving those in need.',
        '## Our new website',
        'Viktor Kloba presented the club’s newly designed website, and members shared their ideas on how to improve it.',
        '## Serving Ukraine',
        'We discussed our ongoing humanitarian projects and ways to provide further support. Members also helped prepare St Nicholas Day parcels for Ukrainian children.',
        'Following our visit to a stove production facility, the club is arranging 250 stoves for distribution to military personnel and civilians.',
        'And, of course, we made time to celebrate Olena Makarenko’s birthday over a delicious cake.',
        '> We meet, we plan and, most importantly, we serve.',
      ],
      uk: [
        '3 грудня Lviv International Lions Club провів третю зустріч. Ми привітали нових членів у нашій родині Lions і вручили їм сертифікати членства: так ми разом зміцнюємо служіння тим, хто потребує допомоги.',
        '## Новий сайт клубу',
        'Віктор Кльоба презентував новий сайт клубу, а члени клубу поділилися ідеями, як його покращити.',
        '## Служіння Україні',
        'Ми обговорили поточні гуманітарні проєкти і те, як можемо допомогти ще. Члени клубу також долучилися до підготовки подарунків до Дня святого Миколая для українських дітей.',
        'Після відвідин виробництва печей клуб організовує 250 печей, які отримають військові та цивільні.',
        'І, звісно, ми знайшли час, щоб привітати з днем народження Олену Макаренко і скуштувати смачний торт.',
        '> Ми зустрічаємося, плануємо і, найголовніше, служимо.',
      ],
    },
  },
  {
    // Реальна новина: за дописом клубу в LinkedIn від 02.12.2026 (факти з допису, текст адаптовано для сайту)
    slug: 'podarunky-sviatoho-mykolaia',
    type: 'news',
    title: { en: 'St Nicholas gifts from children in Germany for children in Ukraine', uk: 'Подарунки до Дня святого Миколая від дітей з Німеччини для дітей в Україні' },
    excerpt: { en: 'Together with Rotary Club Lviv International, we sorted and prepared a truckload of St Nicholas Day gifts from children in Germany for children across Ukraine.', uk: 'Разом із Rotary Club Lviv International ми розсортували і підготували цілу вантажівку подарунків до Дня святого Миколая від дітей з Німеччини для дітей по всій Україні.' },
    date: '2026-12-02',
    // Обкладинка: перше фото допису, завантажене через адмінку у сховище Supabase (public-media)
    cover: { seed: 'st-nicholas-gifts', motif: 'care', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/4defa835-f920-447e-b52c-f7f79a55a04a.jpg', w: 1600, h: 1200 },
    // Решта фото допису (2-4), завантажені через адмінку у сховище Supabase (public-media)
    photos: [
      { seed: 'st-nicholas-gifts-2', motif: 'care', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/be18cd20-0914-4518-8d85-168398b19955.jpg', w: 1600, h: 1200 },
      { seed: 'st-nicholas-gifts-3', motif: 'care', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/10f74aa4-6705-4ec8-9d1a-5b036c9852b6.jpg', w: 1200, h: 1600 },
      { seed: 'st-nicholas-gifts-4', motif: 'care', src: 'https://lyoicjdpqzvsfluromvo.supabase.co/storage/v1/object/public/public-media/posts/c2535c18-ca69-432e-bc10-158eb2df263d.jpg', w: 901, h: 1600 },
    ],
    tags: ['club'],
    source: 'https://www.linkedin.com/company/lviv-international-lions-club/',
    body: {
      en: [
        'This St Nicholas Day, gifts from children in Germany are on their way to children in Ukraine.',
        'Lviv International Lions Club and Rotary Club Lviv International worked side by side to sort a whole truckload of presents and prepare them for delivery to children across Ukraine.',
        'Every present carries the kindness of the child who gave it. It reminds us that hope, warmth and happiness do not stop at borders.',
        'Our heartfelt thanks go to all the children, families and volunteers in Germany who made this possible.',
        '> The greatest miracles happen when people come together.',
      ],
      uk: [
        'Цього року до Дня святого Миколая діти в Україні отримають подарунки від дітей з Німеччини.',
        'Lviv International Lions Club і Rotary Club Lviv International разом розсортували цілу вантажівку подарунків і підготували їх до відправлення дітям по всій Україні.',
        'За кожним подарунком стоїть доброта дитини, яка його передала. Він нагадує, що надія, тепло і радість не знають кордонів.',
        'Щиро дякуємо всім дітям, родинам і волонтерам з Німеччини, завдяки яким це стало можливим.',
        '> Найбільші дива стаються тоді, коли люди об’єднуються.',
      ],
    },
  },
  {
    // Реальний анонс від клубу (26.11.2026)
    slug: 'zustrichi-hrudnia',
    type: 'news',
    title: { en: 'Coming up in December: club meeting on 3 December and New Year gathering on 12 December', uk: 'Грудень у клубі: засідання 3 грудня і новорічний вечір 12 грудня' },
    excerpt: { en: 'Our next meeting is on 3 December with talks by Lars Vestbjerg and Oleksiy Druhov. On 12 December we celebrate the New Year together. Both at Hotel Leopolis.', uk: '3 грудня на засіданні клубу виступлять Lars Vestbjerg і Олексій Другов, а 12 грудня разом святкуємо Новий рік. Обидві події в готелі Leopolis.' },
    date: '2026-11-26',
    cover: { seed: 'december-meetings', motif: 'event', src: '/gallery/persha-zustrich/02.jpg', w: 1600, h: 1200 },
    tags: ['club'],
    body: {
      en: [
        '## 3 December: third club meeting',
        'Our next meeting will feature talks by our Club President Lars Vestbjerg and Vice President Oleksiy Druhov.',
        '## 12 December: New Year gathering',
        'We will end the year together with a festive New Year gathering of club members.',
        'Both meetings take place at Hotel Leopolis, 16 Teatralna Street, Lviv. If you would like to join us as a guest, get in touch via the Contact page.',
      ],
      uk: [
        '## 3 грудня: третє засідання клубу',
        'На засіданні виступлять президент клубу Lars Vestbjerg і віцепрезидент Олексій Другов.',
        '## 12 грудня: новорічний вечір',
        'Завершимо рік разом у святковому колі членів клубу.',
        'Обидві події відбудуться в готелі Leopolis, вул. Театральна, 16, Львів. Якщо хочете долучитися як гість, напишіть нам через сторінку «Контакти».',
      ],
    },
  },
  {
    // Реальна новина: текст клубу (допис про першу зустріч), фото надав клуб
    slug: 'persha-zustrich-klubu',
    type: 'news',
    title: { en: 'A new beginning: our first club meeting', uk: 'Новий початок: перша зустріч клубу' },
    excerpt: { en: 'On 5 November, Lviv International Lions Club held its very first meeting at Hotel Leopolis.', uk: '5 листопада Lviv International Lions Club провів свою першу зустріч у готелі Leopolis.' },
    date: '2026-11-05',
    cover: { seed: 'first-meeting', motif: 'event', src: '/gallery/persha-zustrich/01.jpg', w: 1600, h: 1200 },
    tags: ['club'],
    body: {
      en: [
        'A new beginning. A shared purpose. A new Lions family in Lviv!',
        'On 5 November, Lviv International Lions Club held its very first meeting at the beautiful Hotel Leopolis, marking the beginning of an exciting journey of friendship, humanitarian service and positive change.',
        'We started with a lovely dinner, getting to know each other and building new connections. During the meeting, we introduced our members, discussed the club’s structure and future development, and presented our active humanitarian project.',
        'We were also delighted to welcome Roman Monastyrskyy from Lions Club Lviv as our special guest.',
        'Looking ahead, members shared their ideas for future humanitarian projects, giving us inspiration and direction for the work we will develop together.',
        'A special moment was presenting each member with a commemorative diploma, celebrating the beginning of our journey as a new Lions club.',
        'What made this evening truly special was the warm and friendly atmosphere, the enthusiasm and the shared desire to make a difference.',
        '> This is just the beginning. Together, we are ready to turn ideas into action and make a meaningful impact in our community. We Serve!',
      ],
      uk: [
        'Новий початок. Спільна мета. Нова родина Lions у Львові!',
        '5 листопада Lviv International Lions Club провів свою першу зустріч у чудовому готелі Leopolis. Так почалася наша подорож дружби, гуманітарного служіння і позитивних змін.',
        'Ми почали з теплої вечері: знайомилися і налагоджували нові зв’язки. На зустрічі представили членів клубу, обговорили його структуру і подальший розвиток, а також презентували наш поточний гуманітарний проєкт.',
        'Особливим гостем вечора був Роман Монастирський з Lions Club Lviv.',
        'Члени клубу поділилися ідеями майбутніх гуманітарних проєктів, і це дало нам натхнення та напрям для спільної роботи.',
        'Особливим моментом стало вручення кожному члену клубу пам’ятного диплома на честь початку нашого шляху як нового Lions клубу.',
        'Вечір був по-справжньому особливим завдяки теплій і дружній атмосфері, ентузіазму та спільному бажанню змінювати життя на краще.',
        '> Це лише початок. Разом ми готові перетворювати ідеї на дії і робити вагомий внесок у життя нашої громади. We Serve!',
      ],
    },
  },
  {
    // Реальна новина: текст клубу про другу зустріч (19.11.2026), фото надав клуб
    slug: 'druha-zustrich-klubu',
    type: 'news',
    title: { en: 'Our second club meeting: our community is growing', uk: 'Друга зустріч клубу: наша спільнота зростає' },
    excerpt: { en: 'New faces, fresh ideas and a special guest from Lions Club Kyiv Ecology.', uk: 'Нові обличчя, свіжі ідеї та особливий гість з Lions Club Kyiv Ecology.' },
    date: '2026-11-19',
    cover: { seed: 'second-meeting', motif: 'event', src: '/gallery/druha-zustrich/01.jpg', w: 1600, h: 900 },
    tags: ['club'],
    source: 'https://www.facebook.com/people/Lviv-International-Lions-Club/61595416070045/',
    body: {
      en: [
        'Our second meeting on 19 November brought new faces, fresh ideas and inspiring conversations. We were pleased to welcome Lion Serhii Denisenko, our special guest from Lions Club Kyiv Ecology, and to welcome new members to our growing community.',
        'Serhii gave us an insightful introduction to the structure, history and projects of Lions Clubs International, making the meeting both inspiring and engaging.',
        'We also had a productive discussion about new opportunities for collaboration between Lions clubs in Lviv, Kyiv and beyond.',
        '> Great conversations, new connections and shared ideas, all driven by one common purpose: We Serve.',
      ],
      uk: [
        'Наша друга зустріч 19 листопада принесла нові обличчя, свіжі ідеї та натхненні розмови. Ми раді були вітати особливого гостя, Lion Сергія Денисенка з Lions Club Kyiv Ecology, а також нових членів нашої спільноти, що зростає.',
        'Сергій змістовно розповів про структуру Lions Clubs International, її історію та проєкти, і зустріч вийшла водночас надихальною і захопливою.',
        'Ми також продуктивно обговорили нові можливості для співпраці між Lions клубами Львова, Києва та інших міст.',
        '> Чудові розмови, нові знайомства і спільні ідеї, які об’єднує одна мета: We Serve.',
      ],
    },
  },

];

export type Event = {
  slug: string;
  title: L;
  start: string;
  end: string;
  location: L;
  visibility: 'public' | 'members';
  kind: 'meeting' | 'service' | 'gala';
  description: L;
  timeUnknown?: boolean;
  // Регулярна зустріч із розкладу в коді: показується завжди, навіть коли події беруться з бази
  regular?: boolean;
  // Шаблонний опис без власного змісту: сторінка не для Google (noindex, немає в sitemap), щоб не було десятків однакових
  generic?: boolean;
};

// Усі зустрічі клубу відбуваються в готелі Leopolis
export const leopolis: L = { en: 'Hotel Leopolis, 16 Teatralna St, Lviv', uk: 'Готель Leopolis, вул. Театральна, 16, Львів' };

// Регулярні зустрічі: перший і третій четвер кожного місяця о 18:30 (час підтвердив Віктор 19.12.2026) до кінця червня 2027
// (17.12.2026, 7.01, 21.01, 4.02, 18.02, 4.03, 18.03.2027, ...; повідомив Віктор 16.12.2026).
// Перші три зустрічі описані нижче окремо, тут наступні.
const kyivOffset = (d: Date) => {
  const n = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', timeZoneName: 'longOffset' }).formatToParts(d).find((x) => x.type === 'timeZoneName')?.value ?? 'GMT+02:00';
  return n.replace('GMT', '') || '+00:00';
};
function regularMeetings(from: string, until: string): Event[] {
  const out: Event[] = [];
  const first = new Date(`${from}T12:00:00Z`);
  const last = new Date(`${until}T12:00:00Z`);
  const days: Date[] = [];
  for (let m = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1, 12)); m <= last; m = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1, 12))) {
    // перший четвер місяця (getUTCDay: 4 = четвер), потім третій через 14 днів
    const thu1 = new Date(m.getTime() + ((4 - m.getUTCDay() + 7) % 7) * 864e5);
    for (const d of [thu1, new Date(thu1.getTime() + 14 * 864e5)]) if (d >= first && d <= last) days.push(d);
  }
  for (const d of days) {
    const day = d.toISOString().slice(0, 10);
    const off = kyivOffset(d);
    out.push({
      slug: `zustrich-${day}`,
      title: { en: 'Club meeting', uk: 'Зустріч клубу' },
      start: `${day}T18:30:00${off}`,
      end: `${day}T21:30:00${off}`,
      location: leopolis,
      visibility: 'public',
      kind: 'meeting',
      description: { en: 'Regular club meeting at 18:30, held on the first and third Thursday of each month. Guests interested in joining are welcome: write to us for the details.', uk: 'Регулярна зустріч клубу о 18:30, яка відбувається в перший і третій четвер кожного місяця. Запрошуємо гостей, які думають долучитися: напишіть нам, щоб дізнатися деталі.' },
      regular: true,
      generic: true,
    });
  }
  return out;
}

// Зустріч 17.12.2026 перенесено з готелю Leopolis до Львівської політехніки (повідомив Віктор 16.12.2026)
const meeting20261217: Partial<Event> = {
  generic: false,
  location: { en: 'Lviv Polytechnic National University, Zachariewicz Hall, main building, 12 Stepana Bandery St, Lviv', uk: 'Національний університет «Львівська політехніка», зала Захарієвича, головний корпус, вул. Степана Бандери, 12, Львів' },
  // 21.12.2026: зустріч відбулась, короткий підсумок з допису клубу в LinkedIn (новина zustrich-u-politekhnitsi)
  title: { en: 'Club meeting at Lviv Polytechnic', uk: 'Зустріч клубу у Львівській політехніці' },
  description: {
    en: 'We met at Lviv Polytechnic National University, hosted by Rector Nataliya Shakhovska: we heard about the university’s work, discussed new initiatives for the club and celebrated Nataliya’s birthday. More in our news.',
    uk: 'Ми зустрілися у Львівській політехніці, де нас приймала ректорка Наталія Шаховська: послухали про роботу університету, обговорили нові ініціативи клубу і відсвяткували день народження Наталії. Докладніше в новинах.',
  },
};

export const events: Event[] = [
  // Реальний розклад клубу (підтвердив клуб 26.11.2026). Час і місце, де невідомі, уточнюються.
  { slug: 'druha-zustrich', title: { en: 'Second club meeting', uk: 'Друга зустріч клубу' }, start: '2026-11-19T18:00:00+02:00', end: '2026-11-19T21:00:00+02:00', location: leopolis, visibility: 'public', kind: 'meeting', description: { en: 'Our second meeting, with special guest Lion Serhii Denisenko from Lions Club Kyiv Ecology: the structure, history and projects of Lions Clubs International, new members and collaboration between Lions clubs.', uk: 'Друга зустріч клубу з особливим гостем Lion Сергієм Денисенком з Lions Club Kyiv Ecology: структура, історія і проєкти Lions Clubs International, нові члени клубу та співпраця між Lions клубами.' }, timeUnknown: true },
  { slug: 'persha-zustrich', title: { en: 'First club meeting', uk: 'Перша зустріч клубу' }, start: '2026-11-05T18:00:00+02:00', end: '2026-11-05T21:00:00+02:00', location: leopolis, visibility: 'public', kind: 'meeting', description: { en: 'The first meeting and the start of Lviv International Lions Club: dinner, member introductions, club structure, humanitarian projects and commemorative diplomas.', uk: 'Перша зустріч і старт роботи Lviv International Lions Club: вечеря, знайомство членів клубу, структура клубу, гуманітарні проєкти і пам’ятні дипломи.' }, timeUnknown: true },
  { slug: 'tretia-zustrich', title: { en: 'Third club meeting', uk: 'Третя зустріч клубу' }, start: '2026-12-03T18:00:00+02:00', end: '2026-12-03T21:00:00+02:00', location: leopolis, visibility: 'public', kind: 'meeting', description: { en: "We welcomed new members, presented the club’s new website and discussed our humanitarian projects. More in our news.", uk: "Ми привітали нових членів, презентували новий сайт клубу й обговорили гуманітарні проєкти. Докладніше в новинах." }, timeUnknown: true },
  { slug: 'novorichna-zustrich-2026', title: { en: 'New Year club gathering', uk: 'Новорічна зустріч клубу' }, start: '2026-12-12T18:00:00+02:00', end: '2026-12-12T22:00:00+02:00', location: leopolis, visibility: 'public', kind: 'gala', description: { en: 'A festive New Year gathering of club members to celebrate the start of our journey together.', uk: 'Святкова новорічна зустріч членів клубу, щоб разом відзначити початок нашого шляху.' }, timeUnknown: true },
  ...regularMeetings('2026-12-17', '2027-06-30').map((e) => (e.slug === 'zustrich-2026-12-17' ? { ...e, ...meeting20261217 } : e)),
];

export const kindLabel: Record<Event['kind'], L> = {
  meeting: { en: 'Meeting', uk: 'Зустріч' },
  service: { en: 'Service', uk: 'Служіння' },
  gala: { en: 'Celebration', uk: 'Свято' },
};

// cover: обкладинка, обрана в адмінці (Альбоми); без неї перше фото
export type Album = { slug: string; title: L; date: string; eventSlug?: string; photos: Art[]; note?: L; cover?: Art; updated?: string };

const real = (dir: string, files: [string, number, number][]): Art[] =>
  files.map(([f, w, h]) => ({ seed: `${dir}-${f}`, motif: 'event', src: `/gallery/${dir}/${f}`, w, h }));

// Альбом з фото новини (обкладинка + фото під текстом), щоб ті самі фото були і в галереї
const fromNews = (slug: string): Art[] => {
  const n = news.find((x) => x.slug === slug);
  return n ? [n.cover, ...(n.photos ?? [])].filter((x) => x.src) : [];
};

export const albums: Album[] = [
  // 21.12.2026: фото зустрічі 17.12 у Львівській політехніці з новини клубу (допис LinkedIn)
  { slug: 'zustrich-u-politekhnitsi', title: { en: 'Club meeting at Lviv Polytechnic', uk: 'Зустріч клубу у Львівській політехніці' }, date: '2026-12-17', eventSlug: 'zustrich-2026-12-17', photos: fromNews('zustrich-u-politekhnitsi') },
  // 19.12.2026 (рішення Віктора): фото третьої зустрічі і новорічної зустрічі з новин клубу (дописи LinkedIn)
  { slug: 'novorichna-zustrich-2026', title: { en: 'New Year club gathering', uk: 'Новорічна зустріч клубу' }, date: '2026-12-12', eventSlug: 'novorichna-zustrich-2026', photos: fromNews('rizdviana-vechirka-klubu') },
  { slug: 'tretia-zustrich', title: { en: 'Third club meeting', uk: 'Третя зустріч клубу' }, date: '2026-12-03', eventSlug: 'tretia-zustrich', photos: fromNews('tretia-zustrich-klubu') },
  // Реальні альбоми: фото надав клуб (метадані й геолокацію прибрано)
  { slug: 'druha-zustrich', title: { en: 'Second club meeting', uk: 'Друга зустріч клубу' }, date: '2026-11-19', eventSlug: 'druha-zustrich', photos: real('druha-zustrich', [['01.jpg', 1600, 900], ['02.jpg', 1200, 1600], ['03.jpg', 900, 1600], ['04.jpg', 1200, 1600], ['05.jpg', 1200, 1600]]) },
  { slug: 'persha-zustrich', title: { en: 'First club meeting', uk: 'Перша зустріч клубу' }, date: '2026-11-05', eventSlug: 'persha-zustrich', photos: real('persha-zustrich', [['01.jpg', 1600, 1200], ['02.jpg', 1600, 1200], ['03.jpg', 900, 1600], ['04.jpg', 900, 1600], ['05.jpg', 900, 1600], ['06.jpg', 900, 1600]]) },
];

// Новина про подію (slug події -> slug новини): на сторінках події й альбому показуємо її вступ і посилання.
export const storyByEvent: Record<string, string> = {
  'persha-zustrich': 'persha-zustrich-klubu',
  'druha-zustrich': 'druha-zustrich-klubu',
  'tretia-zustrich': 'tretia-zustrich-klubu',
  'novorichna-zustrich-2026': 'rizdviana-vechirka-klubu',
  'zustrich-2026-12-17': 'zustrich-u-politekhnitsi',
};

// birthday: 'MM-DD' без року; публічно в календарі подій і в ICS-фіді (рішення Віктора 05.12.2026).
// Країна походження для прапора біля імені; якщо не вказано, Україна.
// linkedin: публічне посилання на профіль (рішення Віктора 27.12.2026); лише профілі, які надав Віктор або сам учасник.
export type Country = 'UA' | 'DK' | 'PL' | 'US';
export type Member = { slug: string; name: L; role: L; since: number; country?: Country; field?: L; bio?: L; bioLinks?: { text: string; href: string }[]; board: boolean; real?: boolean; photo?: string; birthday?: string; linkedin?: string };


// Реальні профілі: відкриті професійні дані з Facebook (26.11.2026), фото надав клуб.
// Остаточні тексти погоджують самі члени правління.
export const members: Member[] = [
  {
    slug: 'lars-vestbjerg',
    name: { en: 'Lars Vestbjerg', uk: 'Lars Vestbjerg' },
    role: { en: 'Club President', uk: 'Президент клубу' },
    since: 2026,
    // Біо оновлено 27.11.2026 за текстом, який надав сам Lars
    field: { en: 'Danish Business Association, Service Ukraine', uk: 'Danish Business Association, Service Ukraine' },
    bio: {
      en: 'Danish entrepreneur based in Lviv, working in Ukraine since 2003. Founder and President of the Danish Business Association since 2010, connecting Danish companies with business opportunities in Ukraine. Established the European Business Association’s presence in western Ukraine and chaired its regional board, including in 2005-2009. For 22 years (2003-2025) General Manager of Sika Footwear in Ukraine, a Danish-owned manufacturer of safety and occupational footwear. Worked for about eight years as an investment adviser to the Danish Investment Fund, supporting Danish investment in Ukraine. Since 2023 co-owner of Service Ukraine, a company set up to help Ukraine during the war, which supports the Ministry of Health and the army. Has held advisory board roles at companies investing in Ukraine.',
      uk: 'Данський підприємець, який живе у Львові й працює в Україні з 2003 року. Засновник і президент Danish Business Association з 2010 року: допомагає данським компаніям знаходити бізнес-можливості в Україні. Започаткував представництво European Business Association на заході України і очолював його регіональне правління, зокрема у 2005-2009 роках. 22 роки (2003-2025) був генеральним директором Sika Footwear в Україні, данського виробника захисного і професійного взуття. Близько восьми років працював інвестиційним радником Danish Investment Fund і підтримував данські інвестиції в Україні. З 2023 року співвласник компанії Service Ukraine, створеної, щоб допомагати Україні під час війни: вона підтримує Міністерство охорони здоров’я та армію. Входив до консультативних рад компаній, що інвестують в Україну.',
    },
    country: 'DK',
    linkedin: 'https://www.linkedin.com/in/sikafootwear/',
    board: true, real: true, photo: '/members/lars-vestbjerg.jpg', birthday: '01-31',
  },
  {
    slug: 'oleksiy-druhov',
    name: { en: 'Oleksiy Druhov', uk: 'Олексій Другов' },
    role: { en: 'Vice President', uk: 'Віцепрезидент клубу' },
    since: 2026,
    field: { en: 'Academy for Heroes, Lviv Polytechnic', uk: 'Академія для Героїв, Львівська політехніка' },
    bio: {
      en: 'CEO of the Academy for Heroes in Lviv since 2024 and Professor of Business at Lviv Polytechnic National University since 2019. In 2019-2022 he was vice head of Tech StartUp School at Lviv Polytechnic, and in 2022-2024 he led the NGO Ambassadors of Education. Visiting professor at Cracow University of Economics from 2016 to 2024. Vice-rector of the University of Banking from 2001 to 2019.',
      uk: 'CEO Академії для Героїв у Львові з 2024 року, з 2019 року професор Національного університету «Львівська політехніка». У 2019-2022 роках заступник керівника Tech StartUp School Львівської політехніки, у 2022-2024 роках очолював ГО «Амбасадори освіти». У 2016-2024 роках запрошений професор Краківського економічного університету. У 2001-2019 роках проректор Університету банківської справи.',
    },
    linkedin: 'https://www.linkedin.com/in/oleksiy-druhov-b3015a195/',
    board: true, real: true, photo: '/members/oleksiy-druhov.jpg', birthday: '01-04',
  },
  {
    slug: 'iryna-melnyk',
    name: { en: 'Iryna Melnyk', uk: 'Ірина Мельник' },
    role: { en: 'Club Secretary', uk: 'Секретар клубу' },
    since: 2026,
    field: { en: 'International relations, Ivan Franko National University of Lviv', uk: 'Міжнародні відносини, ЛНУ імені Івана Франка' },
    bio: {
      en: 'Club secretary. Project manager at Mobile Clinics since 2023. In 2020-2023 she was a project manager for OpenExchange, Inc., running virtual conferences and results calls for major international banks, and in 2019-2020 she coordinated international projects at LAGOM INTL. Earlier she headed the lease and sales department of a Lviv real estate company. Graduate in International Relations from Ivan Franko National University of Lviv.',
      uk: 'Секретар клубу. З 2023 року менеджерка проєктів у Mobile Clinics. У 2020-2023 роках була менеджеркою проєктів для OpenExchange, Inc.: організовувала віртуальні конференції та звітні дзвінки для великих міжнародних банків, у 2019-2020 роках координувала міжнародні проєкти в LAGOM INTL. Раніше очолювала відділ оренди і продажу у львівській компанії з нерухомості. За освітою фахівчиня з міжнародних відносин, випускниця Львівського національного університету імені Івана Франка.',
    },
    // 27.12.2026 біо доповнено з її LinkedIn (посилання дав Віктор)
    linkedin: 'https://www.linkedin.com/in/iryna-melnyk-011131188/',
    board: true, real: true, photo: '/members/iryna-melnyk.jpg', birthday: '01-09',
  },
  {
    slug: 'viktor-kloba',
    name: { en: 'Viktor Kloba', uk: 'Віктор Кльоба' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    field: { en: 'AI transformation, Raiffeisen Bank Ukraine', uk: 'AI-трансформація, Райффайзен Банк' },
    bio: {
      en: 'Senior Innovation Implementation Manager at Raiffeisen Bank Ukraine, where he leads the bank’s AI transformation and founded an AI community of more than 250 colleagues. Holds a PhD and an MBA with distinction. Volunteers as an AI instructor for children at the Academy for Heroes, runs a student AI club at IT Step University and gives guest lectures at Ukrainian universities.',
      uk: 'Senior Innovation Implementation Manager у Райффайзен Банку, де очолює AI-трансформацію банку і заснував AI-спільноту з понад 250 колег. Має ступінь PhD і MBA з відзнакою. Волонтерить як AI-інструктор для дітей в Академії для Героїв, веде студентський AI-клуб в IT Step University і читає гостьові лекції в українських університетах.',
    },
    linkedin: 'https://www.linkedin.com/in/viktorkloba/',
    board: false, real: true, photo: '/members/viktor-kloba.jpg', birthday: '06-14',
  },
  // Члени клубу з анкет вступу (05.12.2026)
  // Телефони й email з анкет лише в базі (member_directory), бачать їх тільки члени клубу.
  {
    slug: 'jakob-dalhoff',
    name: { en: 'Jakob Dalhoff', uk: 'Jakob Dalhoff' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    // Біо 05.12.2026 з відкритих джерел (matchoffice.com, dba-ukraine.com), погоджено Віктором; фото оновлено 16.12.2026 (надав Віктор)
    field: { en: 'MatchOffice.com, Lokalebasen.dk', uk: 'MatchOffice.com, Lokalebasen.dk' },
    bio: {
      en: 'Charter member of the club. Danish entrepreneur, CEO of MatchOffice.com, which he co-founded in 2004, and of Lokalebasen.dk. Holds an MSc in Finance and Accounting from Copenhagen Business School. Moved to Lviv in 2018, co-founded the Ukrainian-Danish Center for Scientific and Technological Cooperation at Tech StartUp School and mentors young entrepreneurs. Since 2022 he has devoted about half of his time to humanitarian and support projects for Ukraine.',
      uk: 'Член-засновник клубу. Данський підприємець, CEO MatchOffice.com, яку співзаснував у 2004 році, і Lokalebasen.dk. Магістр фінансів і обліку Copenhagen Business School. У 2018 році переїхав до Львова, співзаснував Українсько-данський центр науково-технічного співробітництва при Tech StartUp School і менторить молодих підприємців. З 2022 року приділяє близько половини свого часу гуманітарним проєктам і підтримці України.',
    },
    // 18.12.2026: Якоб попросив зробити назву компанії посиланням
    bioLinks: [{ text: 'MatchOffice.com', href: 'https://www.matchoffice.com/' }],
    country: 'DK',
    linkedin: 'https://www.linkedin.com/in/jakobdalhoff/',
    board: false, real: true, photo: '/members/jakob-dalhoff.jpg', birthday: '05-01',
  },
  {
    slug: 'nataliya-shakhovska',
    name: { en: 'Nataliya Shakhovska', uk: 'Наталія Шаховська' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    // Біо 20.12.2026 за CV, яке Наталія надіслала клубу 18.12.2026 (детальна версія лише для членів у member_bios); фото з forbes.ua (Forbes University 2026)
    field: { en: 'Lviv Polytechnic National University', uk: 'Національний університет «Львівська політехніка»' },
    bio: {
      en: 'Rector of Lviv Polytechnic National University since 2025, the first woman to lead the university. Doctor of Sciences in Information Technology, Professor and Corresponding Member of the National Academy of Sciences of Ukraine. Previously headed the university’s Department of Artificial Intelligence Systems and its Institute of Computer Science and Information Technologies. Also Principal Scientist in artificial intelligence at Blackthorn.ai and a member of the Coordinating Council on Artificial Intelligence of the Ministry of Digital Transformation of Ukraine.',
      uk: 'Ректорка Національного університету «Львівська політехніка» з 2025 року, перша жінка на цій посаді. Докторка наук з інформаційних технологій, професорка, членкиня-кореспондентка Національної академії наук України. До того очолювала в Політехніці кафедру систем штучного інтелекту та Інститут комп’ютерних наук та інформаційних технологій. Також головна наукова співробітниця зі штучного інтелекту в Blackthorn.ai і членкиня Координаційної ради з питань штучного інтелекту Міністерства цифрової трансформації України.',
    },
    linkedin: 'https://www.linkedin.com/in/natalya-shakhovska-69677a20/',
    board: false, real: true, photo: '/members/nataliya-shakhovska.jpg', birthday: '12-02',
  },
  {
    slug: 'oleh-duma',
    name: { en: 'Oleh Duma', uk: 'Олег Дума' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    field: { en: 'Lviv Polytechnic National University', uk: 'Національний університет «Львівська політехніка»' },
    bio: {
      en: 'Charter member of the club. PhD, Associate Professor at Lviv Polytechnic National University, where he has taught since 2013: startup development technologies and strategic marketing. He heads the faculty’s Young Scientists Council, coordinates teams in the EU co-funded projects EUSLink and UniTECH and is a certified startup mentor (Kingston University, London). Investment Validation Director at Northern Defence Investment Horizon since 2025 and managing partner of Lighthouse Consulting Ukraine, an export consultancy, since 2014. His research covers startup ecosystems, venture investment and technology transfer.',
      uk: 'Член-засновник клубу. PhD, доцент Національного університету «Львівська політехніка», де викладає з 2013 року: технології розвитку стартапів і стратегічний маркетинг. Очолює Раду молодих учених факультету, координує команди у проєктах EUSLink та UniTECH, які співфінансує ЄС, сертифікований ментор стартапів (Kingston University, Лондон). З 2025 року директор з валідації інвестицій у Northern Defence Investment Horizon, з 2014 року керівний партнер Lighthouse Consulting Ukraine, що консультує з експорту. Досліджує стартап-екосистеми, венчурне інвестування і трансфер технологій.',
    },
    // Фото 16.12.2026 зі staff.lpnu.ua (посилання надав Віктор)
    linkedin: 'https://www.linkedin.com/in/oleh-duma-256b44100/',
    board: false, real: true, photo: '/members/oleh-duma.jpg', birthday: '03-16',
  },
  {
    slug: 'oleg-tarasiuk',
    name: { en: 'Oleg Tarasiuk', uk: 'Олег Тарасюк' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    field: { en: 'CodeGeeks Solutions', uk: 'CodeGeeks Solutions' },
    bio: {
      en: 'Charter member of the club. Co-founder and CEO of CodeGeeks Solutions since 2021, a software company that builds SaaS platforms and MVPs for startups and is a member of Lviv IT Cluster. Has worked in IT since 2011: from QA engineer to project manager at ELEKS, then project manager at b-next group, programme manager at SoftServe and Director of Product & Accounts at TAP Network.',
      uk: 'Член-засновник клубу. Співзасновник і CEO CodeGeeks Solutions з 2021 року: IT-компанія створює SaaS-платформи і MVP для стартапів і входить до Lviv IT Cluster. В IT працює з 2011 року: пройшов шлях від QA-інженера до менеджера проєктів в ELEKS, далі був менеджером проєктів у b-next group, програмним менеджером у SoftServe і директором з продукту та роботи з клієнтами в TAP Network.',
    },
    // Фото 16.12.2026 з обкладинки подкасту Громадського радіо (посилання надав Віктор)
    linkedin: 'https://www.linkedin.com/in/oleh-tarasiuk-2400273b/',
    board: false, real: true, photo: '/members/oleg-tarasiuk.jpg', birthday: '03-03',
  },
  {
    slug: 'vasyl-mikula',
    name: { en: 'Vasyl Mikula', uk: 'Василь Мікула' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    // Біо 27.12.2026 з його LinkedIn (linkedin.com/in/mvasyl)
    field: { en: 'TEC3, Caritas Ukraine', uk: 'TEC3, «Карітас України»' },
    bio: {
      en: 'Co-owner of TEC3 since 2022, a Lviv sewing company that makes military and specialised equipment, from concept to finished product. Project manager at Caritas Ukraine since 2022 and director of Dy-Vo since 2020. Earlier spent more than 15 years as deputy head of the Rafail Metropolitan Pilgrimage Centre.',
      uk: 'З 2022 року співвласник TEC3, львівської швейної компанії, яка виготовляє військове і спеціальне спорядження від задуму до готового виробу. З 2022 року проєктний менеджер у «Карітас України», з 2020 року директор Dy-Vo. Раніше понад 15 років був заступником керівника Митрополичого паломницького центру «Рафаїл».',
    },
    // Фото надав Віктор 16.12.2026
    linkedin: 'https://www.linkedin.com/in/mvasyl/',
    board: false, real: true, photo: '/members/vasyl-mikula.jpg', birthday: '09-17',
  },
  {
    slug: 'olena-makarenko',
    name: { en: 'Olena Makarenko', uk: 'Олена Макаренко' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    field: { en: 'World4Ukraine', uk: 'World4Ukraine' },
    // Біо 27.12.2026: посада з реєстру (YouControl), про компанію з world4ukraine.com; наукова робота з її LinkedIn (посилання дав Віктор)
    bio: {
      en: 'PhD, senior researcher at the Ukrainian Institute for Public Health Policy since 2008 and at the European Institute of Public Health Policy since 2016. She manages projects, coordinates professional development and training programmes for healthcare professionals and conducts qualitative research: focus groups and in-depth interviews. Director of World4Ukraine LLC, a Lviv company that sells premium embroidered T-shirts made in Ukraine and ships them worldwide.',
      uk: 'PhD, старша наукова співробітниця Українського інституту політики громадського здоров’я з 2008 року і Європейського інституту політики громадського здоров’я з 2016 року. Керує проєктами, координує програми безперервного професійного розвитку й навчання для медичних працівників, проводить якісні дослідження: фокус-групи і глибинні інтерв’ю. Директорка ТОВ «World4Ukraine», львівської компанії, яка продає преміальні футболки з вишивкою, виготовлені в Україні, з доставкою по всьому світу.',
    },
    // Фото надав Віктор 16.12.2026
    linkedin: 'https://www.linkedin.com/in/olena-makarenko-48261b14b/',
    board: false, real: true, photo: '/members/olena-makarenko.jpg', birthday: '11-26',
  },
  {
    slug: 'olha-syvak',
    name: { en: 'Olha Syvak', uk: 'Ольга Сивак' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    // Біо 30.12.2026: текст надав Віктор
    field: { en: 'Artelia', uk: 'Artelia' },
    bio: {
      en: 'Ukraine Representative for Artelia, the international engineering and project management group, connecting people, ideas and projects for Ukraine’s reconstruction. Olha has over 20 years of experience in senior private and public roles in large infrastructure projects, investment banking, finance and communications.',
      uk: 'Представниця в Україні міжнародної групи Artelia, що працює в галузі інжинірингу та управління проєктами. Об’єднує людей, ідеї та проєкти заради відбудови України. Має понад 20 років досвіду на керівних посадах у приватному й державному секторах: великі інфраструктурні проєкти, інвестиційний банкінг, фінанси та комунікації.',
    },
    // Фото надав Віктор 16.12.2026
    linkedin: 'https://www.linkedin.com/in/olga-syvak/',
    board: false, real: true, photo: '/members/olha-syvak.jpg', birthday: '06-01',
  },
  {
    slug: 'orest-vachkov',
    name: { en: 'Orest Vachkov', uk: 'Орест Вачков' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    // Біо 05.12.2026 з LinkedIn (linkedin.com/in/vachkov), погоджено Віктором; 16.12.2026 додано посаду зі staff.lpnu.ua і фото від Віктора; 27.12.2026 опис FRESHPR з freshpr.ua/pro-nas
    field: { en: 'FRESHPR, Lviv Polytechnic National University', uk: 'FRESHPR, Національний університет «Львівська політехніка»' },
    bio: {
      en: 'Head of FRESHPR, a strategic communications and reputation management company that has worked across Ukraine since 2008, with offices in Kyiv and Lviv: PR for business, personal PR, crisis communications and analytics. Assistant lecturer at the Department of Marketing and Logistics, Institute of Economics and Management, Lviv Polytechnic National University. Graduate of Ivan Franko National University of Lviv.',
      uk: 'Керівник FRESHPR, стратегічної компанії з управління комунікаціями та репутацією, яка з 2008 року працює по всій Україні й має офіси в Києві та Львові: PR для бізнесу, особистий PR, антикризові комунікації й аналітика. Асистент кафедри маркетингу і логістики Інституту економіки і менеджменту Національного університету «Львівська політехніка». Випускник Львівського національного університету імені Івана Франка.',
    },
    linkedin: 'https://www.linkedin.com/in/vachkov/',
    board: false, real: true, photo: '/members/orest-vachkov.jpg', birthday: '03-27',
  },
  // Члени клубу зі списку клубу (16.12.2026). Біо лише з відкритих джерел, де людину вдалося впізнати напевно;
  // решта картки без біо, доки член клубу не надасть текст. Фото поки немає.
  {
    slug: 'vira-druhova',
    name: { en: 'Vira Druhova', uk: 'Віра Другова' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    // 27.12.2026 доповнено з її LinkedIn (linkedin.com/in/vira-druhova, посилання дав Віктор)
    // Біо 16.12.2026 зі статей у Banks and Bank Systems (businessperspectives.org) і Bezpieczny Bank (ojs.bfg.pl, пошта збігається)
    field: { en: 'Junior Achievement Ukraine, IT school SoVA', uk: 'Junior Achievement Ukraine, IT-школа SoVA' },
    bio: {
      en: 'Programme Director at Junior Achievement Ukraine, where she has worked since 2022, and co-founder of IT school SoVA in Vynnyky, which has run computer courses for teenagers since 2019. Taught as an associate professor at Ivan Franko National University of Lviv (2022-2026) and the University of Banking (2010-2023). Co-author of studies of the Ukrainian banking system published in Banks and Bank Systems and the Polish journal Bezpieczny Bank.',
      uk: 'Програмна директорка Junior Achievement Ukraine, де працює з 2022 року, і співзасновниця IT-школи SoVA у Винниках, яка з 2019 року проводить комп’ютерні курси для підлітків. Викладала як доцентка у Львівському національному університеті імені Івана Франка (2022-2026) та Університеті банківської справи (2010-2023). Співавторка праць про банківську систему України, опублікованих у журналах Banks and Bank Systems і польському Bezpieczny Bank.',
    },
    // Фото надав Віктор 16.12.2026
    linkedin: 'https://www.linkedin.com/in/vira-druhova/',
    board: false, real: true, photo: '/members/vira-druhova.jpg', birthday: '09-08',
  },
  {
    slug: 'jason-hishmeh',
    name: { en: 'Jason Hishmeh', uk: 'Jason Hishmeh' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    // Біо 16.12.2026 з інтерв'ю TechBullion і Techronicler; фото з профілю на connectively.us
    field: { en: 'Varyence, Equet', uk: 'Varyence, Equet' },
    bio: {
      en: 'Co-founder, partner and CTO of Varyence and Equet. Varyence is a software company that helps non-technical founders launch and scale SaaS products and has most of its team in Lviv. Has more than 20 years of experience leading technology teams, application development, cybersecurity and cloud infrastructure. Originally from New York, he spends much of his time at the company’s Lviv office.',
      uk: 'Співзасновник, партнер і CTO компаній Varyence та Equet. Varyence допомагає нетехнічним засновникам запускати й масштабувати SaaS-продукти, більшість її команди працює у Львові. Має понад 20 років досвіду керування технологічними командами, розробки застосунків, кібербезпеки і хмарної інфраструктури. Родом із Нью-Йорка, значну частину часу проводить у львівському офісі компанії.',
    },
    country: 'US',
    linkedin: 'https://www.linkedin.com/in/jasoncto/',
    board: false, real: true, photo: '/members/jason-hishmeh.jpg', birthday: '05-31',
  },
  {
    slug: 'maksym-ivanyshyn',
    name: { en: 'Maksym Ivanyshyn', uk: 'Максим Іванишин' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    // Біо 27.12.2026 з його LinkedIn (linkedin.com/in/maksym-ivanyshyn-b79b7853, посилання дав Віктор); фото з того ж профілю
    field: { en: 'Mobile Clinics', uk: 'Mobile Clinics' },
    bio: {
      en: 'Financial and Legal Director at Mobile Clinics since 2022. Graduate of Ivan Franko National University of Lviv. In 2011-2016 he worked at Advice Group in Lviv, rising from junior to senior lawyer, on mergers and acquisitions, corporate law, intellectual property, real estate and construction. In 2013-2015 he was also director of Terra-Agronova LLC.',
      uk: 'З 2022 року фінансовий і юридичний директор Mobile Clinics. Випускник Львівського національного університету імені Івана Франка. У 2011-2016 роках працював в Advice Group у Львові, пройшов шлях від молодшого до старшого юриста: злиття і поглинання, корпоративне право, інтелектуальна власність, нерухомість і будівництво. У 2013-2015 роках також був директором ТОВ «Терра-Агронова».',
    },
    linkedin: 'https://www.linkedin.com/in/maksym-ivanyshyn-b79b7853/',
    board: false, real: true, photo: '/members/maksym-ivanyshyn.jpg', birthday: '08-11',
  },
  {
    slug: 'lidiya-sydun',
    name: { en: 'Lidiya Sydun', uk: 'Лідія Сидун' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    // Біо і фото 30.12.2026 з її листа клубу (повний текст лише для членів у member_bios); IPL A/S з її LinkedIn
    field: { en: 'Linka Group', uk: 'Linka Group' },
    bio: {
      en: 'Area Sales Manager at Linka Group, leading the Group’s business activities in Ukraine: business development and strategic partnerships. Linka Group brings together Danish and Swedish companies specialising in sustainable energy solutions. Her background spans international business, sales, customer relations and logistics; in 2020-2025 she headed the Ukrainian office of IPL A/S. She is passionate about contributing to Ukraine’s recovery and strengthening its energy independence.',
      uk: 'Регіональна менеджерка з продажу в Linka Group, керує діяльністю групи в Україні: розвитком бізнесу і стратегічними партнерствами. Linka Group об’єднує данські та шведські компанії, що спеціалізуються на рішеннях для сталої енергетики. Має досвід у міжнародному бізнесі, продажах, роботі з клієнтами й логістиці, у 2020-2025 роках очолювала український офіс IPL A/S. Прагне долучатися до відбудови України та зміцнення її енергетичної незалежності.',
    },
    linkedin: 'https://www.linkedin.com/in/lidiya-sydun-473879261/',
    board: false, real: true, photo: '/members/lidiya-sydun.jpg', birthday: '08-16',
  },
  {
    slug: 'pavlo-fishchuk',
    name: { en: 'Pavlo Fishchuk', uk: 'Павло Фіщук' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    // Біо 27.12.2026: YouControl (ХК «Укрбуд-1»), zaxid.net і його LinkedIn (linkedin.com/in/pavlo-f-4161222bb, посилання дав Віктор); фото з LinkedIn
    field: { en: 'Ukrbud-1, UA Biogas Energy', uk: '«Укрбуд-1», UA Biogas Energy' },
    bio: {
      en: 'Founder and director of the Ukrbud-1 holding company in the Lviv region, whose companies build housing in the region, including residential complexes in Vynnyky. Founder of UA Biogas Energy, which develops biogas plants, the drone maker FlyFish, the farming business Li-tay and a tower crane research and development business. Co-founder and member of the Ukrainian Business Brotherhood.',
      uk: 'Засновник і директор холдингової компанії «Укрбуд-1» на Львівщині: її компанії будують житло в області, зокрема житлові комплекси у Винниках. Засновник UA Biogas Energy, яка розвиває біогазові заводи, виробника дронів FlyFish, агрокомпанії Li-tay і бізнесу з розробки баштових кранів. Співзасновник і член Ukrainian Business Brotherhood.',
    },
    linkedin: 'https://www.linkedin.com/in/pavlo-f-4161222bb/',
    board: false, real: true, photo: '/members/pavlo-fishchuk.jpg', birthday: '09-07',
  },
  {
    slug: 'oivind-holtermann',
    name: { en: 'Øivind Holtermann', uk: 'Øivind Holtermann' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    // Біо 27.12.2026 з його LinkedIn (linkedin.com/in/oivindholtermann, посилання дав Віктор)
    field: { en: 'Communication adviser, former journalist', uk: 'Радник з комунікацій, у минулому журналіст' },
    bio: {
      en: 'Communication adviser and former journalist based in Copenhagen. For almost 11 years (2011-2022) he was editor, press contact and journalist at Danes Worldwide, the organisation for Danes living abroad, and earlier worked as a journalist at Nyhedsavisen, Finansforbundet and the Ministry of Foreign Affairs of Denmark. From 2022 to 2026 he was an independent public relations and communication adviser, and in 2024-2025 a board member of the NGO Help Ukrainian Children. Studied at the Danish School of Media and Journalism.',
      uk: 'Радник з комунікацій і колишній журналіст із Копенгагена. Майже 11 років (2011-2022) був редактором, прессекретарем і журналістом Danes Worldwide, організації данців, які живуть за кордоном, а до того працював журналістом у Nyhedsavisen, Finansforbundet і Міністерстві закордонних справ Данії. У 2022-2026 роках незалежний радник зі зв’язків із громадськістю та комунікацій, у 2024-2025 роках член правління громадської організації Help Ukrainian Children. Навчався в Данській школі медіа та журналістики.',
    },
    country: 'DK',
    // Фото надав Віктор 27.12.2026
    linkedin: 'https://www.linkedin.com/in/oivindholtermann/',
    board: false, real: true, photo: '/members/oivind-holtermann.jpg', birthday: '03-03',
  },
  {
    slug: 'yuliia-boiko',
    name: { en: 'Yuliia Boiko', uk: 'Юлія Бойко' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    // Біо 27.12.2026 з її LinkedIn (linkedin.com/in/yuliia-boiko-5b6113231, посилання дав Віктор); фото з того ж профілю
    field: { en: 'Compass Real Estate Agency', uk: 'Агенція нерухомості Compass' },
    bio: {
      en: 'Founder and CEO of Compass Real Estate Agency in Lviv, which she set up in 2020. With her team she helps Ukrainian and foreign clients find commercial premises and long-term residential rentals in Lviv and buy property. Has worked in real estate since 2015, earlier as an agent at Novyydim and Duokom. Graduate of Ivan Franko National University of Lviv.',
      uk: 'Засновниця і CEO агенції нерухомості Compass у Львові, яку створила у 2020 році. Разом із командою допомагає українським та іноземним клієнтам знаходити комерційні приміщення і житло для довгострокової оренди у Львові, а також купувати нерухомість. У нерухомості з 2015 року, раніше працювала агенткою в Novyydim і Duokom. Випускниця Львівського національного університету імені Івана Франка.',
    },
    linkedin: 'https://www.linkedin.com/in/yuliia-boiko-5b6113231/',
    board: false, real: true, photo: '/members/yuliia-boiko.jpg', birthday: '09-19',
  },
  {
    slug: 'dariusz-wawrzyniak',
    name: { en: 'Dariusz Wawrzyniak', uk: 'Dariusz Wawrzyniak' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    // Біо і фото 20.12.2026 з листа, який Dariusz надіслав клубу 18.12.2026 (повний текст лише для членів у member_bios)
    field: { en: 'Wrocław University of Economics and Business, SophScope', uk: 'Вроцлавський економічний університет, SophScope' },
    bio: {
      en: 'Academic, technology entrepreneur and software development professional based in Poland. Associate Professor in the Department of Banking at Wrocław University of Economics and Business, where he has worked since 1997, and co-founder and CEO of SophScope Ltd., a company specialising in SAP development and mobile applications. His academic interests are banking information systems, information security and risk management.',
      uk: 'Науковець, технологічний підприємець і фахівець з розробки програмного забезпечення з Польщі. Доцент кафедри банківської справи Вроцлавського економічного університету, де працює з 1997 року, співзасновник і CEO компанії SophScope Ltd., яка спеціалізується на розробці для SAP і мобільних застосунках. Наукові інтереси: банківські інформаційні системи, інформаційна безпека та управління ризиками.',
    },
    country: 'PL',
    linkedin: 'https://www.linkedin.com/in/dariusz-wawrzyniak-771a0b4/',
    board: false, real: true, photo: '/members/dariusz-wawrzyniak.jpg', birthday: '11-02',
  },
  {
    slug: 'vickie-hishmeh',
    name: { en: 'Vickie Hishmeh', uk: 'Vickie Hishmeh' },
    role: { en: 'Charter member', uk: 'Член-засновник клубу' },
    since: 2026,
    // Біо 27.12.2026 з її LinkedIn (linkedin.com/in/vickiehny, посилання дав Віктор), getstartupfunding.com/vickie і theorg.com (Varyence)
    field: { en: 'Equet, Varyence', uk: 'Equet, Varyence' },
    bio: {
      en: 'Partner at Equet since 2012 and co-founder and partner at Varyence since 2014, based in New York. Equet helps companies get from an idea to a working business with capital, execution and AI. Also a partner at Invellis and Hedgehog AI Ventures, an investor in early-stage startups and a limited partner in a gener8tor fund in Luxembourg. Mentors startup founders on market validation and investment.',
      uk: 'Партнерка Equet з 2012 року, співзасновниця і партнерка Varyence з 2014 року, працює в Нью-Йорку. Equet допомагає компаніям пройти шлях від ідеї до робочого бізнесу: капітал, втілення і AI. Також партнерка Invellis і Hedgehog AI Ventures, інвесторка в стартапи на ранніх стадіях і партнерка з обмеженою відповідальністю у фонді gener8tor у Люксембурзі. Менторить засновників стартапів з перевірки ринку та інвестицій.',
    },
    country: 'US',
    linkedin: 'https://www.linkedin.com/in/vickiehny/',
    board: false, real: true, photo: '/members/vickie-hishmeh.jpg', birthday: '12-30',
  },
];

export type Review = { id: string; author: L; kind: 'partner' | 'beneficiary' | 'volunteer' | 'guest'; text: L; date: string };

// Справжні відгуки приходять з бази після модерації в адмінці.
export const reviews: Review[] = [];

export const reviewKindLabel: Record<Review['kind'], L> = {
  partner: { en: 'Partner', uk: 'Партнер' },
  beneficiary: { en: 'Beneficiary', uk: 'Отримувач допомоги' },
  volunteer: { en: 'Volunteer', uk: 'Волонтер' },
  guest: { en: 'Guest', uk: 'Гість' },
};

export const allPosts = [...news, ...projects].sort((a, b) => b.date.localeCompare(a.date));
