// Генерація iCalendar (RFC 5545) для кнопки "Додати в календар" і ICS-фіду.
export type IcsEvent = {
  uid: string;
  title: string;
  description?: string;
  location?: string;
  start: string; // ISO
  end: string; // ISO
  url?: string;
  allDay?: boolean; // відома лише дата
  yearly?: boolean; // повторюється щороку (дні народження)
};

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const day = (iso: string, plus = 0) => { const d = new Date(new Date(iso).toLocaleString('en-US', { timeZone: 'Europe/Kyiv' })); d.setDate(d.getDate() + plus); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
// Текст за RFC 5545: \, ; , і переноси рядків екрануються. CR теж, інакше "\r" з бази розірвав би рядок
// і дозволив дописати у фід власні поля чи події.
export const esc = (s = '') => s.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
// Рядки довші за 75 байтів переносимо (CRLF + пробіл), не розриваючи символи UTF-8.
export function fold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = '', size = 0, limit = 75;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > limit) { out.push(cur); cur = ''; size = 0; limit = 74; }
    cur += ch; size += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}
const safeUrl = (u: string) => (/^https?:\/\/[^\s]+$/.test(u) ? u : '');

export function icsEvent(e: IcsEvent): string {
  return [
    'BEGIN:VEVENT',
    // Суфікс UID не міняти навіть після перейменування клубу: за UID календарі впізнають подію,
    // тож інший суфікс продублював би всі події в тих, хто вже підписався.
    `UID:${e.uid.replace(/[^\w.-]/g, '-')}@lviv-international-lions`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    e.allDay ? `DTSTART;VALUE=DATE:${day(e.start)}` : `DTSTART:${stamp(e.start)}`,
    e.allDay ? `DTEND;VALUE=DATE:${day(e.start, 1)}` : `DTEND:${stamp(e.end)}`,
    e.yearly ? 'RRULE:FREQ=YEARLY' : '',
    `SUMMARY:${esc(e.title)}`,
    e.description ? `DESCRIPTION:${esc(e.description)}` : '',
    e.location ? `LOCATION:${esc(e.location)}` : '',
    e.url && safeUrl(e.url) ? `URL:${safeUrl(e.url)}` : '',
    'END:VEVENT',
  ].filter(Boolean).map(fold).join('\r\n');
}

// name: назва календаря (club.name). Модуль не імпортує дані сайту, щоб його можна було тестувати окремо.
export function icsCalendar(events: IcsEvent[], name: string): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${name.replace(/[^\p{L}\p{N} .-]/gu, '').trim() || 'Lions club'}//UK`,
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${esc(name)}`,
    'X-WR-TIMEZONE:Europe/Kyiv',
    ...events.map(icsEvent),
    'END:VCALENDAR',
  ].join('\r\n') + '\r\n';
}

export function googleCalendarUrl(e: IcsEvent): string {
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: e.allDay ? `${day(e.start)}/${day(e.start, 1)}` : `${stamp(e.start)}/${stamp(e.end)}`,
    details: e.description ?? '',
    location: e.location ?? '',
    ctz: 'Europe/Kyiv',
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
