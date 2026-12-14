import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { DatabaseSync, SQLOutputValue } from 'node:sqlite';
import { rowToGpu } from './db.ts';
import {
  buildJsonLd,
  buildSitemapXml,
  cspWithNonce,
  detectLang,
  injectDocument,
  renderHeadTags,
} from './seo.ts';
import type { Lang } from '../src/i18n-copy.ts';
import {
  buildCatalogMeta,
  buildCompareMeta,
  buildGpuMeta,
  buildHomeMeta,
  buildNotFoundMeta,
  normalizeSiteUrl,
  type PageMeta,
} from '../src/seo/meta.ts';
import { parseRoute } from '../src/lib/routes.ts';
import type { RenderApp } from '../src/ssr.ts';
import type { Gpu } from '../src/types.ts';

const ALL_GPUS_ORDER = "CASE brand WHEN 'NVIDIA' THEN 0 WHEN 'AMD' THEN 1 ELSE 2 END ASC, fp32 DESC, name ASC";
const CATALOG_INITIAL_ORDER =
  "vram DESC, CASE brand WHEN 'NVIDIA' THEN 0 WHEN 'AMD' THEN 1 ELSE 2 END ASC, fp32 DESC, name ASC";
const CATALOG_INITIAL_LIMIT = 60;

export type SeoRouteOptions = {
  db: DatabaseSync;
  distDir: string;
  indexHtml?: string;
  renderApp?: RenderApp;
  siteUrl: string;
  googleVerification?: string;
};

type PageRoute =
  | { name: 'home'; gpus: Gpu[]; meta: PageMeta; jsonLd: string | null }
  | { name: 'catalog'; gpus: Gpu[]; initialItems: Gpu[]; meta: PageMeta; jsonLd: string | null }
  | { name: 'gpu'; gpus: Gpu[]; gpu: Gpu; meta: PageMeta; jsonLd: string | null }
  | { name: 'compare'; gpus: Gpu[]; compareGpus: Gpu[]; meta: PageMeta; jsonLd: string | null }
  | { name: 'notFound'; gpus: Gpu[]; meta: PageMeta; jsonLd: null };

