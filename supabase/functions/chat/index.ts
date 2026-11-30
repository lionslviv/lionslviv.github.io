// Supabase Edge Function `chat`: помічник сайту на Claude API. Логіка в lib.ts.
// Розгортання і секрети: docs/chat-assistant.md. Публікувати з вимкненою перевіркою JWT
// (сайт використовує publishable key, який не є JWT): supabase functions deploy chat --no-verify-jwt
import { handle } from './lib.ts';

Deno.serve((req) => handle(req, { env: (k) => Deno.env.get(k), fetch, log: console.error }));
