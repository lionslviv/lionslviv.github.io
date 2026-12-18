// Розбиває текст біо на шматки, де задані фрази стають посиланнями (лише https).
export type BioLink = { text: string; href: string };
export type BioPart = { text: string; href?: string };

export function bioParts(bio: string, links: BioLink[] = []): BioPart[] {
  const ok = links.filter((l) => l.text && /^https:\/\//i.test(l.href));
  const parts: BioPart[] = [];
  let rest = bio;
  while (rest) {
    let best: { i: number; l: BioLink } | undefined;
    for (const l of ok) {
      const i = rest.indexOf(l.text);
      if (i >= 0 && (!best || i < best.i)) best = { i, l };
    }
    if (!best) { parts.push({ text: rest }); break; }
    if (best.i > 0) parts.push({ text: rest.slice(0, best.i) });
    parts.push({ text: best.l.text, href: best.l.href });
    rest = rest.slice(best.i + best.l.text.length);
  }
  return parts;
}
