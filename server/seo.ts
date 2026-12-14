import type { FastifyRequest } from 'fastify';
import type { Lang } from '../src/i18n-copy.ts';
import { copy } from '../src/i18n-copy.ts';
import type { Gpu } from '../src/types.ts';
import { formatSpecValue, SPEC_FIELDS } from '../src/data/specs.ts';
import { absoluteUrl, normalizeSiteUrl, type PageMeta } from '../src/seo/meta.ts';
import { comparePath, gpuPath } from '../src/lib/routes.ts';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function detectLang(request: FastifyRequest): Lang {
  const query = request.query as { lang?: string } | undefined;
  if (query?.lang === 'ru' || query?.lang === 'en') return query.lang;

  const cookieHeader = request.headers.cookie ?? '';
  const cookie = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('gpu-compare-lang='));
  if (cookie) {
    const value = cookie.slice('gpu-compare-lang='.length);
    if (value === 'ru' || value === 'en') return value;
  }

  const accept = (request.headers['accept-language'] ?? '').split(',')[0]?.trim().toLowerCase() ?? '';
  return accept.startsWith('ru') ? 'ru' : 'en';
}

export function cspWithNonce(nonce: string): string {
  return `default-src 'self'; script-src 'self' 'nonce-${nonce}' https://stats.gpuinside.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' https://stats.gpuinside.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;
}

export function buildJsonLd(
  route:
    | { name: 'home' }
    | { name: 'catalog'; count: number }
    | { name: 'gpu'; gpu: Gpu }
    | { name: 'compare'; gpus: Gpu[] }
    | { name: 'notFound' },
  meta: PageMeta,
  lang: Lang,
  siteUrl: string,
): string | null {
  const c = copy[lang];
  const inLanguage = lang === 'ru' ? 'ru-RU' : 'en-US';
  const homeUrl = absoluteUrl(siteUrl, '/');
  const catalogUrl = absoluteUrl(siteUrl, '/catalog');

  const breadcrumb = (items: Array<{ name: string; url: string }>) => ({
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  });

  let data: Record<string, unknown> | null = null;

  switch (route.name) {
    case 'home':
      data = {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'GPU Compare',
        url: homeUrl,
        description: meta.description,
        inLanguage,
      };
      break;

    case 'catalog':
      data = {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: meta.title,
        description: meta.description,
        url: meta.canonical,
        inLanguage,
        isPartOf: { '@type': 'WebSite', name: 'GPU Compare', url: homeUrl },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: route.count,
          name: c.app.titleCatalog,
        },
      };
      break;

    case 'gpu': {
      const { gpu } = route;
      const properties = SPEC_FIELDS.flatMap((field) => {
        const raw = gpu.specs[field.key];
        if (raw === null || raw === undefined) return [];
        if (Array.isArray(raw) && raw.length === 0) return [];
        return [
          {
            '@type': 'PropertyValue',
            name: c.spec[field.key],
            value: formatSpecValue(field.key, raw, lang),
          },
        ];
      });

      data = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Product',
            name: gpu.fullName || `${gpu.brand} ${gpu.name}`,
            brand: { '@type': 'Brand', name: gpu.brand },
            category: c.catalog.categories[gpu.category],
            description: meta.description,
            url: meta.canonical,
            image: meta.image,
            additionalProperty: properties,
          },
          breadcrumb([
            { name: c.nav.compare, url: homeUrl },
            { name: c.nav.database, url: catalogUrl },
            { name: gpu.name, url: meta.canonical },
          ]),
        ],
      };
      break;
    }

    case 'compare': {
      const names = route.gpus.map((gpu) => gpu.name).join(' vs ');
      data = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: meta.title,
            description: meta.description,
            url: meta.canonical,
            inLanguage,
            isPartOf: { '@type': 'WebSite', name: 'GPU Compare', url: homeUrl },
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: route.gpus.length,
              itemListElement: route.gpus.map((gpu, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: gpu.fullName || `${gpu.brand} ${gpu.name}`,
                url: absoluteUrl(siteUrl, gpuPath(gpu.id)),
              })),
            },
          },
          breadcrumb([
            { name: c.nav.compare, url: homeUrl },
            {
              name: names,
              url: absoluteUrl(siteUrl, comparePath(route.gpus.map((gpu) => gpu.id))),
            },
          ]),
        ],
      };
      break;
    }

    case 'notFound':
      data = null;
      break;
  }

  if (!data) return null;
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function renderHeadTags(
  meta: PageMeta,
  options: { nonce: string; jsonLd: string | null; googleVerification?: string },
): string {
  const lines = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    meta.robots ? `<meta name="robots" content="${escapeHtml(meta.robots)}" />` : null,
    `<link rel="canonical" href="${escapeHtml(meta.canonical)}" />`,
    `<link rel="alternate" hreflang="en" href="${escapeHtml(meta.enUrl)}" />`,
    `<link rel="alternate" hreflang="ru" href="${escapeHtml(meta.ruUrl)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(meta.xDefaultUrl)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="GPU Compare" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.canonical)}" />`,
    `<meta property="og:image" content="${escapeHtml(meta.image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escapeHtml(meta.imageAlt)}" />`,
    `<meta property="og:locale" content="${escapeHtml(meta.locale)}" />`,
    `<meta property="og:locale:alternate" content="${escapeHtml(meta.alternateLocale)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(meta.image)}" />`,
    options.googleVerification
      ? `<meta name="google-site-verification" content="${escapeHtml(options.googleVerification)}" />`
      : null,
    options.jsonLd
      ? `<script type="application/ld+json" nonce="${escapeHtml(options.nonce)}">${options.jsonLd}</script>`
      : null,
  ].filter((line): line is string => line !== null);

  return lines.join('\n    ');
}

export function injectDocument(
  template: string,
  options: { lang: Lang; headHtml: string; bodyHtml: string },
): string {
  let html = template.replace(/<html[^>]*>/i, `<html lang="${options.lang}">`);

  if (/<!--seo-->[\s\S]*?<!--\/seo-->/.test(html)) {
    html = html.replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, () => `<!--seo-->\n    ${options.headHtml}\n    <!--/seo-->`);
  } else {
    html = html
      .replace(/<title>[\s\S]*?<\/title>/i, '')
      .replace(/<meta\s+name="description"[\s\S]*?>/gi, '')
      .replace(/<meta\s+name="robots"[\s\S]*?>/gi, '')
      .replace(/<meta\s+property="og:[^"]*"[\s\S]*?>/gi, '')
      .replace(/<meta\s+name="twitter:[^"]*"[\s\S]*?>/gi, '')
      .replace(/<link\s+rel="canonical"[\s\S]*?>/gi, '')
      .replace(/<link\s+rel="alternate"[\s\S]*?>/gi, '')
      .replace('</head>', () => `${options.headHtml}\n  </head>`);
  }

  html = html.replace(/<div id="root">\s*<\/div>/, () => `<div id="root">${options.bodyHtml}</div>`);
  return html;
}

export function buildSitemapXml(gpus: Gpu[], siteUrl: string): string {
  const base = normalizeSiteUrl(siteUrl);
  const urls = ['/', '/catalog', ...gpus.map((gpu) => gpuPath(gpu.id))];

  const entries = urls.map((path) => {
    const loc = absoluteUrl(base, path);
    const ru = `${loc}?lang=ru`;
    return [
      '  <url>',
      `    <loc>${escapeHtml(loc)}</loc>`,
      `    <xhtml:link rel="alternate" hreflang="en" href="${escapeHtml(loc)}" />`,
      `    <xhtml:link rel="alternate" hreflang="ru" href="${escapeHtml(ru)}" />`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeHtml(loc)}" />`,
      '  </url>',
    ].join('\n');
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');
}
