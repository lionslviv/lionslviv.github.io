// Збирання альбомів галереї: альбоми з коду + таблиця albums + схвалені фото з бази.
// Чиста функція без мережі, щоб її можна було перевірити модульним тестом (tests/unit.test.mjs).
import type { Album, Art } from '../data/content';
import type { L } from '../i18n';

export type DbAlbumRow = { slug: string; title_en: string; title_uk: string; album_date: string | null; event_slug: string | null; cover_path: string | null; updated_at?: string };
export type DbPhotoRow = { album_slug: string; storage_path: string; caption_en?: string | null; caption_uk?: string | null; created_at?: string };
type EventRef = { slug: string; title: L; start: string };

const both = (en: string | null | undefined, uk: string | null | undefined): L => ({ en: en || uk || '', uk: uk || en || '' });
const clean = (v: string | null | undefined) => (v ?? '').trim();

export function buildAlbums(o: {
  code: Album[];
  rows: DbAlbumRow[] | null;
  photos: DbPhotoRow[] | null;
  hidden?: string[]; // альбоми з коду, приховані в адмінці: анонім не бачить їхнього рядка в таблиці albums
  events: EventRef[];
  mediaUrl: (path: string) => string;
  warn?: (msg: string) => void;
}): { albums: Album[]; empty: { slug: string; title: L; date: string }[] } {
  const rows = o.rows ?? []; const photos = o.photos ?? [];
  const extra = (slug: string): Art[] => photos.filter((p) => p.album_slug === slug).map((p) => {
    const en = clean(p.caption_en); const uk = clean(p.caption_uk);
    return { seed: p.storage_path, motif: 'event', src: o.mediaUrl(p.storage_path), caption: en || uk ? both(en, uk) : undefined };
  });
  const hidden = new Set(o.hidden ?? []);
  const slugs = [...new Set([...o.code.map((a) => a.slug), ...rows.map((a) => a.slug), ...photos.map((p) => p.album_slug)])].filter((s) => !hidden.has(s));
  const albums: Album[] = []; const empty: { slug: string; title: L; date: string }[] = [];
  for (const slug of slugs) {
    const st = o.code.find((a) => a.slug === slug);
    const db = rows.find((a) => a.slug === slug);
    const ev = o.events.find((e) => e.slug === (db?.event_slug || st?.eventSlug || slug));
    // Назва, дата й обкладинка з бази мають пріоритет над кодом, далі назва й дата події
    const dbTitle = db && (clean(db.title_en) || clean(db.title_uk)) ? both(clean(db.title_en), clean(db.title_uk)) : undefined;
    const title = dbTitle ?? st?.title ?? ev?.title;
    const date = db?.album_date ?? st?.date ?? ev?.start.slice(0, 10);
    if (!title || !date) { o.warn?.(`альбом ${slug}: немає назви чи дати, задайте їх в адмінці (Альбоми)`); continue; }
    const list = [...(st?.photos ?? []), ...extra(slug)];
    if (!list.length) { empty.push({ slug, title, date }); continue; }
    // Обкладинка лише з фото цього альбому: якщо фото видалили, береться перше
    const cover = db?.cover_path ? list.find((p) => p.seed === db.cover_path || p.src === db.cover_path) : undefined;
    // Остання зміна альбому: рядок альбому в адмінці або найновіше фото з бази
    const updated = [db?.updated_at, ...photos.filter((p) => p.album_slug === slug).map((p) => p.created_at)].filter((d): d is string => !!d).sort().at(-1);
    albums.push({ slug, title, date, eventSlug: ev?.slug, photos: list, note: st?.note, cover, updated });
  }
  const byDate = <T extends { date: string }>(a: T, b: T) => b.date.localeCompare(a.date);
  return { albums: albums.sort(byDate), empty: empty.sort(byDate) };
}
