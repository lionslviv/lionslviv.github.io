// Глобальні налаштування сайту.
import type { L, Lang } from '../i18n';
import { tr } from '../i18n';

// Реальні дані: сторінка клубу у Facebook (перевірено 26.11.2026)
// https://www.facebook.com/people/Lviv-International-Lions-Club/61595416070045/
export const club = {
  name: 'Lviv International Lions Club',
  // Назва клубу на сайті. Змінюється тут: name, shortName, heroWord.
  // З березня 2026 District 134 (Україна) розформовано: клуби України підтримує Lions International напряму.
  shortName: 'Lviv International',
  heroWord: 'Lviv', // велике слово в hero між шарами силуету міста (було: 'Leopolis')
  lciRecord: { en: 'being agreed with Lions International', uk: 'погоджується з Lions International' } as L,
  facebookName: 'Lviv International Lions Club',
  district: { en: 'Lions Clubs International, Ukraine', uk: 'Lions Clubs International, Україна' } as L,
  motto: 'We Serve',
  about: {
    en: 'An English-speaking Lions community in Lviv, Ukraine, focusing on healthcare and humanitarian service.',
    uk: 'Англомовна спільнота Lions у Львові, що служить через охорону здоров’я та гуманітарну допомогу.',
  } as L,
  email: 'lv@dba-ukraine.com',
  phone: '+380 67 674 6866',
  meetingPlace: { en: 'Hotel Leopolis, 16 Teatralna St, Lviv', uk: 'Готель Leopolis, вул. Театральна, 16, Львів' } as L,
  meetingRule: { en: 'Meetings in English, schedule in Events', uk: 'Зустрічі англійською, розклад публікуємо в «Подіях»' } as L,
  social: [
    { label: 'Facebook', href: 'https://www.facebook.com/people/Lviv-International-Lions-Club/61595416070045/' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/lviv-international-lions-club/' },
  ],
  // Реальні реквізити для донатів (надав клуб 26.11.2026): банка Monobank
  donate: {
    jarName: 'Lions club Lviv box',
    jarUrl: 'https://send.monobank.ua/jar/82D2HNJ6Ak',
    card: '4874 1000 3541 7933',
    qr: '/donate/monobank-jar-qr.svg', // згенеровано з jarUrl, перевірено декодуванням
  },
};

// Помічник сайту (чат на Claude API): віджет на публічних сторінках, відповідає лише за змістом сайту.
// Увімкнено 01.12.2026 після розгортання функції і міграції 20261130000000_chat_assistant.sql (docs/chat-assistant.md).
// slug: адреса функції в Supabase (/functions/v1/<slug>). Функцію створено в панелі Supabase з адресою quick-api
// (назва в панелі: chat); при розгортанні з терміналу вказувати саме цей slug.
export const chat = { enabled: true, slug: 'quick-api' };

// Аналітика без cookies: GoatCounter (https://www.goatcounter.com). Порожній рядок вимикає лічильник.
export const analytics = {
  goatcounter: 'lionslviv',
  get endpoint() { return this.goatcounter ? `https://${this.goatcounter}.goatcounter.com/count` : ''; },
  get dashboard() { return this.goatcounter ? `https://${this.goatcounter}.goatcounter.com` : ''; },
};

export const nav = [
  { href: '/about', key: 'about' },
  { href: '/lions', key: 'lions' },
  { href: '/projects', key: 'projects' },
  { href: '/news', key: 'news' },
  { href: '/events', key: 'events' },
  { href: '/gallery', key: 'gallery' },
  { href: '/members', key: 'members' },
] as const;

// Сторінку «Відгуки» приховано, доки немає жодного схваленого відгуку (рішення Віктора 19.12.2026):
// її немає в меню і в карті сайту, вона закрита від пошуковиків, але працює за прямою адресою,
// а модерація відгуків в адмінці лишається. Щоб показати сторінку, постав showReviews = true.
export const showReviews = false;

export const navSecondary = ([
  { href: '/reviews', key: 'reviews' },
  { href: '/join', key: 'join' },
  { href: '/contacts', key: 'contacts' },
  { href: '/brand', key: 'brand' },
  { href: '/privacy', key: 'privacy' },
] as const).filter((n) => showReviews || n.key !== 'reviews');

// Вісім глобальних напрямів служіння Lions International (lionsclubs.org, Our global causes, перевірено 27.11.2026).
export const causes: { key: string; label: L; text: L }[] = [
  { key: 'vision', label: { en: 'Vision', uk: 'Зір' }, text: { en: 'Eye screenings, glasses, support for people with visual impairments.', uk: 'Перевірки зору, окуляри, підтримка людей з порушеннями зору.' } },
  { key: 'hunger', label: { en: 'Hunger', uk: 'Голод' }, text: { en: 'Food packages, kitchens, support for displaced people.', uk: 'Продуктові набори, кухні, підтримка переселенців.' } },
  { key: 'environment', label: { en: 'Environment', uk: 'Довкілля' }, text: { en: 'Tree planting, clean-ups, energy independence for communities.', uk: 'Висадка дерев, прибирання, енергонезалежність громад.' } },
  { key: 'diabetes', label: { en: 'Diabetes', uk: 'Діабет' }, text: { en: 'Screenings and prevention awareness.', uk: 'Скринінги та просвіта щодо профілактики.' } },
  { key: 'cancer', label: { en: 'Childhood cancer', uk: 'Дитячий рак' }, text: { en: 'Support for families and hospitals.', uk: 'Допомога родинам і лікарням.' } },
  { key: 'humanitarian', label: { en: 'Humanitarian aid', uk: 'Гуманітарна допомога' }, text: { en: 'Generators, medicines, hospital equipment.', uk: 'Генератори, ліки, обладнання для лікарень.' } },
  { key: 'disaster', label: { en: 'Disaster relief', uk: 'Допомога під час лих' }, text: { en: 'Emergency aid and recovery for communities after disasters.', uk: 'Термінова допомога і відновлення громад після стихійних лих.' } },
  { key: 'youth', label: { en: 'Youth', uk: 'Молодь' }, text: { en: 'Leo clubs, mentoring, education programmes.', uk: 'Leo-клуби, менторство, освітні програми.' } },
];

export const causeLabel = (k: string, lang: Lang = 'en') => tr(lang, causes.find((c) => c.key === k)?.label) || k;
