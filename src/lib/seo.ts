// Допоміжні функції для SEO: опис сторінки і канонічні адреси.

/** Обрізає текст до max символів по межі слова і додає «…». Markdown-позначки й зайві пробіли прибирає. */
export function clipText(text: string, max = 160): string {
  const clean = text.replace(/[#>*_`]+/g, '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:!?-]+$/, '')}…`;
}

/** Додає скісну риску в кінці шляху сторінки (/uk → /uk/), щоб адреса не переадресовувалась. Файли (.xml, .ics) не чіпає. */
export function withSlash(path: string): string {
  const i = path.search(/[?#]/);
  const p = i < 0 ? path : path.slice(0, i);
  const rest = i < 0 ? '' : path.slice(i);
  if (p.endsWith('/') || /\.[a-z0-9]+$/i.test(p)) return path;
  return `${p}/${rest}`;
}

/** Найновіша з відомих дат для <lastmod> у sitemap (UTC, без часток секунди). Порожні й некоректні дати пропускає. */
export function lastmod(dates: (string | undefined)[]): string | undefined {
  const ms = dates.map((d) => (d ? Date.parse(d) : NaN)).filter(Number.isFinite);
  return ms.length ? new Date(Math.max(...ms)).toISOString().replace(/\.\d+Z$/, 'Z') : undefined;
}
