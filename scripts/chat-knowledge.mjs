// База знань помічника сайту: після збірки збирає текст усіх публічних сторінок з dist/
// у dist/chat-knowledge.json. Edge Function `chat` (supabase/functions/chat) читає цей файл
// із сайту і передає моделі як єдине джерело відповідей.
//
// Беремо лише те, що вже опубліковано у статичному HTML: події «лише для членів клубу»,
// контакти членів, кабінет і адмінка сюди не потрапляють (їх показує скрипт після входу).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Службові сторінки і технічні файли, яких у базі знань не має бути.
const SKIP = /^((?:uk|da)\/)?(admin|account|login|news\/post|og-card|404)(\/|\.html$)|^404\.html$/;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', mdash: '-', ndash: '-' };
export const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });

// Прибирає елементи (разом із вкладеними), чий відкривальний тег підходить під test.
export function dropElements(html, test) {
  const open = /<([a-z][a-z0-9-]*)\b[^>]*>/gi;
  let out = '';
  let pos = 0;
  let m;
  while ((m = open.exec(html))) {
    if (!test(m[0])) continue;
    const tag = m[1].toLowerCase();
    if (/\/>$/.test(m[0]) || /^(img|br|hr|input|meta|link|source)$/.test(tag)) {
      out += html.slice(pos, m.index);
      pos = open.lastIndex;
      continue;
    }
    // Шукаємо парний закривальний тег з урахуванням вкладених однойменних
    const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
    re.lastIndex = open.lastIndex;
    let depth = 1;
    let t;
    while (depth && (t = re.exec(html))) depth += t[1] ? -1 : /\/>$/.test(t[0]) ? 0 : 1;
    const end = depth ? html.length : re.lastIndex;
    out += html.slice(pos, m.index);
    pos = end;
    open.lastIndex = end;
  }
  return out + html.slice(pos);
}

const HIDDEN = (tag) => /\s(hidden|aria-hidden="true"|data-pane="cal"|data-skip-knowledge)(\s|=|>|\/)/i.test(tag);

export function htmlToText(html, siteUrl) {
  let h = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|svg|template|noscript|iframe|button|select|textarea|form)\b[\s\S]*?<\/\1>/gi, ' ');
  h = dropElements(h, HIDDEN);
  // Посилання: текст + адреса, щоб модель могла дати відвідувачу точне посилання
  h = h.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (_, attrs, inner) => {
    const text = inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const href = decode(attrs.match(/\bhref="([^"]*)"/i)?.[1] ?? '');
    if (!text) return ' ';
    if (!href || href.startsWith('#') || /^(javascript|data):/i.test(href)) return ` ${text} `;
    // mailto/tel: адреса вже в тексті; «додати в календар» лише шум
    if (/^(mailto|tel|webcal):/i.test(href) || /calendar\.google\.com/i.test(href)) return ` ${text} `;
    let abs = href;
    try { abs = new URL(href, siteUrl).toString(); } catch { return ` ${text} `; }
    return decode(text) === abs ? ` ${abs} ` : ` ${text} (${abs}) `;
  });
  h = h
    .replace(/<h[1-6]\b[^>]*>/gi, '\n\n## ')
    .replace(/<\/h[1-6]>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '\n- ')
    .replace(/<(br|hr)\b[^>]*>/gi, '\n')
    .replace(/<\/?(p|div|section|article|header|footer|ul|ol|li|dl|dt|dd|tr|table|figure|figcaption|blockquote|nav|aside|main|details|summary)\b[^>]*>/gi, '\n')
    .replace(/<\/?(td|th)\b[^>]*>/gi, ' | ')
    .replace(/<[^>]+>/g, ' ');
  const lines = decode(h)
    .split('\n')
    .map((l) => l.replace(/[ \t ]+/g, ' ').replace(/\s+([,.:;!?)])(?=\s|$)/g, '$1').replace(/\(\s+/g, '(').trim())
    .filter((l) => l && l !== '-' && l !== '##');
  // Підряд однакові рядки (дублікати мобільної і десктопної верстки) лишаємо один раз
  const out = [];
  for (const l of lines) if (out[out.length - 1] !== l) out.push(l);
  return out.join('\n').replace(/[—–]/g, '-');
}

