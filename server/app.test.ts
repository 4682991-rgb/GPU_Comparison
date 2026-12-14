// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.ts';
import { loadSeed } from './db.ts';
import type { Gpu } from '../src/types.ts';

const seed = loadSeed();
let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp();
});

afterAll(async () => {
  await app.close();
});

const get = (url: string) => app.inject({ method: 'GET', url });

describe('GPU API', () => {
  it('reports health and the dataset size', async () => {
    const response = await get('/api/health');
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok', gpus: seed.length });
  });

  it('lists all GPUs in curated order by default', async () => {
    const response = await get('/api/gpus');
    expect(response.statusCode).toBe(200);

    const body = response.json() as { items: Gpu[]; total: number };
    expect(body.total).toBe(seed.length);
    expect(body.items).toHaveLength(seed.length);
    expect(body.items[0].id).toBe('rtx-5090');
  });

  it('searches across name, series and architecture', async () => {
    const response = await get('/api/gpus?q=rdna%204');
    const body = response.json() as { items: Gpu[]; total: number };

    expect(body.total).toBeGreaterThanOrEqual(2);
    expect(body.items.every((gpu) => gpu.specs.architecture === 'RDNA 4')).toBe(true);
    expect(body.items.map((gpu) => gpu.id)).toContain('rx-9070-xt');
  });

  it('filters by brand', async () => {
    const response = await get('/api/gpus?brand=Intel,AMD');
    const body = response.json() as { items: Gpu[]; total: number };
    const expected = seed.filter((gpu) => gpu.brand === 'Intel' || gpu.brand === 'AMD').length;

    expect(body.total).toBe(expected);
    expect(body.items.every((gpu) => gpu.brand === 'Intel' || gpu.brand === 'AMD')).toBe(true);
  });

  it('filters by maximum VRAM', async () => {
    const response = await get('/api/gpus?vramMax=12');
    const body = response.json() as { items: Gpu[]; total: number };
    const expected = seed.filter((gpu) => gpu.specs.vram <= 12).length;

    expect(response.statusCode).toBe(200);
    expect(body.total).toBe(expected);
    expect(body.items.every((gpu) => gpu.specs.vram <= 12)).toBe(true);
  });

  it('filters by VRAM over 32 GB', async () => {
    const response = await get('/api/gpus?vramOver=32');
    const body = response.json() as { items: Gpu[]; total: number };
    const expected = seed.filter((gpu) => gpu.specs.vram > 32).length;

    expect(response.statusCode).toBe(200);
    expect(body.total).toBe(expected);
    expect(body.items.every((gpu) => gpu.specs.vram > 32)).toBe(true);
  });

  it('sorts by the requested field within brand groups', async () => {
    const vramResponse = await get('/api/gpus?sort=vram_desc');
    const vramBody = vramResponse.json() as { items: Gpu[] };
    expect(vramBody.items[0].specs.vram).toBe(96);

    const tdpResponse = await get('/api/gpus?sort=tdp_asc');
    const tdpItems = (tdpResponse.json() as { items: Gpu[] }).items;

    for (const brand of ['NVIDIA', 'AMD', 'Intel'] as const) {
      const tdpValues = tdpItems
        .filter((gpu) => gpu.brand === brand)
        .map((gpu) => gpu.specs.tdp);
      const firstNull = tdpValues.indexOf(null);

      if (firstNull !== -1) {
        expect(tdpValues.slice(firstNull).every((value) => value === null)).toBe(true);
      }

      const knownValues = (
        firstNull === -1 ? tdpValues : tdpValues.slice(0, firstNull)
      ) as number[];
      for (let i = 1; i < knownValues.length; i += 1) {
        expect(knownValues[i]).toBeGreaterThanOrEqual(knownValues[i - 1]);
      }
    }
  });

  it('always groups brands NVIDIA, AMD, then Intel', async () => {
    for (const sort of ['release_desc', 'release_asc', 'vram_desc', 'tdp_asc', 'brand_power_desc']) {
      const items = ((await get(`/api/gpus?sort=${sort}`)).json() as { items: Gpu[] }).items;
      const ranks = items.map((gpu) => (gpu.brand === 'NVIDIA' ? 0 : gpu.brand === 'AMD' ? 1 : 2));
      expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    }
  });

  it('sorts by VRAM, then brand and seniority', async () => {
    const items = (
      (await get('/api/gpus?sort=vram_seniority')).json() as { items: Gpu[] }
    ).items;

    for (let i = 1; i < items.length; i += 1) {
      expect(items[i].specs.vram).toBeLessThanOrEqual(items[i - 1].specs.vram);
    }

    for (let i = 1; i < items.length; i += 1) {
      if (items[i].specs.vram === items[i - 1].specs.vram) {
        const rank = (gpu: Gpu) => (gpu.brand === 'NVIDIA' ? 0 : gpu.brand === 'AMD' ? 1 : 2);
        expect(rank(items[i])).toBeGreaterThanOrEqual(rank(items[i - 1]));
      }
    }
  });

  it('sorts by brand and FP32 power', async () => {
    const response = await get('/api/gpus?sort=brand_power_desc');
    expect(response.statusCode).toBe(200);

    const body = response.json() as { items: Gpu[] };
    const items = body.items;

    expect(items[0].id).toBe('rtx-5090');

    const firstAmd = items.findIndex((gpu) => gpu.brand === 'AMD');
    const firstIntel = items.findIndex((gpu) => gpu.brand === 'Intel');

    expect(firstAmd).toBeGreaterThan(0);
    expect(firstIntel).toBeGreaterThan(firstAmd);
    expect(items.slice(0, firstAmd).every((gpu) => gpu.brand === 'NVIDIA')).toBe(true);
    expect(items.slice(firstAmd, firstIntel).every((gpu) => gpu.brand === 'AMD')).toBe(true);
    expect(items.slice(firstIntel).every((gpu) => gpu.brand === 'Intel')).toBe(true);

    for (let i = 1; i < items.length; i += 1) {
      const previous = items[i - 1];
      const current = items[i];
      if (previous.brand === current.brand) {
        expect(current.specs.fp32).toBeLessThanOrEqual(previous.specs.fp32);
      }
    }
  });

  it('paginates with limit and offset', async () => {
    const all = (await get('/api/gpus')).json() as { items: Gpu[] };
    const response = await get('/api/gpus?limit=5&offset=10');
    const body = response.json() as { items: Gpu[]; total: number };

    expect(body.items).toHaveLength(5);
    expect(body.total).toBe(seed.length);
    expect(body.items.map((gpu) => gpu.id)).toEqual(all.items.slice(10, 15).map((gpu) => gpu.id));
  });

  it('returns a single GPU and a 404 for unknown ids', async () => {
    const found = await get('/api/gpus/rx-7900-xtx');
    expect(found.statusCode).toBe(200);
    expect((found.json() as Gpu).name).toBe('RX 7900 XTX');

    const missing = await get('/api/gpus/does-not-exist');
    expect(missing.statusCode).toBe(404);
  });

  it('returns technology support as an array', async () => {
    const nvidia = (await get('/api/gpus/rtx-5090')).json() as Gpu;
    expect(nvidia.specs.technologies).toEqual(['DLSS', 'DLSS FG', 'RT', 'FSR', 'FSR FG']);

    const amd = (await get('/api/gpus/rx-7900-xtx')).json() as Gpu;
    expect(amd.specs.technologies).toContain('FSR');

    const intel = (await get('/api/gpus/arc-a770-16gb')).json() as Gpu;
    expect(intel.specs.technologies).toContain('XeSS');
  });

  it('returns NVIDIA tensor core counts and null for other vendors', async () => {
    const nvidia = (await get('/api/gpus/rtx-4090')).json() as Gpu;
    expect(nvidia.specs.tensorCores).toBe(512);

    const legacy = (await get('/api/gpus/gtx-1080-ti')).json() as Gpu;
    expect(legacy.specs.tensorCores).toBeNull();

    const amd = (await get('/api/gpus/rx-7900-xtx')).json() as Gpu;
    expect(amd.specs.tensorCores).toBeNull();

    const intel = (await get('/api/gpus/arc-a770-16gb')).json() as Gpu;
    expect(intel.specs.tensorCores).toBeNull();
  });

  it('returns professional categories and exact tensor core counts', async () => {
    const tesla = (await get('/api/gpus/tesla-v100-pcie-16gb')).json() as Gpu;
    expect(tesla.category).toBe('datacenter');
    expect(tesla.specs.tensorCores).toBe(640);

    const quadro = (await get('/api/gpus/quadro-rtx-6000')).json() as Gpu;
    expect(quadro.category).toBe('workstation');
    expect(quadro.specs.technologies).toContain('RT');

    const mining = (await get('/api/gpus/cmp-30hx')).json() as Gpu;
    expect(mining.category).toBe('mining');

    const consumer = (await get('/api/gpus/rtx-5090')).json() as Gpu;
    expect(consumer.category).toBe('consumer');
  });

  it('rejects invalid query parameters', async () => {
    for (const url of [
      '/api/gpus?brand=ATI',
      '/api/gpus?sort=random',
      '/api/gpus?vramMax=0',
      '/api/gpus?vramMax=abc',
      '/api/gpus?vramOver=0',
      '/api/gpus?vramOver=abc',
      '/api/gpus?limit=0',
      '/api/gpus?limit=201',
      '/api/gpus?offset=-1',
    ]) {
      expect((await get(url)).statusCode).toBe(400);
    }
  });

  it('treats LIKE wildcards as literal characters', async () => {
    const response = await get('/api/gpus?q=%25');
    expect(response.statusCode).toBe(200);
    expect((response.json() as { total: number }).total).toBe(0);
  });
});
