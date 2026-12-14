import Fastify, { type FastifyInstance } from 'fastify';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ensureSeeded, loadSeed, openDatabase, projectRoot, rowToGpu } from './db.ts';
import { registerSeoRoutes } from './seo-routes.ts';
import { DEFAULT_SITE_URL } from '../src/seo/meta.ts';
import type { RenderApp } from '../src/ssr.ts';
import type { Brand } from '../src/types.ts';

const BRANDS: Brand[] = ['NVIDIA', 'AMD', 'Intel'];

const SORT_SQL = {
  default: 'rowid ASC',
  release_desc: 'release_date DESC, name ASC',
  release_asc: 'release_date ASC, name ASC',
  vram_desc: 'vram DESC, name ASC',
  tdp_asc: 'tdp IS NULL, tdp ASC, name ASC',
  name_asc: 'name COLLATE NOCASE ASC',
  brand_power_desc: 'fp32 DESC, name ASC',
  vram_seniority:
    "vram DESC, CASE brand WHEN 'NVIDIA' THEN 0 WHEN 'AMD' THEN 1 ELSE 2 END ASC, fp32 DESC, name ASC",
} as const;

const BRAND_ORDER_SQL = "CASE brand WHEN 'NVIDIA' THEN 0 WHEN 'AMD' THEN 1 ELSE 2 END ASC";

type SortKey = keyof typeof SORT_SQL;

type BuildOptions = {
  dbFile?: string;
  serveStatic?: boolean;
  distDir?: string;
  indexHtml?: string;
  renderApp?: RenderApp;
  siteUrl?: string;
  googleVerification?: string;
};

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

export async function buildApp(options: BuildOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  const db = openDatabase(options.dbFile ?? ':memory:');
  ensureSeeded(db, loadSeed());

  app.addHook('onClose', async () => {
    db.close();
  });

  app.addHook('onSend', async (_request, reply, payload) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    reply.header('X-Frame-Options', 'DENY');
    reply.header('Cross-Origin-Resource-Policy', 'same-origin');

    if (process.env.NODE_ENV === 'production' && !reply.getHeader('Content-Security-Policy')) {
      reply.header(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self' https://stats.gpuinside.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' https://stats.gpuinside.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
      );
    }

    return payload;
  });

  app.get('/api/health', async () => {
    const row = db.prepare('SELECT COUNT(*) AS count FROM gpus').get() as { count: number };
    return { status: 'ok', gpus: Number(row.count) };
  });

  app.get('/api/brands', async () => {
    const rows = db
      .prepare(
        `SELECT brand, COUNT(*) AS count FROM gpus
         GROUP BY brand
         ORDER BY CASE brand WHEN 'NVIDIA' THEN 0 WHEN 'AMD' THEN 1 ELSE 2 END`,
      )
      .all();
    return { items: rows.map((row) => ({ brand: row.brand, count: Number(row.count) })) };
  });

  app.get('/api/gpus/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const row = db.prepare('SELECT * FROM gpus WHERE id = ?').get(id);
    if (!row) return reply.code(404).send({ error: 'GPU not found' });
    return rowToGpu(row);
  });

  app.get('/api/gpus', async (request, reply) => {
    const query = request.query as {
      q?: string;
      brand?: string;
      sort?: string;
      vramMax?: string;
      vramOver?: string;
      limit?: string;
      offset?: string;
    };

    const search = typeof query.q === 'string' ? query.q.trim() : '';
    if (search.length > 80) return reply.code(400).send({ error: 'Search query is too long' });

    const brands = typeof query.brand === 'string'
      ? query.brand.split(',').map((value) => value.trim()).filter(Boolean)
      : [];
    const unknownBrand = brands.find((brand) => !BRANDS.includes(brand as Brand));
    if (unknownBrand) return reply.code(400).send({ error: `Unknown brand: ${unknownBrand}` });

    const sort = (typeof query.sort === 'string' ? query.sort : 'default') as SortKey;
    if (!(sort in SORT_SQL)) return reply.code(400).send({ error: `Unknown sort: ${sort}` });

    let vramMax: number | null = null;
    if (query.vramMax !== undefined) {
      const value = Number(query.vramMax);
      if (!Number.isInteger(value) || value < 1 || value > 128) {
        return reply.code(400).send({ error: 'vramMax must be an integer between 1 and 128' });
      }
      vramMax = value;
    }

    let vramOver: number | null = null;
    if (query.vramOver !== undefined) {
      const value = Number(query.vramOver);
      if (!Number.isInteger(value) || value < 1 || value > 128) {
        return reply.code(400).send({ error: 'vramOver must be an integer between 1 and 128' });
      }
      vramOver = value;
    }

    let limit: number | null = null;
    if (query.limit !== undefined) {
      const value = Number(query.limit);
      if (!Number.isInteger(value) || value < 1 || value > 200) {
        return reply.code(400).send({ error: 'limit must be an integer between 1 and 200' });
      }
      limit = value;
    }

    let offset = 0;
    if (query.offset !== undefined) {
      const value = Number(query.offset);
      if (!Number.isInteger(value) || value < 0) {
        return reply.code(400).send({ error: 'offset must be a non-negative integer' });
      }
      offset = value;
    }

    const clauses: string[] = [];
    const params: Array<string | number> = [];

    if (search) {
      const pattern = `%${escapeLike(search)}%`;
      clauses.push(
        `(name LIKE ? ESCAPE '\\' OR full_name LIKE ? ESCAPE '\\' OR brand LIKE ? ESCAPE '\\'
          OR series LIKE ? ESCAPE '\\' OR architecture LIKE ? ESCAPE '\\')`,
      );
      params.push(pattern, pattern, pattern, pattern, pattern);
    }

    if (brands.length) {
      clauses.push(`brand IN (${brands.map(() => '?').join(', ')})`);
      params.push(...brands);
    }

    if (vramMax !== null) {
      clauses.push('vram <= ?');
      params.push(vramMax);
    }

    if (vramOver !== null) {
      clauses.push('vram > ?');
      params.push(vramOver);
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const orderBy =
      sort === 'vram_seniority' ? SORT_SQL[sort] : `${BRAND_ORDER_SQL}, ${SORT_SQL[sort]}`;
    const rows = db.prepare(`SELECT * FROM gpus ${where} ORDER BY ${orderBy}`).all(...params);
    const total = rows.length;
    const page = limit === null ? rows.slice(offset) : rows.slice(offset, offset + limit);

    return { items: page.map(rowToGpu), total };
  });

  if (options.serveStatic) {
    const dist = options.distDir ?? join(projectRoot, 'dist');
    if (existsSync(dist)) {
      await app.register(fastifyStatic, {
        root: dist,
        setHeaders: (response, filePath) => {
          if (filePath.replace(/\\/g, '/').includes('/assets/')) {
            response.header('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      });
    }

    registerSeoRoutes(app, {
      db,
      distDir: dist,
      indexHtml: options.indexHtml,
      renderApp: options.renderApp,
      siteUrl: options.siteUrl ?? process.env.SITE_URL ?? DEFAULT_SITE_URL,
      googleVerification:
        options.googleVerification ?? process.env.GOOGLE_SITE_VERIFICATION,
    });
  }

  return app;
}
