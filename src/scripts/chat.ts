// Клієнтська частина помічника сайту (src/components/ChatWidget.astro).
// Запитання йдуть на Edge Function `chat`; ключ Claude API лише на сервері.
// Текст відповіді виводимо тільки через textContent і createElement (src/lib/chat-format.ts).
import { parseAnswer } from '../lib/chat-format';
import { ct, clang } from './i18n';

type Msg = { role: 'user' | 'assistant'; content: string };
type State = { messages: Msg[]; open: boolean };
const KEY = 'llp.chat';
const MAX_Q = 800;
const SEND = 8; // скільки останніх повідомлень надсилаємо (сервер теж обрізає)
const MAX_MSG = 2000; // ліміт довжини повідомлення в історії на сервері (LIMITS.message)

const load = (): State => {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (v && Array.isArray(v.messages)) return { messages: v.messages.slice(-30), open: !!v.open };
  } catch { /* недоступне сховище */ }
  return { messages: [], open: false };
};
const save = (s: State) => { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* */ } };

function bubble(role: Msg['role'] | 'wait' | 'err', content: string | Node): HTMLElement {
  const el = document.createElement('div');
  el.className = `chat-msg ${role === 'user' ? 'chat-user' : 'chat-bot'}${role === 'wait' ? ' chat-wait' : ''}${role === 'err' ? ' chat-err' : ''}`;
  if (typeof content !== 'string') { el.append(content); return el; }
  if (role !== 'assistant') { el.textContent = content; return el; }
  for (const b of parseAnswer(content, location.origin)) {
    const parts = b.type === 'p' ? [b.parts] : b.items;
    const box = document.createElement(b.type);
    for (const line of parts) {
      const host = b.type === 'ul' ? box.appendChild(document.createElement('li')) : box;
      for (const part of line) {
        if (!part.href) { host.append(part.text); continue; }
        const a = document.createElement('a');
        a.href = part.href;
        a.textContent = part.text;
        if (new URL(part.href).origin !== location.origin) { a.target = '_blank'; a.rel = 'noopener'; }
        host.append(a);
      }
    }
    el.append(box);
  }
  return el;
}

export function initChat() {
  const found = document.querySelector<HTMLElement>('[data-chat]');
  if (!found || found.dataset.ready) return;
  const root: HTMLElement = found;
  root.dataset.ready = '1';
  const T = ct().chat;
  const $ = <E extends Element>(sel: string) => root.querySelector(sel) as E;
  const fab = $<HTMLButtonElement>('[data-chat-open]');
  const panel = $<HTMLElement>('[data-chat-panel]');
  const log = $<HTMLElement>('[data-chat-log]');
  const form = $<HTMLFormElement>('[data-chat-form]');
  const input = $<HTMLTextAreaElement>('[data-chat-input]');
  const sendBtn = $<HTMLButtonElement>('[data-chat-send]');
  // Привітання і підказки зі статичного шаблону: копіюємо вузли, щоб перемальовувати журнал без innerHTML
  const greeting = [...log.childNodes].map((n) => n.cloneNode(true));
  let state = load();
  let busy = false;

  const scroll = () => { log.scrollTop = log.scrollHeight; };
  const fit = () => { input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 140)}px`; };
  const paint = () => {
    log.replaceChildren(...greeting.map((n) => n.cloneNode(true)));
    const chips = log.querySelector<HTMLElement>('[data-chat-suggest]');
    if (chips) chips.hidden = state.messages.length > 0;
    for (const m of state.messages) log.append(bubble(m.role, m.content));
    scroll();
  };
  const setOpen = (open: boolean, focus = true) => {
    state.open = open;
    save(state);
    panel.hidden = !open;
    fab.setAttribute('aria-expanded', String(open));
    if (open) { scroll(); if (focus) input.focus({ preventScroll: true }); }
    else if (focus) fab.focus();
  };

  function errorBubble(code: string) {
    if (code === 'rate_ip') return bubble('err', T.rateIp);
    if (code === 'rate_day') return bubble('err', T.rateDay);
    if (code === 'busy') return bubble('err', T.busy);
    const frag = document.createDocumentFragment();
    const a = document.createElement('a');
    a.href = root.dataset.contacts || '/contacts';
    a.textContent = T.contacts;
    frag.append(`${T.error} `, a);
    return bubble('err', frag);
  }

  async function ask(question: string) {
    const q = question.trim();
    if (busy) return;
    if (!q) { input.focus(); return; }
    if (q.length > MAX_Q) { log.append(bubble('err', T.tooLong(MAX_Q))); scroll(); return; }
    busy = true;
    sendBtn.disabled = true;
    state.messages.push({ role: 'user', content: q });
    save(state);
    input.value = '';
    fit();
    // Додаємо лише нове повідомлення, а не перемальовуємо журнал: інакше aria-live змушує
    // екранний диктор перечитувати всю розмову після кожного запитання
    const chips = log.querySelector<HTMLElement>('[data-chat-suggest]');
    if (chips) chips.hidden = true;
    // Старі повідомлення про помилку вже неактуальні: прибираємо, щоб не накопичувались
    log.querySelectorAll('.chat-err').forEach((el) => el.remove());
    const mine = bubble('user', q);
    log.append(mine);
    const wait = bubble('wait', T.thinking);
    log.append(wait);
    scroll();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 35_000);
    try {
      const r = await fetch(root.dataset.endpoint!, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ lang: clang(), page: location.pathname, messages: state.messages.slice(-SEND).map((m) => ({ role: m.role, content: m.content.slice(0, MAX_MSG) })) }),
        signal: ctrl.signal,
      });
      const data = await r.json().catch(() => ({}));
      wait.remove();
      if (r.ok && typeof data.answer === 'string') {
        state.messages.push({ role: 'assistant', content: data.answer });
        save(state);
        log.append(bubble('assistant', data.answer));
      } else {
        // Невдале запитання прибираємо з історії, щоб його можна було надіслати ще раз
        state.messages.pop();
        save(state);
        mine.remove(); // запитання повертається в поле: без цього після повторної відправки воно в журналі двічі
        input.value = q;
        fit();
        log.append(errorBubble(String(data.error || '')));
      }
    } catch {
      wait.remove();
      state.messages.pop();
      save(state);
      mine.remove();
      input.value = q;
      fit();
      log.append(errorBubble(''));
    } finally {
      clearTimeout(timer);
      busy = false;
      sendBtn.disabled = false;
      scroll();
    }
  }

  fab.addEventListener('click', () => setOpen(true));
  $<HTMLButtonElement>('[data-chat-close]').addEventListener('click', () => setOpen(false));
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  $<HTMLButtonElement>('[data-chat-reset]').addEventListener('click', () => { state = { messages: [], open: true }; save(state); paint(); input.focus(); });
  log.addEventListener('click', (e) => {
    const chip = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-q]');
    if (chip) ask(chip.dataset.q || '');
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });
  input.addEventListener('input', fit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(input.value); }
  });
  paint();
  // Відкрите вікно лишається відкритим після переходу на іншу сторінку (без перехоплення фокусу)
  if (state.open) setOpen(true, false);
}
