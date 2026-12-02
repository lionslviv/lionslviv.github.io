// Дані для статичних сторінок: під час збірки беремо новини, події і схвалені фото з Supabase
// і зливаємо зі статичними (база має пріоритет за slug). Якщо база недоступна, лишаються статичні.
// Сайт перезбирається автоматично (GitHub Actions за розкладом), тож зміни з адмінки потрапляють сюди.
import { SUPABASE_URL, SUPABASE_KEY, mediaUrl } from '../lib/supabase-config';
import { isSlug } from '../lib/safe';
import { news as staticNews, events as staticEvents, albums as staticAlbums, type Post, type Event, type Album, type Art } from './content';

// Деплой (REQUIRE_LIVE_DATA=1 у deploy-pages.yml) не публікує сайт на запасних даних: якщо база недоступна,
// збірка падає, а на GitHub Pages лишається попередня версія з актуальними новинами й подіями.
// Без цієї змінної (локальна розробка, CI) беремо статичні дані з коду.
const REQUIRE_LIVE = process.env.REQUIRE_LIVE_DATA === '1';

async function get<T>(path: string): Promise<T[] | null> {
  const table = path.split('?')[0];
  const tries = REQUIRE_LIVE ? 3 : 1;
  let last = '';
  for (let i = 1; i <= tries; i++) {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: { apikey: SUPABASE_KEY }, signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error(`${r.status}`);
      const data: unknown = await r.json();
      if (!Array.isArray(data)) throw new Error('unexpected response');
      return data as T[];
    } catch (e) {
      last = (e as Error).message;
      if (i < tries) await new Promise((res) => setTimeout(res, 2000 * i));
    }
  }
  if (REQUIRE_LIVE) throw new Error(`[live] Supabase недоступний для ${table} (${last}). Деплой зупинено, щоб не замінити дані з бази запасними; на сайті лишається попередня версія.`);
  console.warn(`[live] Supabase недоступний для ${table}: ${last}. Беремо статичні дані.`);
  return null;
}

type DbPost = { slug: string; title_en: string; title_uk: string; excerpt_en: string | null; excerpt_uk: string | null; body_en: string | null; body_uk: string | null; cover_url: string | null; published_at: string };
type DbEvent = { slug: string; title_en: string; title_uk: string; description_en: string | null; description_uk: string | null; starts_at: string; time_unknown: boolean; location_en: string | null; location_uk: string | null; visibility: 'public' | 'members' };
type DbPhoto = { album_slug: string; storage_path: string; created_at: string };

const both = (en: string | null, uk: string | null) => ({ en: en || uk || '', uk: uk || en || '' });
const paras = (t: string | null) => (t ?? '').split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
const coverSrc = (u: string | null) => (!u ? undefined : /^https?:/.test(u) ? u : u.startsWith('/') ? u : mediaUrl(u));

const [rawPosts, rawEvents, rawPhotos] = await Promise.all([
  get<DbPost>('posts?select=*&status=eq.published&order=published_at.desc'),
  get<DbEvent>('events?select=*&status=eq.published&visibility=eq.public&order=starts_at'),
  get<DbPhoto>('photos?select=album_slug,storage_path,created_at&status=eq.approved&order=created_at'),
]);

// slug стає адресою статичної сторінки: запис з некоректним slug пропускаємо, щоб він не зламав збірку
// (база з міграції 20261129000000 теж перевіряє формат). Фото лише з альбомів (albums/...).
const valid = <T extends { slug: string }>(list: T[] | null, what: string) => {
  if (!list) return null;
  const bad = list.filter((x) => !isSlug(x.slug));
  if (bad.length) console.warn(`[live] ${what}: пропущено записи з некоректним slug: ${bad.map((x) => JSON.stringify(x.slug)).join(', ')}`);
  return list.filter((x) => isSlug(x.slug));
};
const dbPosts = valid(rawPosts, 'новини');
const dbEvents = valid(rawEvents, 'події');
const dbPhotos = rawPhotos?.filter((p) => isSlug(p.album_slug) && p.storage_path.startsWith('albums/') && !p.storage_path.includes('..')) ?? null;

// ---------- новини ----------
function mapPost(p: DbPost): Post {
  const st = staticNews.find((s) => s.slug === p.slug);
  const src = coverSrc(p.cover_url);
  return {
    slug: p.slug,
    type: 'news',
    title: both(p.title_en, p.title_uk),
    excerpt: both(p.excerpt_en, p.excerpt_uk),
    date: p.published_at.slice(0, 10),
    cover: st && st.cover.src === src ? st.cover : { seed: p.slug, motif: 'event', src },
    tags: st?.tags ?? ['club'],
    body: { en: paras(p.body_en || p.body_uk), uk: paras(p.body_uk || p.body_en) },
    source: st?.source,
  };
}
export const news: Post[] = (dbPosts ? dbPosts.map(mapPost) : staticNews).sort((a, b) => b.date.localeCompare(a.date));

// ---------- події ----------
function mapEvent(e: DbEvent): Event {
  const st = staticEvents.find((s) => s.slug === e.slug);
  const end = new Date(new Date(e.starts_at).getTime() + 3 * 3600_000).toISOString();
  return {
    slug: e.slug,
    title: both(e.title_en, e.title_uk),
    start: e.starts_at,
    end,
    location: both(e.location_en, e.location_uk),
    visibility: e.visibility,
    regular: st?.regular,
    kind: st?.kind ?? (/new year|новоріч/i.test(e.title_en + e.title_uk) ? 'gala' : 'meeting'),
    description: both(e.description_en, e.description_uk),
    timeUnknown: e.time_unknown,
  };
}
// Події з бази замінюють статичні. Регулярні зустрічі з коду (regular) додаємо завжди;
// подія з бази з тим самим slug має пріоритет, тож редактор може уточнити окрему зустріч в адмінці.
// Події лише для членів клубу в статичний HTML не потрапляють: їх показує клієнтський скрипт після входу.
const fromDb = dbEvents?.map(mapEvent);
export const events: Event[] = (fromDb ? [...fromDb, ...staticEvents.filter((s) => s.regular && !fromDb.some((e) => e.slug === s.slug))] : staticEvents)
  .filter((e) => e.visibility === 'public')
  .sort((a, b) => a.start.localeCompare(b.start));

// ---------- альбоми: статичні + схвалені фото з бази ----------
const extra = (slug: string): Art[] => (dbPhotos ?? []).filter((p) => p.album_slug === slug).map((p) => ({ seed: p.storage_path, motif: 'event', src: mediaUrl(p.storage_path) }));
const albumList: Album[] = staticAlbums.map((a) => ({ ...a, photos: [...a.photos, ...extra(a.slug)] }));
// Фото до події без статичного альбому створюють новий альбом
for (const slug of new Set((dbPhotos ?? []).map((p) => p.album_slug))) {
  if (albumList.some((a) => a.slug === slug)) continue;
  const ev = events.find((e) => e.slug === slug);
  if (!ev) continue;
  albumList.push({ slug, title: ev.title, date: ev.start.slice(0, 10), eventSlug: slug, photos: extra(slug) });
}
export const albums: Album[] = albumList.sort((a, b) => b.date.localeCompare(a.date));
