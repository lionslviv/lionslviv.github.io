import type { APIRoute } from 'astro';
import { projects, members } from '../data/content';
import { news, events, albums, storyOf } from '../data/live';
import { withSlash, lastmod } from '../lib/seo';
import { showReviews } from '../data/site';

// Карта сайту для всіх мов з hreflang-альтернативами (EN основна, UK під /uk, DA під /da).
export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const paths = [
    '/', '/about', '/projects', '/news', '/events', '/gallery', '/members', '/support', '/join', ...(showReviews ? ['/reviews'] : []), '/contacts', '/privacy', '/brand', '/lions', '/feedback',
    ...projects.map((p) => `/projects/${p.slug}`),
    ...news.map((p) => `/news/${p.slug}`),
    ...events.filter((e) => e.visibility === 'public' && !e.generic).map((e) => `/events/${e.slug}`),
    ...albums.map((a) => `/gallery/${a.slug}`),
    ...members.filter((m) => m.real).map((m) => `/members/${m.slug}`),
  ];
  // lastmod лише там, де дата зміни справді відома (updated_at новин, альбомів і фото з бази).
  // Події й тексти в коді такої дати не мають: краще без lastmod, ніж з неправильною, бо інакше Google перестає їй вірити.
  const newsMod = lastmod(news.map((n) => n.updated));
  const albumMod = (a: (typeof albums)[number]) => lastmod([a.updated, storyOf(a.eventSlug)?.updated]);
  const albumsMod = lastmod(albums.map(albumMod));
  const mods = new Map<string, string | undefined>([
    ['/', lastmod([newsMod, albumsMod])], ['/news', newsMod], ['/gallery', albumsMod],
    ...news.map((n): [string, string | undefined] => [`/news/${n.slug}`, lastmod([n.updated])]),
    ...albums.map((a): [string, string | undefined] => [`/gallery/${a.slug}`, albumMod(a)]),
  ]);
  const mod = (p: string) => (mods.get(p) ? `<lastmod>${mods.get(p)}</lastmod>` : '');
  // Адреси зі скісною рискою в кінці, як канонічні на сторінках (без неї GitHub Pages відповідає 301)
  const abs = (p: string) => new URL(withSlash(`${base}${p}`), site).toString();
  const en = (p: string) => abs(p);
  const uk = (p: string) => abs(p === '/' ? '/uk' : `/uk${p}`);
  const da = (p: string) => abs(p === '/' ? '/da' : `/da${p}`);
  const alt = (p: string) => `<xhtml:link rel="alternate" hreflang="en" href="${en(p)}"/><xhtml:link rel="alternate" hreflang="uk" href="${uk(p)}"/><xhtml:link rel="alternate" hreflang="da" href="${da(p)}"/><xhtml:link rel="alternate" hreflang="x-default" href="${en(p)}"/>`;
  const urls = paths.flatMap((p) => [en(p), uk(p), da(p)].map((loc) => `<url><loc>${loc}</loc>${mod(p)}${alt(p)}</url>`)).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
