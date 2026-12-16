// Чисті функції без даних сайту, щоб їх можна було перевірити модульним тестом (tests/unit.test.mjs).
import type { Member } from '../data/content';
import type { L } from '../i18n';

export type Birthday = { slug: string; name: L; date: string }; // date: YYYY-MM-DD (Київ)

// 29 лютого в невисокосний рік показуємо 28 лютого, інакше дата '2027-02-29' стала б 1 березня
const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const birthdayIn = (y: number, md: string) => (md === '02-29' && !leap(y) ? '02-28' : md);

// Дні народження між місяцями fromKey і toKey (обидва 'YYYY-MM', включно).
export function birthdaysBetween(members: Member[], fromKey: string, toKey: string): Birthday[] {
  const fy = Number(fromKey.slice(0, 4));
  const ty = Number(toKey.slice(0, 4));
  const out: Birthday[] = [];
  for (const m of members) {
    if (!m.birthday) continue;
    for (let y = fy; y <= ty; y++) {
      const date = `${y}-${birthdayIn(y, m.birthday)}`;
      const key = date.slice(0, 7);
      if (key >= fromKey && key <= toKey) out.push({ slug: m.slug, name: m.name, date });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

// 'YYYY-MM' через n місяців
export function addMonths(key: string, n: number): string {
  const [y, m] = key.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}

