// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { cspIntegration } from './scripts/csp.mjs';
import { chatKnowledgeIntegration } from './scripts/chat-knowledge.mjs';

// BASE_PATH: '/' локально і на власному домені,
// '/<repo>/' для GitHub Pages без власного домену (виставляє workflow).
const base = process.env.BASE_PATH || '/';
const site = process.env.SITE_URL || 'https://lionslviv.github.io';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  vite: { plugins: [tailwindcss()] },
  // Content-Security-Policy тегом <meta> у кожну сторінку після збірки (scripts/csp.mjs);
  // база знань помічника сайту dist/chat-knowledge.json (scripts/chat-knowledge.mjs)
  integrations: [chatKnowledgeIntegration(), cspIntegration()],
});
