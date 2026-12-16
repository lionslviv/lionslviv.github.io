// Мови: англійська основна (/), українська під /uk/, данська під /da/.
// Данська: поле da в даних або словник DA (ключ = англійський текст), інакше англійська.
import { u } from '../lib/url';
import { daText } from './da';

export type Lang = 'en' | 'uk' | 'da';
export const LANGS: Lang[] = ['en', 'uk', 'da'];
export const DEFAULT_LANG: Lang = 'en';
export type L = { en: string; uk: string; da?: string };

/** getStaticPaths для сторінок у src/pages/[...lang]/ */
export const langPaths = () => [{ params: { lang: undefined } }, { params: { lang: 'uk' } }, { params: { lang: 'da' } }];
/** Префікси мов для getStaticPaths сторінок [slug] */
export const LANG_PARAMS = [undefined, 'uk', 'da'] as const;

export const langOf = (param?: string): Lang => (param === 'uk' ? 'uk' : param === 'da' ? 'da' : 'en');

/** Перекласти поле даних */
export const tr = (lang: Lang, v: L | string | undefined): string =>
  v == null ? '' : typeof v === 'string' ? (lang === 'da' ? daText(v) : v) : lang === 'da' ? (v.da ?? daText(v.en)) : v[lang] ?? v.en;

/** Рядок інтерфейсу трьома мовами: данська з аргументу da, словника DA або англійська */
export const pick = (lang: Lang, en: string, uk: string, da?: string): string => (lang === 'uk' ? uk : lang === 'da' ? da ?? daText(en) : en);

/** Список абзаців (LList) потрібною мовою: данська за абзацами через словник */
export const trList = (lang: Lang, v: { en: string[]; uk: string[]; da?: string[] }): string[] =>
  lang === 'uk' ? v.uk : lang === 'da' ? v.da ?? v.en.map(daText) : v.en;

/** Посилання з урахуванням мови і BASE_PATH */
export const lp = (lang: Lang, path = '/') => u(lang === 'en' ? path : path === '/' ? `/${lang}` : `/${lang}${path}`);

/** Мова поточної сторінки за URL (для компонентів) */
export function langFromUrl(url: URL): Lang {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const p = url.pathname.startsWith(base) ? url.pathname.slice(base.length) : url.pathname;
  const m = /^\/(uk|da)(\/|$)/.exec(p);
  return m ? (m[1] as Lang) : 'en';
}

/** Той самий шлях іншою мовою (для перемикача і hreflang) */
export function switchPath(pathname: string, to: Lang): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  let p = pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  p = p.replace(/^\/(uk|da)(?=\/|$)/, '') || '/';
  // Службові сторінки існують лише в одній версії: ведемо на головну іншою мовою
  if (/^\/(404|styleguide|og-card)(\/|\.html)?$/.test(p)) p = '/';
  // Адмінки данською немає: ведемо на головну данської версії
  if (to === 'da' && /^\/admin(\/|$)/.test(p)) p = '/';
  return lp(to, p);
}

export const locale = (lang: Lang) => (lang === 'uk' ? 'uk-UA' : lang === 'da' ? 'da-DK' : 'en-GB');

// ---------------- Словник інтерфейсу ----------------
const en = {
  demoBanner: 'Demo version of the site. Content is illustrative.',
  demoBannerLink: 'Sign in as an editor',
  demoBannerTail: 'to try the admin panel.',
  skip: 'Skip to content',
  menu: 'Menu',
  signIn: 'Sign in',
  admin: 'Admin',
  account: 'My account',
  support: 'Donate',
  join: 'Join',
  nav: { about: 'About', projects: 'Projects', news: 'News', events: 'Events', gallery: 'Gallery', members: 'Members', reviews: 'Reviews', contacts: 'Contact', brand: 'Brand & media', privacy: 'Privacy', lions: 'About Lions', feedback: 'Website feedback' },
  footerClub: 'Club',
  footerJoin: 'Get involved',
  footerContact: 'Contact',
  footerCalendar: 'Events calendar (ICS)',
  footerFeedback: 'Suggest a website improvement',
  footerMember: 'Member of Lions Clubs International.',
  footerTm: 'Lions names and emblems are trademarks of Lions Clubs International.',
  demo: 'demo',
  demoData: 'demo data',
  demoExample: 'demo example',
  forMembers: 'members only',
  done: 'completed',
  allNews: 'All news',
  allProjects: 'All projects',
  allEvents: 'All events',
  allAlbums: 'All albums',
  allMembers: 'All members',
  moreNews: 'More news',
  otherProjects: 'Other projects',
  photos: 'photos',
  source: 'Source',
  sourceFb: 'club page on Facebook',
  sourceLi: 'club page on LinkedIn',
  supportProject: 'Support this project',
  helpProject: 'Want to help this project?',
  comments: {
    title: 'Comments', empty: 'No comments yet. Ask the first question.', guest: 'Signed-in users can comment.',
    label: 'Your comment', placeholder: 'What would you like to ask or add?', submit: 'Post comment',
    pending: 'Comment sent. It will appear after moderation.', published: 'Comment published.', moderation: 'pending moderation',
  },
  lang: { switchTo: 'Українська', short: 'UA', current: 'English' },
};

type Dict = typeof en;

