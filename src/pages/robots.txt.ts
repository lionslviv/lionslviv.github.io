import type { APIRoute } from 'astro';

// robots.txt з урахуванням домену і BASE_PATH (GitHub Pages або власний домен)
export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const hidden = ['/admin', '/account', '/login', '/news/post/$', '/news/post$', '/og-card'];
  // /news/post лише точно ($): без цього правило закрило б і новини, чия адреса починається з «post» (/news/postiina-...).
  const lines = ['User-agent: *', ...hidden.flatMap((p) => [`Disallow: ${base}${p}`, `Disallow: ${base}/uk${p}`, `Disallow: ${base}/da${p}`]), 'Allow: /', '', `Sitemap: ${new URL(`${base}/sitemap.xml`, site)}`];
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
