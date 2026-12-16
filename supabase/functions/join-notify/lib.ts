// Edge Function `join-notify`: лист про нову заявку на вступ (форма «Send request» на /join).
// Логіка без залежностей від Deno, тестується в Node (tests/unit.test.mjs). Точка входу: index.ts.
//
// Потік: відвідувач надсилає форму → рядок у contact_requests (kind = 'join') → Database Webhook Supabase
// (INSERT на contact_requests, заголовок x-webhook-secret) → ця функція → Resend API → лист отримувачу.
// Заявки kind = 'contact' функція пропускає. Заявка лишається і в адмінці («Заявки»).
// Адреса отримувача, ключ Resend і секрет вебхука лише в секретах Supabase (репо публічне):
//   RESEND_API_KEY, JOIN_NOTIFY_TO (кілька адрес через кому), JOIN_NOTIFY_FROM, WEBHOOK_SECRET.
// Налаштування: docs/join-notify.md.

export type Deps = {
  env: (key: string) => string | undefined;
  fetch: typeof fetch;
  log?: (...args: unknown[]) => void;
};

export type JoinRecord = { id?: string; kind: string; name: string; email: string; message: string; created_at?: string };

const EMAIL_RE = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/;
export const isEmail = (v: unknown): v is string => typeof v === 'string' && v.length <= 200 && EMAIL_RE.test(v);

// Порівняння секрету без витоку часу.
export function safeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export function escHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

// Тема листа: один рядок, без керівних символів.
export const oneLine = (s: string, max = 120) => s.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

export function recipients(raw: string | undefined): string[] {
  return (raw ?? '').split(',').map((s) => s.trim()).filter(isEmail);
}

// Payload вебхука Supabase: { type: 'INSERT', table: 'contact_requests', schema: 'public', record: {...} }.
export function parsePayload(body: unknown): JoinRecord | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  if (b.type !== 'INSERT' || b.table !== 'contact_requests') return null;
  const r = b.record as Record<string, unknown> | undefined;
  if (!r || typeof r !== 'object') return null;
  if (typeof r.kind !== 'string' || typeof r.name !== 'string' || typeof r.email !== 'string' || typeof r.message !== 'string') return null;
  return { id: typeof r.id === 'string' ? r.id : undefined, kind: r.kind, name: r.name, email: r.email, message: r.message, created_at: typeof r.created_at === 'string' ? r.created_at : undefined };
}

export function buildEmail(r: JoinRecord, opts: { from: string; to: string[]; siteUrl: string }) {
  const name = oneLine(r.name);
  const when = r.created_at ? new Date(r.created_at).toLocaleString('en-GB', { timeZone: 'Europe/Kyiv', dateStyle: 'medium', timeStyle: 'short' }) : '';
  const admin = `${opts.siteUrl.replace(/\/$/, '')}/admin/`;
  const text = [
    'New request to join the club, sent from the website form.',
    '',
    `Name: ${name}`,
    `Email: ${r.email}`,
    when ? `Sent: ${when} (Kyiv time)` : '',
    '',
    'About them and how they would like to help:',
    r.message,
    '',
    `Reply to this email to answer ${name} directly. All requests are also listed in the website admin (Requests): ${admin}`,
  ].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
  const html = `<p>New request to join the club, sent from the website form.</p>
<p><b>Name:</b> ${escHtml(name)}<br><b>Email:</b> ${escHtml(r.email)}${when ? `<br><b>Sent:</b> ${escHtml(when)} (Kyiv time)` : ''}</p>
<p><b>About them and how they would like to help:</b></p>
<p style="white-space:pre-wrap">${escHtml(r.message)}</p>
<p style="color:#555">Reply to this email to answer ${escHtml(name)} directly. All requests are also listed in the <a href="${escHtml(admin)}">website admin</a> (Requests).</p>`;
  const msg: Record<string, unknown> = { from: opts.from, to: opts.to, subject: `New membership request: ${name}`, text, html };
  if (isEmail(r.email)) msg.reply_to = r.email;
  return msg;
}

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export async function handle(req: Request, deps: Deps): Promise<Response> {
  const log = deps.log ?? (() => {});
  if (req.method !== 'POST') return json(405, { error: 'method' });
  const secret = deps.env('WEBHOOK_SECRET') ?? '';
  if (!safeEqual(req.headers.get('x-webhook-secret') ?? '', secret)) return json(401, { error: 'unauthorized' });
  let body: unknown;
  try { body = JSON.parse(await req.text()); } catch { return json(400, { error: 'json' }); }
  const rec = parsePayload(body);
  if (!rec) return json(400, { error: 'payload' });
  if (rec.kind !== 'join') return json(200, { skipped: 'not a join request' });
  const key = deps.env('RESEND_API_KEY');
  const to = recipients(deps.env('JOIN_NOTIFY_TO'));
  const from = deps.env('JOIN_NOTIFY_FROM');
  if (!key || !to.length || !from) { log('join-notify: missing RESEND_API_KEY, JOIN_NOTIFY_TO or JOIN_NOTIFY_FROM'); return json(500, { error: 'config' }); }
  const siteUrl = deps.env('SITE_URL') || 'https://lions.lviv-international.com';
  const res = await deps.fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify(buildEmail(rec, { from, to, siteUrl })),
  });
  if (!res.ok) { log('join-notify: Resend error', res.status, (await res.text()).slice(0, 300)); return json(502, { error: 'send' }); }
  return json(200, { sent: true });
}
