// Edge Function `join-notify`: лист про нову заявку на вступ (форма «Send request» на /join).
// Логіка без залежностей від Deno, тестується в Node (tests/unit.test.mjs). Точка входу: index.ts.
//
// Потік: відвідувач надсилає форму → рядок у contact_requests (kind = 'join') → Database Webhook Supabase
// (INSERT на contact_requests, заголовок x-webhook-secret) → ця функція → Resend API → лист отримувачу.
// Заявки kind = 'contact' функція пропускає. Заявка лишається і в адмінці («Заявки»).
// Адреса отримувача, ключ Resend і секрет вебхука лише в секретах Supabase (репо публічне):
//   RESEND_API_KEY, JOIN_NOTIFY_TO (кілька адрес через кому), JOIN_NOTIFY_FROM, WEBHOOK_SECRET.
// Денна межа листів (JOIN_NOTIFY_DAILY, за замовчуванням 30 на таблицю за 24 години): масові заявки
// не вичерпають ліміт Resend; заявки понад межу лишаються лише в адмінці.
// Побажання до сайту (INSERT на site_feedback, другий вебхук) ідуть листом на FEEDBACK_NOTIFY_TO, якщо секрет задано.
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

export type FeedbackRecord = { kind: string; page: string; message: string; name: string; email: string; files: number; created_at?: string };

export function parseFeedback(body: unknown): FeedbackRecord | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  if (b.type !== 'INSERT' || b.table !== 'site_feedback') return null;
  const r = b.record as Record<string, unknown> | undefined;
  if (!r || typeof r !== 'object' || typeof r.message !== 'string') return null;
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  return { kind: str(r.kind) || 'other', page: str(r.page), message: r.message, name: str(r.name), email: str(r.email), files: Array.isArray(r.files) ? r.files.length : 0, created_at: str(r.created_at) || undefined };
}

const kyivTime = (iso?: string) => (iso ? new Date(iso).toLocaleString('en-GB', { timeZone: 'Europe/Kyiv', dateStyle: 'medium', timeStyle: 'short' }) : '');
const LIMIT_NOTE = 'Daily email limit reached: further entries today are listed only in the website admin.';

export function buildFeedbackEmail(r: FeedbackRecord, opts: { from: string; to: string[]; siteUrl: string; limitReached?: boolean }) {
  const name = oneLine(r.name) || 'a visitor';
  const kind = oneLine(r.kind, 20);
  const page = oneLine(r.page, 300);
  const when = kyivTime(r.created_at);
  const admin = `${opts.siteUrl.replace(/\/$/, '')}/admin/`;
  const lines = [
    'New website feedback, sent from the feedback form.',
    '',
    `Type: ${kind}`,
    `From: ${name}${r.email ? ` (${oneLine(r.email, 200)})` : ''}`,
    page ? `Page: ${page}` : '',
    when ? `Sent: ${when} (Kyiv time)` : '',
    r.files ? `Attached files: ${r.files} (open them in the admin)` : '',
    '',
    r.message,
    '',
    `Set the status and reply in the website admin (Feedback): ${admin}`,
    opts.limitReached ? LIMIT_NOTE : '',
  ].filter((l, i, a) => !(l === '' && (i === a.length - 1 || a[i - 1] === '')));
  const html = `<p>New website feedback, sent from the feedback form.</p>
<p><b>Type:</b> ${escHtml(kind)}<br><b>From:</b> ${escHtml(name)}${r.email ? ` (${escHtml(oneLine(r.email, 200))})` : ''}${page ? `<br><b>Page:</b> ${escHtml(page)}` : ''}${when ? `<br><b>Sent:</b> ${escHtml(when)} (Kyiv time)` : ''}${r.files ? `<br><b>Attached files:</b> ${r.files} (open them in the admin)` : ''}</p>
<p style="white-space:pre-wrap">${escHtml(r.message)}</p>
<p style="color:#555">Set the status and reply in the <a href="${escHtml(admin)}">website admin</a> (Feedback).${opts.limitReached ? ` ${LIMIT_NOTE}` : ''}</p>`;
  const msg: Record<string, unknown> = { from: opts.from, to: opts.to, subject: `Website feedback (${kind}): ${name}`, text: lines.join('\n'), html };
  if (isEmail(r.email)) msg.reply_to = r.email;
  return msg;
}

