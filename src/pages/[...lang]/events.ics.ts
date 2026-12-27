import type { APIRoute } from 'astro';
import { events } from '../../data/live';
import { icsCalendar, type IcsEvent } from '../../lib/ics';
import { members } from '../../data/content';
import { club } from '../../data/site';
import { langPaths, langOf, tr, pick } from '../../i18n';
export const getStaticPaths = langPaths;

// Публічний ICS-фід: тільки відкриті події і дні народження членів клубу. /events.ics англійською, /uk/events.ics українською, /da/events.ics данською.
export const GET: APIRoute = ({ site, params }) => {
  const lang = langOf(params.lang);
  const pre = `${import.meta.env.BASE_URL.replace(/\/$/, '')}${lang === 'en' ? '' : `/${lang}`}`;
  const body = icsCalendar(
    events.filter((e) => e.visibility === 'public').map((e): IcsEvent => ({
      uid: e.slug, title: tr(lang, e.title), start: e.start, end: e.end, location: tr(lang, e.location), description: tr(lang, e.description), allDay: e.timeUnknown,
      url: new URL(`${pre}/events/${e.slug}/`, site).toString(),
    })).concat(
      // Дні народження членів клубу: щорічні події на весь день, без року народження
      members.filter((m) => m.birthday).map((m): IcsEvent => ({
        uid: `birthday-${m.slug}`,
        title: `${pick(lang, 'Birthday', 'День народження', 'Fødselsdag')}: ${tr(lang, m.name)}`,
        // 2024 високосний: 29 лютого лишається датою, а RRULE за RFC 5545 повторює її лише у високосні роки
        start: `2024-${m.birthday}T12:00:00+02:00`, end: `2024-${m.birthday}T12:00:00+02:00`,
        allDay: true, yearly: true,
        url: new URL(`${pre}/members/${m.slug}/`, site).toString(),
      })),
    ),
    club.name,
  );
  return new Response(body, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
};
