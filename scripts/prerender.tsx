import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import { Site } from '../src/App';
import { pages } from '../src/data/pages';
import { resourceStructuredData } from '../src/data/resourceSeo';

const template = await readFile('dist/index.html', 'utf8');
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.SITE_URL || (domain ? `https://${domain}` : '');
const origin = site && new URL(site).origin;
const links: string[] = [];

for (const [path, meta] of Object.entries(pages)) {
  const url = origin && new URL(path, origin).href;
  const title = `${meta.title} · ML Roadmap`;
  const description = meta.description.length > 170
    ? `${meta.description.slice(0, 165).replace(/\s+\S*$/, '')}…` : meta.description;
  const privatePage = path === '/inference/notebook';
  if (url && !privatePage) links.push(url);
  const head = renderToString(<>
    <title>{title}</title>
    <meta name="description" content={description} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:type" content="website" />
    {privatePage && <meta name="robots" content="noindex" />}
    {url && <link rel="canonical" href={url} />}
    {path === '/resources' && <script id="resource-structured-data" type="application/ld+json" dangerouslySetInnerHTML={{
      __html: JSON.stringify(resourceStructuredData(origin || '')).replace(/</g, '\\u003c'),
    }} />}
  </>);
  const body = renderToString(<StaticRouter location={path}><Site /></StaticRouter>);
  if (!body.includes('<h1')) throw new Error(`No heading for ${path}`);
  const html = template
    .replace(/<meta name="description"[^>]*>/, '')
    .replace(/<title>.*?<\/title>/, () => head)
    .replace('<div id="root"></div>', () => `<div id="root" data-route="${path}">${body}</div>`);
  const file = `dist${path === '/' ? '/index' : path}.html`;
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

if (origin) {
  await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${links.map(url => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>`);
  await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
}
console.log(`Rendered ${Object.keys(pages).length} routes${origin ? ' and generated sitemap.xml' : ''}.`);