// Денна межа: скільки рядків з'явилося в таблиці за останні 24 години (разом із поточним).
// null, якщо порахувати не вдалося: тоді лист надсилаємо, бо заявка важливіша за межу.
export function dailyLimit(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 500 ? n : 30;
}
export async function countToday(deps: Deps, table: 'contact_requests' | 'site_feedback', now = Date.now()): Promise<number | null> {
  const url = deps.env('SUPABASE_URL');
  const key = deps.env('JOIN_DB_KEY') || deps.env('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return null;
  // Нові секретні ключі (sb_secret_...) не є JWT: їх передаємо лише в apikey
  const headers: Record<string, string> = { apikey: key, prefer: 'count=exact', range: '0-0' };
  if (!key.startsWith('sb_')) headers.authorization = `Bearer ${key}`;
  const since = new Date(now - 24 * 3600_000).toISOString();
  const filter = table === 'contact_requests' ? 'kind=eq.join&' : '';
  try {
    const r = await deps.fetch(`${url}/rest/v1/${table}?${filter}created_at=gte.${encodeURIComponent(since)}&select=id`, { headers, signal: AbortSignal.timeout(4000) });
    const m = /\/(\d+)$/.exec(r.headers.get('content-range') ?? '');
    if (!r.ok || !m) { deps.log?.('join-notify: count', table, r.status); return null; }
    return Number(m[1]);
  } catch (e) {
    deps.log?.('join-notify: count', table, String(e));
    return null;
  }
}

export function buildEmail(r: JoinRecord, opts: { from: string; to: string[]; siteUrl: string; limitReached?: boolean }) {
  const name = oneLine(r.name);
  const when = kyivTime(r.created_at);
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
    opts.limitReached ? LIMIT_NOTE : '',
  ].filter((l, i, a) => !(l === '' && (i === a.length - 1 || a[i - 1] === ''))).join('\n');
  const html = `<p>New request to join the club, sent from the website form.</p>
<p><b>Name:</b> ${escHtml(name)}<br><b>Email:</b> ${escHtml(r.email)}${when ? `<br><b>Sent:</b> ${escHtml(when)} (Kyiv time)` : ''}</p>
<p><b>About them and how they would like to help:</b></p>
<p style="white-space:pre-wrap">${escHtml(r.message)}</p>
<p style="color:#555">Reply to this email to answer ${escHtml(name)} directly. All requests are also listed in the <a href="${escHtml(admin)}">website admin</a> (Requests).${opts.limitReached ? ` ${LIMIT_NOTE}` : ''}</p>`;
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
  const fb = rec ? null : parseFeedback(body);
  if (!rec && !fb) return json(400, { error: 'payload' });
  if (rec && rec.kind !== 'join') return json(200, { skipped: 'not a join request' });
  const key = deps.env('RESEND_API_KEY');
  const from = deps.env('JOIN_NOTIFY_FROM');
  // Побажання без FEEDBACK_NOTIFY_TO не надсилаються: це необов'язкова частина.
  if (fb && !recipients(deps.env('FEEDBACK_NOTIFY_TO')).length) return json(200, { skipped: 'FEEDBACK_NOTIFY_TO is not set' });
  const to = recipients(deps.env(fb ? 'FEEDBACK_NOTIFY_TO' : 'JOIN_NOTIFY_TO'));
  if (!key || !to.length || !from) { log('join-notify: missing RESEND_API_KEY, JOIN_NOTIFY_TO or JOIN_NOTIFY_FROM'); return json(500, { error: 'config' }); }
  const limit = dailyLimit(deps.env('JOIN_NOTIFY_DAILY'));
  const n = await countToday(deps, fb ? 'site_feedback' : 'contact_requests');
  if (n !== null && n > limit) { log('join-notify: daily limit reached, email skipped'); return json(200, { skipped: 'daily limit' }); }
  const siteUrl = deps.env('SITE_URL') || 'https://lions.lviv-international.com';
  const opts = { from, to, siteUrl, limitReached: n !== null && n === limit };
  const res = await deps.fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify(fb ? buildFeedbackEmail(fb, opts) : buildEmail(rec!, opts)),
  });
  if (!res.ok) { log('join-notify: Resend error', res.status, (await res.text()).slice(0, 300)); return json(502, { error: 'send' }); }
  return json(200, { sent: true });
}