export function pageFromHtml(html, path, siteUrl, siteName) {
  // Сторінки, закриті від пошуковиків (noindex), помічник теж не пропонує: наприклад, прихована сторінка «Відгуки» (showReviews).
  // «noindex, follow» мають публічні сторінки-дублікати (шаблонні регулярні зустрічі): їх помічник знає.
  if (/<meta\s+name="robots"\s+content="noindex"/i.test(html)) return null;
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
  if (!main) return null;
  const title = decode(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '').replace(` | ${siteName}`, '').trim();
  const lang = path.replace(/^\/+/, '').match(/^(uk|da)(?:\/|$)/)?.[1] ?? 'en';
  const url = new URL(path, siteUrl).toString();
  const text = htmlToText(main, siteUrl);
  return text ? { url, lang, title, text } : null;
}

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    return d.isDirectory() ? htmlFiles(p) : d.name.endsWith('.html') ? [p] : [];
  });
}

const ORDER = ['', 'about', 'events', 'news', 'members', 'join', 'support', 'contacts', 'projects', 'lions', 'gallery', 'reviews'];
const rank = (url) => {
  const p = new URL(url).pathname.replace(/^\/((?:uk|da)\/)?/, '').split('/')[0];
  const i = ORDER.indexOf(p);
  return i === -1 ? ORDER.length : i;
};

export function buildKnowledge(outDir, { site, base = '/', name, email }) {
  const root = new URL(base, site).toString();
  const pages = htmlFiles(outDir)
    .map((f) => {
      const rel = relative(outDir, f).split(sep).join('/');
      if (SKIP.test(rel)) return null;
      const path = rel.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '/');
      return pageFromHtml(readFileSync(f, 'utf-8'), path, root, name);
    })
    .filter(Boolean)
    .sort((a, b) => rank(a.url) - rank(b.url) || a.url.length - b.url.length || a.url.localeCompare(b.url));
  // Сторінки, що відрізняються лише датами й адресою (регулярні зустрічі), лишаємо один раз:
  // дати й посилання на кожну є в загальному розкладі /events/
  const seen = new Set();
  const unique = pages.filter((p) => {
    const key = `${p.lang}|${p.text.replace(/https?:\/\/\S+/g, '').split('\n').filter((l) => !/\d/.test(l)).join('\n')}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { site: { name, url: root, email }, built: new Date().toISOString(), pages: unique };
}

export function chatKnowledgeIntegration() {
  let cfg;
  return {
    name: 'lions-chat-knowledge',
    hooks: {
      'astro:config:done': ({ config }) => { cfg = config; },
      'astro:build:done': async ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        // Назва й email клубу з коду сайту (як у scripts/csp.mjs: без імпорту .ts у конфігурації)
        const src = readFileSync(fileURLToPath(new URL('../src/data/site.ts', import.meta.url)), 'utf-8');
        const name = src.match(/\bname:\s*'([^']+)'/)?.[1] ?? 'Lions club';
        const email = src.match(/\bemail:\s*'([^']+)'/)?.[1];
        const k = buildKnowledge(out, { site: cfg.site ?? 'https://lions.lviv-international.com', base: cfg.base, name, email });
        const json = JSON.stringify(k);
        writeFileSync(join(out, 'chat-knowledge.json'), json);
        const chars = (lang) => k.pages.filter((p) => p.lang === lang).reduce((n, p) => n + p.text.length, 0);
        logger.info(`База знань чату: ${k.pages.length} сторінок, EN ${chars('en')}, UA ${chars('uk')} і DA ${chars('da')} символів`);
      },
    },
  };
}
