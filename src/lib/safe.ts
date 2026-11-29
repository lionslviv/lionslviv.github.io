// Безпечні перетворення даних, які потрапляють у HTML чи адреси. Чисті функції без залежностей:
// їх перевіряє tests/unit.test.mjs.

// Адреса повернення після входу (?next=...): лише шлях цього сайту.
// Відкидаємо //host, /\host і керівні символи: браузер читає "\" як "/" і викидає табуляції,
// тож "/\evil.com" чи "/\t/evil.com" інакше перетворилися б на перехід на чужий сайт.
export function safeNext(raw: string | null | undefined, origin: string): string | null {
  if (!raw || raw.length > 500) return null;
  if (!/^\/(?![/\\])/.test(raw) || /[\u0000-\u001f\u007f\\]/.test(raw)) return null;
  try {
    const u = new URL(raw, origin);
    return u.origin === origin ? u.pathname + u.search + u.hash : null;
  } catch {
    return null;
  }
}

// JSON усередині <script type="application/ld+json">: "</script>" у назві новини чи події
// не має закрити тег. Екрануємо <, >, & і розділювачі рядків, JSON лишається тим самим.
export function jsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

// slug для адрес сторінок: малі латинські літери, цифри, дефіс (так само перевіряє база).
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,99}$/;
export const isSlug = (s: unknown): s is string => typeof s === 'string' && SLUG_RE.test(s);

// Блок коду markdown для тексту, який прийшов від відвідувача: огорожа довша за будь-яку
// послідовність ` у тексті, тож текст не може «вийти» з блоку.
export function fenced(text: string): string {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((m) => m.length));
  const fence = '`'.repeat(Math.max(3, longest + 1));
  return `${fence}text\n${text}\n${fence}`;
}
