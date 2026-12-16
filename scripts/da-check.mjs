// Покриття данської версії: після збірки порівнює тексти сторінок /da/ з англійськими
// і показує рядки, які на данській сторінці лишилися такими самими, як англійською (немає перекладу).
// Запуск: npm run build && npm run da:check  (з --json виводить список для словника src/i18n/da/).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = 'dist';
const SKIP = /^(admin|styleguide|og-card|404)/;
// Імена, назви і технічні рядки, які не перекладаються
const KEEP = /^(Lions|Lviv International Lions Club|Lions Clubs International|LinkedIn|Facebook|Instagram|Telegram|Email|E-mail|Google|GoatCounter|Claude|Anthropic|AI Leo|ICS|EN|UA|DA|English|Українська|Dansk|Leopolis|Menu|Admin|demo|Partner|[A-Z]{2,6}|[\d\s.,:+/–-]+)$/;

const files = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : e.name.endsWith('.html') ? [join(d, e.name)] : []));
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ');

function segments(html) {
  const out = new Set();
  const body = html.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '').replace(/<svg\b[\s\S]*?<\/svg>/gi, '');
  for (const m of body.matchAll(/\s(?:alt|aria-label|title|placeholder)="([^"]+)"/g)) out.add(decode(m[1]).trim());
  for (const m of body.matchAll(/<meta (?:name="description"|property="og:description") content="([^"]+)"/g)) out.add(decode(m[1]).trim());
  for (const m of body.matchAll(/<title>([^<]+)<\/title>/g)) out.add(decode(m[1]).split(' | ')[0].trim());
  for (const t of body.replace(/<[^>]+>/g, '\n').split('\n')) { const s = decode(t).replace(/\s+/g, ' ').trim(); if (s) out.add(s); }
  return out;
}

const missing = new Map();
for (const f of files(join(DIST, 'da'))) {
  const rel = relative(join(DIST, 'da'), f);
  if (SKIP.test(rel)) continue;
  const en = join(DIST, rel);
  if (!existsSync(en)) continue;
  const enSeg = segments(readFileSync(en, 'utf8'));
  for (const s of segments(readFileSync(f, 'utf8'))) {
    if (!enSeg.has(s) || !/[a-z]{3}/.test(s) || KEEP.test(s) || /^https?:|@/.test(s)) continue;
    if (!missing.has(s)) missing.set(s, new Set());
    missing.get(s).add('/da/' + rel.replace(/index\.html$/, ''));
  }
}
if (process.argv.includes('--json')) console.log(JSON.stringify([...missing.keys()], null, 1));
else {
  for (const [s, pages] of missing) console.log(`${s.slice(0, 140)}  [${[...pages].slice(0, 2).join(', ')}${pages.size > 2 ? ` +${pages.size - 2}` : ''}]`);
  console.log(`\nБез данського перекладу: ${missing.size} рядків.`);
}