const uk: Dict = {
  demoBanner: 'Демо-версія сайту. Контент умовний.',
  demoBannerLink: 'Увійти як редактор',
  demoBannerTail: 'щоб спробувати адмінку.',
  skip: 'Перейти до змісту',
  menu: 'Меню',
  signIn: 'Увійти',
  admin: 'Адмінка',
  account: 'Кабінет',
  support: 'Підтримати',
  join: 'Приєднатися',
  nav: { about: 'Про клуб', projects: 'Проєкти', news: 'Новини', events: 'Події', gallery: 'Галерея', members: 'Учасники', reviews: 'Відгуки', contacts: 'Контакти', brand: 'Бренд і матеріали', privacy: 'Конфіденційність', lions: 'Про Lions', feedback: 'Побажання до сайту' },
  footerClub: 'Клуб',
  footerJoin: 'Долучитися',
  footerContact: 'Зв’язок',
  footerCalendar: 'Календар подій (ICS)',
  footerFeedback: 'Запропонувати зміни до сайту',
  footerMember: 'Член Lions Clubs International.',
  footerTm: 'Назви та емблеми Lions є торговельними марками Lions Clubs International.',
  demo: 'демо',
  demoData: 'демо-дані',
  demoExample: 'демо-приклад',
  forMembers: 'для членів клубу',
  done: 'завершено',
  allNews: 'Усі новини',
  allProjects: 'Усі проєкти',
  allEvents: 'Усі події',
  allAlbums: 'Усі альбоми',
  allMembers: 'Усі учасники',
  moreNews: 'Ще новини',
  otherProjects: 'Інші проєкти',
  photos: 'фото',
  source: 'Джерело',
  sourceFb: 'сторінка клубу у Facebook',
  sourceLi: 'сторінка клубу в LinkedIn',
  supportProject: 'Підтримати проєкт',
  helpProject: 'Хочете допомогти цьому проєкту?',
  comments: {
    title: 'Коментарі', empty: 'Коментарів ще немає. Поставте перше запитання.', guest: 'Коментувати можуть авторизовані користувачі.',
    label: 'Ваш коментар', placeholder: 'Що хочете запитати чи додати?', submit: 'Надіслати коментар',
    pending: 'Коментар надіслано. Він з’явиться після модерації.', published: 'Коментар опубліковано.', moderation: 'на модерації',
  },
  lang: { switchTo: 'English', short: 'EN', current: 'Українська' },
};

const daUi: Dict = {
  demoBanner: 'Demoversion af hjemmesiden. Indholdet er kun et eksempel.',
  demoBannerLink: 'Log ind som redaktør',
  demoBannerTail: 'for at prøve administrationen.',
  skip: 'Gå til indhold',
  menu: 'Menu',
  signIn: 'Log ind',
  admin: 'Admin',
  account: 'Min konto',
  support: 'Donér',
  join: 'Bliv medlem',
  nav: { about: 'Om klubben', projects: 'Projekter', news: 'Nyheder', events: 'Arrangementer', gallery: 'Galleri', members: 'Medlemmer', reviews: 'Anmeldelser', contacts: 'Kontakt', brand: 'Brand og medier', privacy: 'Privatliv', lions: 'Om Lions', feedback: 'Feedback om hjemmesiden' },
  footerClub: 'Klubben',
  footerJoin: 'Vær med',
  footerContact: 'Kontakt',
  footerCalendar: 'Kalender over arrangementer (ICS)',
  footerFeedback: 'Foreslå en forbedring af hjemmesiden',
  footerMember: 'Medlem af Lions Clubs International.',
  footerTm: 'Lions-navne og -emblemer er varemærker tilhørende Lions Clubs International.',
  demo: 'demo',
  demoData: 'demodata',
  demoExample: 'demoeksempel',
  forMembers: 'kun for medlemmer',
  done: 'afsluttet',
  allNews: 'Alle nyheder',
  allProjects: 'Alle projekter',
  allEvents: 'Alle arrangementer',
  allAlbums: 'Alle album',
  allMembers: 'Alle medlemmer',
  moreNews: 'Flere nyheder',
  otherProjects: 'Andre projekter',
  photos: 'billeder',
  source: 'Kilde',
  sourceFb: 'klubbens side på Facebook',
  sourceLi: 'klubbens side på LinkedIn',
  supportProject: 'Støt dette projekt',
  helpProject: 'Vil du hjælpe dette projekt?',
  comments: {
    title: 'Kommentarer', empty: 'Ingen kommentarer endnu. Stil det første spørgsmål.', guest: 'Brugere, der er logget ind, kan kommentere.',
    label: 'Din kommentar', placeholder: 'Hvad vil du spørge om eller tilføje?', submit: 'Send kommentar',
    pending: 'Kommentaren er sendt. Den vises efter godkendelse.', published: 'Kommentaren er offentliggjort.', moderation: 'afventer godkendelse',
  },
  lang: { switchTo: 'Dansk', short: 'DA', current: 'Dansk' },
};

export const ui: Record<Lang, Dict> = { en, uk, da: daUi };
export const t = (lang: Lang) => ui[lang];

// Кількість фото: 1 photo / 5 photos; українською «фото» не змінюється
export const photoCount = (lang: Lang, n: number) =>
  lang === 'uk' ? `${n} фото` : lang === 'da' ? `${n} ${n === 1 ? 'billede' : 'billeder'}` : `${n} ${n === 1 ? 'photo' : 'photos'}`;

/** Назви мов для перемикача (порядок: EN, UA, DA) */
export const LANG_NAMES: Record<Lang, { short: string; name: string }> = {
  en: { short: 'EN', name: 'English' },
  uk: { short: 'UA', name: 'Українська' },
  da: { short: 'DA', name: 'Dansk' },
};

// Українська форма множини: 1 член, 2-4 члени, 5+ членів
export const ukPlural = (n: number, one: string, few: string, many: string) => {
  const d = n % 10, h = n % 100;
  if (d === 1 && h !== 11) return one;
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return few;
  return many;
};
