import type { Lang } from '../i18n-copy.ts';
import { copy } from '../i18n-copy.ts';
import type { Gpu } from '../types.ts';
import { comparePath, gpuPath } from '../lib/routes.ts';

export const SITE_NAME = 'GPU Compare';
export const DEFAULT_SITE_URL = 'https://gpuinside.com';
export const OG_IMAGE_PATH = '/og-image.png';

export type PageMeta = {
  title: string;
  description: string;
  canonical: string;
  enUrl: string;
  ruUrl: string;
  xDefaultUrl: string;
  image: string;
  imageAlt: string;
  locale: string;
  alternateLocale: string;
  robots?: string;
};

export function normalizeSiteUrl(value: string): string {
  return value.replace(/\/+$/, '');
}

export function absoluteUrl(siteUrl: string, path: string): string {
  const base = normalizeSiteUrl(siteUrl);
  return path.startsWith('http://') || path.startsWith('https://') ? path : `${base}${path}`;
}

function localizedUrl(siteUrl: string, path: string, lang: Lang): string {
  return lang === 'ru' ? `${absoluteUrl(siteUrl, path)}?lang=ru` : absoluteUrl(siteUrl, path);
}

function buildMeta(
  siteUrl: string,
  lang: Lang,
  options: { path: string; title: string; description: string; robots?: string },
): PageMeta {
  const enUrl = absoluteUrl(siteUrl, options.path);
  const ruUrl = `${enUrl}?lang=ru`;

  return {
    title: options.title,
    description: options.description,
    canonical: localizedUrl(siteUrl, options.path, lang),
    enUrl,
    ruUrl,
    xDefaultUrl: enUrl,
    image: absoluteUrl(siteUrl, OG_IMAGE_PATH),
    imageAlt: 'GPU Compare — GPU specification comparison',
    locale: lang === 'ru' ? 'ru_RU' : 'en_US',
    alternateLocale: lang === 'ru' ? 'en_US' : 'ru_RU',
    robots: options.robots,
  };
}

export function buildHomeMeta(lang: Lang, siteUrl: string): PageMeta {
  const c = copy[lang];
  return buildMeta(siteUrl, lang, {
    path: '/',
    title: c.app.titleCompare,
    description: c.meta.homeDescription,
  });
}

export function buildCatalogMeta(lang: Lang, siteUrl: string, count: number): PageMeta {
  const c = copy[lang];
  return buildMeta(siteUrl, lang, {
    path: '/catalog',
    title: c.app.titleCatalog,
    description: c.meta.catalogDescription(count),
  });
}

export function buildGpuMeta(gpu: Gpu, lang: Lang, siteUrl: string): PageMeta {
  const c = copy[lang];
  return buildMeta(siteUrl, lang, {
    path: gpuPath(gpu.id),
    title: c.meta.gpuTitle(gpu.brand, gpu.name),
    description: c.meta.gpuDescription(gpu),
  });
}

export function shortGpuNames(gpus: Gpu[], max = 3): string[] {
  if (gpus.length <= max) return gpus.map((gpu) => gpu.name);
  return [...gpus.slice(0, max).map((gpu) => gpu.name), `+${gpus.length - max}`];
}

export function buildCompareMeta(gpus: Gpu[], lang: Lang, siteUrl: string): PageMeta {
  const c = copy[lang];
  const names = shortGpuNames(gpus).join(' vs ');
  return buildMeta(siteUrl, lang, {
    path: comparePath(gpus.map((gpu) => gpu.id)),
    title: c.meta.compareTitle(names),
    description: c.meta.compareDescription(gpus.map((gpu) => gpu.name).join(', ')),
  });
}

export function buildNotFoundMeta(lang: Lang, siteUrl: string, path: string): PageMeta {
  const c = copy[lang];
  return buildMeta(siteUrl, lang, {
    path,
    title: c.app.titleNotFound,
    description: c.meta.notFoundDescription,
    robots: 'noindex, follow',
  });
}