export function registerSeoRoutes(app: FastifyInstance, options: SeoRouteOptions): void {
  const siteUrl = normalizeSiteUrl(options.siteUrl);
  let cachedRenderer: RenderApp | null = options.renderApp ?? null;

  const loadGpus = (): Gpu[] =>
    (
      options.db.prepare(`SELECT * FROM gpus ORDER BY ${ALL_GPUS_ORDER}`).all() as Array<
        Record<string, SQLOutputValue>
      >
    ).map((row) => rowToGpu(row));

  const loadCatalogInitial = (): { items: Gpu[]; total: number } => {
    const rows = options.db
      .prepare(`SELECT * FROM gpus ORDER BY ${CATALOG_INITIAL_ORDER} LIMIT ?`)
      .all(CATALOG_INITIAL_LIMIT) as Array<Record<string, SQLOutputValue>>;
    const countRow = options.db.prepare('SELECT COUNT(*) AS count FROM gpus').get() as {
      count: number;
    };
    return { items: rows.map((row) => rowToGpu(row)), total: Number(countRow.count) };
  };

  const readTemplate = (): string | null => {
    if (options.indexHtml !== undefined) return options.indexHtml;
    const indexFile = join(options.distDir, 'index.html');
    return existsSync(indexFile) ? readFileSync(indexFile, 'utf8') : null;
  };

  const getRenderer = async (): Promise<RenderApp | null> => {
    if (cachedRenderer) return cachedRenderer;
    const moduleFile = join(options.distDir, 'server', 'entry-server.js');
    if (!existsSync(moduleFile)) return null;
    const loaded = (await import(pathToFileURL(moduleFile).href)) as { renderApp?: RenderApp };
    cachedRenderer = loaded.renderApp ?? null;
    return cachedRenderer;
  };

  const searchFromUrl = (request: FastifyRequest): string => {
    const index = request.url.indexOf('?');
    return index >= 0 ? request.url.slice(index) : '';
  };

  const pathnameFromUrl = (request: FastifyRequest): string => {
    const index = request.url.indexOf('?');
    return index >= 0 ? request.url.slice(0, index) : request.url;
  };

  const sendPage = async (
    request: FastifyRequest,
    reply: FastifyReply,
    route: PageRoute,
    lang: Lang,
    statusCode: number,
  ) => {
    const template = readTemplate();
    if (template === null) {
      return reply.code(503).type('text/plain; charset=utf-8').send('Frontend is not built. Run npm run build.');
    }
    const renderApp = await getRenderer();
    if (!renderApp) {
      return reply.code(503).type('text/plain; charset=utf-8').send('Frontend is not built. Run npm run build.');
    }

    const pathname = pathnameFromUrl(request);
    const search = searchFromUrl(request);
    const nonce = randomBytes(16).toString('base64');

    let bodyHtml: string;
    if (route.name === 'catalog') {
      bodyHtml = await renderApp({
        path: pathname,
        search,
        lang,
        gpus: route.gpus,
        catalog: { items: route.initialItems, total: route.gpus.length },
      });
    } else {
      bodyHtml = await renderApp({ path: pathname, search, lang, gpus: route.gpus });
    }

    const headHtml = renderHeadTags(route.meta, {
      nonce,
      jsonLd: route.jsonLd,
      googleVerification: options.googleVerification,
    });
    const html = injectDocument(template, { lang, headHtml, bodyHtml });

    if (process.env.NODE_ENV === 'production') {
      reply.header('Content-Security-Policy', cspWithNonce(nonce));
    }
    reply.header('Content-Language', lang);
    reply.header('Vary', 'Accept-Language, Cookie');
    return reply.code(statusCode).type('text/html; charset=utf-8').send(html);
  };

  const notFoundPage = (request: FastifyRequest, reply: FastifyReply, gpus?: Gpu[]) => {
    const lang = detectLang(request);
    const pathname = pathnameFromUrl(request);
    const meta = buildNotFoundMeta(lang, siteUrl, pathname);
    return sendPage(
      request,
      reply,
      { name: 'notFound', gpus: gpus ?? loadGpus(), meta, jsonLd: null },
      lang,
      404,
    );
  };

  app.get('/', async (request, reply) => {
    const lang = detectLang(request);
    const gpus = loadGpus();
    const meta = buildHomeMeta(lang, siteUrl);
    const route: PageRoute = {
      name: 'home',
      gpus,
      meta,
      jsonLd: buildJsonLd({ name: 'home' }, meta, lang, siteUrl),
    };
    return sendPage(request, reply, route, lang, 200);
  });

  app.get('/catalog', async (request, reply) => {
    const lang = detectLang(request);
    const gpus = loadGpus();
    const catalog = loadCatalogInitial();
    const meta = buildCatalogMeta(lang, siteUrl, gpus.length);
    const route: PageRoute = {
      name: 'catalog',
      gpus,
      initialItems: catalog.items,
      meta,
      jsonLd: buildJsonLd({ name: 'catalog', count: gpus.length }, meta, lang, siteUrl),
    };
    return sendPage(request, reply, route, lang, 200);
  });

  app.get('/gpu/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const lang = detectLang(request);
    const gpus = loadGpus();
    const gpu = gpus.find((item) => item.id === id);
    if (!gpu) return notFoundPage(request, reply, gpus);

    const meta = buildGpuMeta(gpu, lang, siteUrl);
    const route: PageRoute = {
      name: 'gpu',
      gpus,
      gpu,
      meta,
      jsonLd: buildJsonLd({ name: 'gpu', gpu }, meta, lang, siteUrl),
    };
    return sendPage(request, reply, route, lang, 200);
  });

  app.get('/compare', async (request, reply) => {
    const search = searchFromUrl(request);
    reply.header('Location', `/${search}`);
    return reply.code(301).send();
  });

  app.get('/compare/:slug', async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const lang = detectLang(request);
    const pathname = `/compare/${slug}`;
    const parsed = parseRoute(pathname);
    const gpus = loadGpus();

    if (parsed.name === 'gpu') {
      reply.header('Location', `/gpu/${parsed.id}${searchFromUrl(request)}`);
      return reply.code(301).send();
    }
    if (parsed.name !== 'compareShare') return notFoundPage(request, reply, gpus);

    const compareGpus = parsed.ids.map((id) => gpus.find((gpu) => gpu.id === id));
    if (compareGpus.some((gpu) => !gpu)) return notFoundPage(request, reply, gpus);
    const selected = compareGpus as Gpu[];

    const meta = buildCompareMeta(selected, lang, siteUrl);
    const route: PageRoute = {
      name: 'compare',
      gpus,
      compareGpus: selected,
      meta,
      jsonLd: buildJsonLd({ name: 'compare', gpus: selected }, meta, lang, siteUrl),
    };
    return sendPage(request, reply, route, lang, 200);
  });

  app.get('/sitemap.xml', async (_request, reply) => {
    const gpus = loadGpus();
    const xml = buildSitemapXml(gpus, siteUrl);
    reply.header('Cache-Control', 'public, max-age=3600');
    return reply.type('application/xml; charset=utf-8').send(xml);
  });

  app.setNotFoundHandler((request, reply) => {
    if (request.url.startsWith('/api')) return reply.code(404).send({ error: 'Not found' });

    const pathname = pathnameFromUrl(request);
    if (/\.[a-z0-9]+$/i.test(pathname)) {
      return reply.code(404).type('text/plain; charset=utf-8').send('Not found');
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return reply.code(404).type('text/plain; charset=utf-8').send('Not found');
    }
    return notFoundPage(request, reply);
  });
}
