// Перевірка посилань зібраного сайту (dist/): внутрішні і зовнішні.
//   node scripts/check-links.mjs            внутрішні + зовнішні (потрібен інтернет)
//   node scripts/check-links.mjs --internal лише внутрішні (без мережі)
// Внутрішні: кожне href/src на сторінки сайту має вести на наявний файл, а якір #id на наявний id.
// Зовнішні: кожна адреса відкривається (GET з переходами), 4xx/5xx і помилки мережі вважаються поламаними.
// Деякі сайти не віддають сторінку роботам: Facebook (400) або захист від ботів (401, 403, 429, як у lionsclubs.org
// для серверів GitHub). Для них це лише попередження «перевірити вручну». Поламаним вважаємо 404, 410, 5xx і помилки мережі.
// Звіт у консоль і, в GitHub Actions, у підсумок запуску. Код виходу 1, якщо є поламані посилання.
import { readFileSync, existsSync, statSync, appendFileSync } from 'node:fs';
import { join, relative, posix } from 'node:path';
import { globSync } from 'node:fs';

const DIST = new URL('../dist/', import.meta.url).pathname;
const SITE = 'https://lions.lviv-international.com';
const internalOnly = process.argv.includes('--internal');
// Сайти, що відповідають роботам помилкою чи сторінкою входу, хоча в браузері працюють
const MANUAL = [/(^|\.)facebook\.com$/, /(^|\.)instagram\.com$/, /(^|\.)linkedin\.com$/];
// Службові адреси, які не є посиланнями для відвідувача
// (лічильник GoatCounter; кнопки «Додати в Google Calendar» і підписки, які ведуть на вхід у Google)
const SKIP = [/^https:\/\/gc\.zgo\.at\//, /^https:\/\/calendar\.google\.com\/calendar\//];
const BOT_BLOCK = new Set([401, 403, 429, 999]);

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const pages = globSync('**/*.html', { cwd: DIST });
const ids = new Map(); // файл -> Set(id)
const html = new Map();
for (const p of pages) {
  const h = readFileSync(join(DIST, p), 'utf8');
  html.set(p, h);
  ids.set(p, new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
}

// Шлях сайту -> файл у dist
function target(pathname) {
  const p = decodeURIComponent(pathname).replace(/^\/+/, '');
  const cands = p === '' ? ['index.html'] : p.endsWith('/') ? [p + 'index.html'] : [p, p + '/index.html', p + '.html'];
  return cands.find((c) => existsSync(join(DIST, c)) && statSync(join(DIST, c)).isFile()) ?? null;
}

const broken = [];
const external = new Map(); // url -> Set(сторінок)
let internalCount = 0;
for (const [page, h] of html) {
  const base = new URL('/' + page.replace(/index\.html$/, ''), SITE);
  for (const m of h.matchAll(/\s(?:href|src|srcset|action)="([^"]+)"/g)) {
    for (let raw of m[0].includes('srcset') ? m[1].split(',').map((x) => x.trim().split(/\s+/)[0]) : [m[1]]) {
      raw = decode(raw);
      if (!raw || /^(mailto:|tel:|data:|javascript:|blob:)/i.test(raw) || raw.includes('${')) continue;
      let u;
      try { u = new URL(raw, base); } catch { broken.push({ page, url: raw, why: 'некоректна адреса' }); continue; }
      if (u.origin !== SITE) {
        if (/^https?:$/.test(u.protocol) && !SKIP.some((r) => r.test(u.href))) {
          if (!external.has(u.href)) external.set(u.href, new Set());
          external.get(u.href).add(page);
        }
        continue;
      }
      internalCount++;
      const file = target(u.pathname);
      if (!file) { broken.push({ page, url: u.pathname + u.hash, why: 'немає сторінки чи файлу' }); continue; }
      const hash = decodeURIComponent(u.hash.slice(1));
      if (hash && file.endsWith('.html') && !ids.get(file)?.has(hash)) broken.push({ page, url: u.pathname + u.hash, why: `немає якоря #${hash}` });
    }
  }
}

const lines = [];
const out = (s = '') => { lines.push(s); console.log(s); };
out(`## Перевірка посилань`);
out(`Сторінок: ${pages.length}. Внутрішніх посилань: ${internalCount}. Зовнішніх адрес: ${external.size}.`);

const warn = [];
if (!internalOnly) {
  const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 lionslviv-link-check';
  async function check(url) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(25000), headers: { 'user-agent': UA, accept: 'text/html,application/pdf,*/*;q=0.8', 'accept-language': 'uk,en;q=0.8' } });
        await r.body?.cancel().catch(() => {});
        if (r.ok || attempt === 2) return { status: r.status, final: r.url };
      } catch (e) {
        if (attempt === 2) return { status: 0, final: '', error: String(e.cause?.code || e.name || e) };
      }
      await new Promise((ok) => setTimeout(ok, 1500));
    }
  }
  const results = [];
  const queue = [...external.keys()];
  await Promise.all(Array.from({ length: 6 }, async () => { for (let u; (u = queue.shift()); ) results.push({ url: u, ...(await check(u)) }); }));
  results.sort((a, b) => a.url.localeCompare(b.url));
  out('');
  out('| Стан | Адреса | Куди веде | Сторінок |');
  out('| --- | --- | --- | --- |');
  for (const r of results) {
    const host = new URL(r.url).hostname;
    const manual = MANUAL.some((re) => re.test(host)) || BOT_BLOCK.has(r.status);
    const ok = r.status >= 200 && r.status < 400;
    const moved = ok && r.final && r.final.replace(/\/$/, '') !== r.url.replace(/\/$/, '') ? r.final : '';
    const state = ok ? (moved ? 'переадресація' : 'ok') : manual ? 'вручну' : 'ПОЛАМАНЕ';
    out(`| ${state} ${r.status || r.error} | ${r.url} | ${moved} | ${external.get(r.url).size} |`);
    if (!ok && !manual) broken.push({ page: [...external.get(r.url)][0], url: r.url, why: `HTTP ${r.status || r.error}` });
    if (!ok && manual) warn.push(r.url);
  }
}

out('');
if (broken.length) {
  out(`### Поламані посилання: ${broken.length}`);
  for (const b of broken) out(`- ${b.url} (${b.why}) на ${b.page}`);
} else out('Поламаних посилань немає.');
if (warn.length) {
  out(`### Перевірити вручну в браузері: ${warn.length}`);
  out('Ці сайти не віддають сторінку програмам (Facebook або захист від ботів), тож автоматично їх не перевірити.');
  for (const w of warn) out(`- ${w}`);
}
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
process.exit(broken.length ? 1 : 0);
