// @ts-check
import { defineConfig } from 'astro/config';
import { existsSync, readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import { cspIntegration } from './scripts/csp.mjs';
import { chatKnowledgeIntegration } from './scripts/chat-knowledge.mjs';

// BASE_PATH: '/' локально і на власному домені,
// '/<repo>/' для GitHub Pages без власного домену (виставляє workflow).
const base = process.env.BASE_PATH || '/';
// Власний домен з public/CNAME має пріоритет: GitHub Pages сам переадресовує
// lionslviv.github.io на нього, тож канонічні адреси, sitemap, ICS і OG беремо звідси.
const cnameFile = new URL('./public/CNAME', import.meta.url);
const cname = existsSync(cnameFile) ? readFileSync(cnameFile, 'utf-8').trim() : '';
const site = cname ? `https://${cname}` : process.env.SITE_URL || 'https://lionslviv.github.io';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // cssTarget: перелік браузерів для мінімізатора CSS (Lightning CSS), той самий, що в Tailwind 4.
  // Без нього Astro збирає з target esnext, і мінімізатор зливає animation-timeline у скорочений запис animation,
  // який браузери відкидають (прокручувана анімація hero не працювала), а з пари backdrop-filter і
  // -webkit-backdrop-filter в одному правилі лишає одну властивість. Перевіряє tests/smoke.py.
  vite: {
    plugins: [tailwindcss()],
    build: { cssTarget: ['chrome111', 'firefox128', 'safari16.4', 'ios16.4'] },
  },
  // Content-Security-Policy тегом <meta> у кожну сторінку після збірки (scripts/csp.mjs);
  // база знань помічника сайту dist/chat-knowledge.json (scripts/chat-knowledge.mjs)
  integrations: [chatKnowledgeIntegration(), cspIntegration()],
});
