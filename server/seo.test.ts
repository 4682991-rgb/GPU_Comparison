// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.ts';
import { loadSeed } from './db.ts';
import { renderApp } from '../src/entry-server.tsx';

const SITE_URL = 'https://gpucompare.test';
const seed = loadSeed();

const TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <!--seo-->
    <title>Fallback</title>
    <!--/seo-->
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/assets/app.js"></script>
  </body>
</html>`;

let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp({
    serveStatic: true,
    indexHtml: TEMPLATE,
    renderApp,
    siteUrl: SITE_URL,
    googleVerification: 'test-verification-token',
  });
});

afterAll(async () => {
  await app.close();
});

const get = (url: string) => app.inject({ method: 'GET', url });

describe('SSR pages and SEO metadata', () => {
  it('server-renders a GPU page with metadata, hreflang, OG and Schema.org', async () => {
    const response = await get('/gpu/rtx-5090');
    expect(response.statusCode).toBe(200);
    const html = response.body;

    expect(html).toContain('<html lang="en">');
    expect(html).toContain('<title>NVIDIA RTX 5090 specs — GPU Compare</title>');
    expect(html).toContain(
      '<link rel="canonical" href="https://gpucompare.test/gpu/rtx-5090" />',
    );
    expect(html).toContain(
      '<link rel="alternate" hreflang="en" href="https://gpucompare.test/gpu/rtx-5090" />',
    );
    expect(html).toContain(
      '<link rel="alternate" hreflang="ru" href="https://gpucompare.test/gpu/rtx-5090?lang=ru" />',
    );
    expect(html).toContain(
      '<link rel="alternate" hreflang="x-default" href="https://gpucompare.test/gpu/rtx-5090" />',
    );
    expect(html).toContain(
      '<meta property="og:image" content="https://gpucompare.test/og-image.png" />',
    );
    expect(html).toContain('name="google-site-verification" content="test-verification-token"');
    expect(html).toContain('>RTX 5090</h1>');
    expect(html).toContain('1790 GB/s');
    expect(html).toContain('href="/compare/rtx-5090-vs-');

    const jsonLdMatch = /<script type="application\/ld\+json" nonce="[^"]+">([\s\S]*?)<\/script>/.exec(
      html,
    );
    expect(jsonLdMatch).toBeTruthy();
    const jsonLd = JSON.parse(jsonLdMatch![1]) as { '@graph': Array<{ '@type': string }> };
    expect(jsonLd['@graph'].map((item) => item['@type'])).toEqual(['Product', 'BreadcrumbList']);
  });

  it('renders the Russian variant with its own lang, canonical and copy', async () => {
    const response = await get('/gpu/rtx-5090?lang=ru');
    expect(response.statusCode).toBe(200);
    const html = response.body;

    expect(html).toContain('<html lang="ru">');
    expect(html).toContain('NVIDIA RTX 5090 — характеристики и параметры — GPU Compare');
    expect(html).toContain('https://gpucompare.test/gpu/rtx-5090?lang=ru');
    expect(html).toContain('Сравнить видеокарту');
    expect(html).toContain('Похожие видеокарты');
    expect(html).toContain('Архитектура');
  });

  it('server-renders a shared comparison page', async () => {
    const response = await get('/compare/rtx-4090-vs-rx-7900-xtx');
    expect(response.statusCode).toBe(200);
    const html = response.body;

    expect(html).toContain('<title>Compare RTX 4090 vs RX 7900 XTX — GPU Compare</title>');
    expect(html).toContain(
      '<link rel="canonical" href="https://gpucompare.test/compare/rtx-4090-vs-rx-7900-xtx" />',
    );
    expect(html).toContain('RTX 4090');
    expect(html).toContain('RX 7900 XTX');
    expect(html).toContain('Copy link');

    const jsonLdMatch = /<script type="application\/ld\+json" nonce="[^"]+">([\s\S]*?)<\/script>/.exec(
      html,
    );
    expect(jsonLdMatch).toBeTruthy();
    const jsonLd = JSON.parse(jsonLdMatch![1]) as { '@graph': Array<{ '@type': string }> };
    expect(jsonLd['@graph'].map((item) => item['@type'])).toEqual(['WebPage', 'BreadcrumbList']);
  });

  it('server-renders the catalog with links to GPU pages', async () => {
    const response = await get('/catalog');
    expect(response.statusCode).toBe(200);
    const html = response.body;

    expect(html).toContain('<title>GPU Database — GPU Compare</title>');
    expect(html).toContain('<link rel="canonical" href="https://gpucompare.test/catalog" />');
    expect((html.match(/href="\/gpu\//g) ?? []).length).toBe(60);
    expect(html).toContain('application/ld+json');
    expect(html).toContain('CollectionPage');
  });

  it('renders the home page with canonical, hreflang and WebSite JSON-LD', async () => {
    const response = await get('/');
    expect(response.statusCode).toBe(200);
    const html = response.body;

    expect(html).toContain('<title>GPU comparison — GPU Compare</title>');
    expect(html).toContain('<link rel="canonical" href="https://gpucompare.test/" />');
    expect(html).toContain('hreflang="ru" href="https://gpucompare.test/?lang=ru"');
    expect(html).toContain('"@type":"WebSite"');
  });

  it('redirects single-GPU compare URLs and /compare to canonical URLs', async () => {
    const single = await get('/compare/rtx-4090?lang=ru');
    expect(single.statusCode).toBe(301);
    expect(single.headers.location).toBe('/gpu/rtx-4090?lang=ru');

    const root = await get('/compare?lang=ru');
    expect(root.statusCode).toBe(301);
    expect(root.headers.location).toBe('/?lang=ru');
  });

  it('returns 404 with noindex for unknown GPU, comparison and page URLs', async () => {
    for (const url of [
      '/gpu/does-not-exist',
      '/compare/rtx-4090-vs-does-not-exist',
      '/compare/rtx-4090-vs-rtx-4090',
      '/compare/rtx-4090-vs-rtx-4080-vs-rtx-4070-ti-vs-rtx-4070-vs-rtx-4060-ti-vs-rtx-4060',
      '/missing-page',
    ]) {
      const response = await get(url);
      expect(response.statusCode, url).toBe(404);
      expect(response.headers['content-type'], url).toContain('text/html');
      expect(response.body, url).toContain('noindex, follow');
      expect(response.body, url).toContain('Page not found');
    }
  });

  it('keeps API 404 responses as JSON and missing assets as plain text', async () => {
    const api = await get('/api/missing');
    expect(api.statusCode).toBe(404);
    expect(api.json()).toEqual({ error: 'Not found' });

    const asset = await get('/assets/missing.js');
    expect(asset.statusCode).toBe(404);
    expect(asset.headers['content-type']).toContain('text/plain');
  });

  it('adds a CSP nonce matching the JSON-LD script in production', async () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const response = await get('/gpu/rtx-5090');
      const html = response.body;
      const nonce = /<script type="application\/ld\+json" nonce="([^"]+)">/.exec(html)?.[1];
      expect(nonce).toBeTruthy();
      const csp = String(response.headers['content-security-policy']);
      expect(csp).toContain(`'nonce-${nonce}'`);
      expect(csp).toContain("font-src 'self' data:");
    } finally {
      process.env.NODE_ENV = previous;
    }
  });

  it('serves a sitemap with every GPU and language alternates', async () => {
    const response = await get('/sitemap.xml');
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('application/xml');

    const xml = response.body;
    expect((xml.match(/<loc>/g) ?? []).length).toBe(seed.length + 2);
    expect(xml).toContain(`<loc>${SITE_URL}/</loc>`);
    expect(xml).toContain(`<loc>${SITE_URL}/catalog</loc>`);
    expect(xml).toContain(`<loc>${SITE_URL}/gpu/rtx-5090</loc>`);
    expect(xml).toContain(`<loc>${SITE_URL}/gpu/${seed[seed.length - 1].id}</loc>`);
    expect(xml).toContain(`hreflang="ru" href="${SITE_URL}/gpu/rtx-5090?lang=ru"`);
  });
});
