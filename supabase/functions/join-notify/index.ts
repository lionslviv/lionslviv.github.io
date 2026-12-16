// Supabase Edge Function `join-notify`: лист про нову заявку на вступ. Логіка в lib.ts, налаштування в docs/join-notify.md.
// Викликає Database Webhook (INSERT на contact_requests) із заголовком x-webhook-secret, тож перевірку JWT вимкнено:
// supabase functions deploy join-notify --no-verify-jwt
import { handle } from './lib.ts';

Deno.serve((req) => handle(req, { env: (k) => Deno.env.get(k), fetch, log: console.error }));
