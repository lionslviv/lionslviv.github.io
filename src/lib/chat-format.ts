// Розбір відповіді помічника сайту на абзаци, списки і посилання без HTML.
// Віджет (src/scripts/chat.ts) будує з цього DOM лише через textContent і createElement,
// тож жоден текст моделі не потрапляє в innerHTML.
export type Inline = { text: string; href?: string };
export type Block = { type: 'p'; parts: Inline[] } | { type: 'ul'; items: Inline[][] };

// Дозволяємо лише https-посилання (і http для localhost під час розробки)
export function safeHref(raw: string, origin: string): string | null {
  try {
    const u = new URL(raw, origin);
    if (u.protocol === 'https:' || (u.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(u.hostname))) return u.toString();
  } catch { /* некоректна адреса */ }
  return null;
}

export function inline(line: string, origin: string): Inline[] {
  const out: Inline[] = [];
  const re = /\[([^\]\n]{1,200})\]\(([^)\s]{1,500})\)/g;
  let pos = 0;
  let m: RegExpExecArray | null;
  const text = (s: string) => { const t = s.replace(/\*\*|__|`/g, ''); if (t) out.push({ text: t }); };
  while ((m = re.exec(line))) {
    text(line.slice(pos, m.index));
    const href = safeHref(m[2], origin);
    const label = m[1].replace(/\*\*|__|`/g, '');
    out.push(href ? { text: label, href } : { text: label });
    pos = re.lastIndex;
  }
  text(line.slice(pos));
  return out;
}

export function parseAnswer(answer: string, origin: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of answer.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim().replace(/^#{1,6}\s+/, '');
    if (!line) { blocks.push({ type: 'p', parts: [] }); continue; }
    const item = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    const last = blocks[blocks.length - 1];
    if (item) {
      if (last?.type === 'ul') last.items.push(inline(item[1], origin));
      else blocks.push({ type: 'ul', items: [inline(item[1], origin)] });
    } else if (last?.type === 'p' && last.parts.length) {
      last.parts.push({ text: ' ' }, ...inline(line, origin));
    } else {
      blocks.push({ type: 'p', parts: inline(line, origin) });
    }
  }
  return blocks.filter((b) => (b.type === 'p' ? b.parts.length > 0 : b.items.length > 0));
}
