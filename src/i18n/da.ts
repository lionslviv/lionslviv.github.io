// Данська версія сайту (/da/). Словник: ключ = точний англійський текст, значення = данський переклад.
// Так тексти сторінок і дані з бази (новини, події) отримують данську без окремих полів:
// якщо англійський текст змінили, а переклад ще ні, показується англійська (нічого не ламається).
// Новий текст: додайте переклад у відповідний файл у src/i18n/da/. Перевірка покриття: npm run da:check (після збірки).
import { ui } from './da/ui.ts';
import { content } from './da/content.ts';
import { live } from './da/live.ts';

export const DA: Record<string, string> = { ...content, ...live, ...ui };

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
const DA_NORM = new Map(Object.entries(DA).map(([k, v]) => [norm(k), v]));

/** Данський переклад англійського тексту або сам текст, якщо перекладу немає */
export function daText(en: string): string {
  if (!en) return en;
  return DA[en] ?? DA_NORM.get(norm(en)) ?? en;
}
