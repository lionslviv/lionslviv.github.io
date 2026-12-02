// Content-Security-Policy для статичного сайту на GitHub Pages (заголовків там задати не можна,
// тому політика йде тегом <meta> у кожну сторінку після збірки).
//
// Головне: script-src без 'unsafe-inline'. Якщо колись у шаблон чи innerHTML потрапить
// неекранований текст з бази (<img onerror=...>, <script>...), браузер його не виконає.
// Вбудовані скрипти Astro дозволені за хешем: хеші рахуються з готового dist/ на кожній збірці.
//
// Домени беруться з коду сайту (supabase-config.ts і site.ts), тож при зміні проєкту Supabase
// чи GoatCounter політика оновиться сама.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf-8');

function hosts() {
  const supabase = read('src/lib/supabase-config.ts').match(/SUPABASE_URL\s*=\s*'([^']+)'/)?.[1];
  const gc = read('src/data/site.ts').match(/goatcounter:\s*'([a-z0-9-]*)'/)?.[1];
  if (!supabase) throw new Error('[csp] не знайдено SUPABASE_URL у src/lib/supabase-config.ts');
  return { supabase: new URL(supabase).host, goatcounter: gc ? `${gc}.goatcounter.com` : '' };
}

const INLINE = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
const isData = (attrs) => /\btype\s*=\s*["']?application\/(ld\+)?json/i.test(attrs);

export function inlineHashes(html) {
  const out = new Set();
  for (const [, attrs, body] of html.matchAll(INLINE)) {
    if (/\bsrc\s*=/.test(attrs) || isData(attrs) || !body.trim()) continue;
    out.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
  }
  return out;
}

export function policy(hashes, h = hosts()) {
  const gc = h.goatcounter ? [`https://${h.goatcounter}`] : [];
  return [
    // Усе, що не назване нижче (шрифти, медіа, воркери, маніфест, prefetch), лише з самого сайту
    "default-src 'self'",
    `script-src 'self' https://gc.zgo.at ${[...hashes].sort().join(' ')}`.trim(),
    `connect-src 'self' https://${h.supabase} wss://${h.supabase} ${gc.join(' ')}`.trim(),
    // Фото зі сховища Supabase, обкладинки новин за зовнішнім посиланням, попередній перегляд файлів (blob:)
    "img-src 'self' data: blob: https:",
    // Вбудовані стилі потрібні Astro (атрибути style, анімації переходів); скриптів це не стосується
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-src 'none'",
  ].join('; ');
}

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    return d.isDirectory() ? htmlFiles(p) : d.name.endsWith('.html') ? [p] : [];
  });
}

export function cspIntegration() {
  return {
    name: 'lions-csp',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const files = htmlFiles(out);
        const pages = files.map((f) => [f, readFileSync(f, 'utf-8')]);
        // Одна політика для всіх сторінок: ClientRouter переходить між ними без перезавантаження.
        const hashes = new Set(pages.flatMap(([, html]) => [...inlineHashes(html)]));
        const meta = `<meta http-equiv="Content-Security-Policy" content="${policy(hashes)}">`;
        let n = 0;
        for (const [f, html] of pages) {
          if (html.includes('http-equiv="Content-Security-Policy"')) continue;
          const next = html.replace(/(<meta charset="utf-8"\s*\/?>)/i, `$1${meta}`);
          if (next !== html) { writeFileSync(f, next); n++; }
        }
        logger.info(`CSP: ${n} сторінок, вбудованих скриптів за хешем: ${hashes.size}`);
      },
    },
  };
}
