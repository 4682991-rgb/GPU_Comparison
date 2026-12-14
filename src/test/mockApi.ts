import gpuData from '../data/gpus.json';
import type { Gpu } from '../types';

export const TEST_GPUS = gpuData as Gpu[];

export function installFetchMock(): () => void {
  const previous = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const url = new URL(raw, 'http://localhost');

    const json = (body: unknown) => ({
      ok: true,
      status: 200,
      json: async () => body,
    });

    if (!url.pathname.startsWith('/api/gpus')) {
      return { ok: false, status: 404, json: async () => ({ error: 'Not found' }) };
    }

    const query = (url.searchParams.get('q') ?? '').trim().toLowerCase();
    const brands = url.searchParams.get('brand')?.split(',') ?? [];
    const vramMax = url.searchParams.get('vramMax');
    const vramOver = url.searchParams.get('vramOver');
    const sort = url.searchParams.get('sort') ?? 'default';

    let items = TEST_GPUS;

    if (query) {
      items = items.filter((gpu) =>
        [gpu.name, gpu.fullName, gpu.brand, gpu.series, gpu.specs.architecture]
          .join(' ')
          .toLowerCase()
          .includes(query),
      );
    }

    if (brands.length) {
      items = items.filter((gpu) => brands.includes(gpu.brand));
    }

    if (vramMax !== null) {
      const max = Number(vramMax);
      items = items.filter((gpu) => gpu.specs.vram <= max);
    }

    if (vramOver !== null) {
      const min = Number(vramOver);
      items = items.filter((gpu) => gpu.specs.vram > min);
    }

    if (sort === 'release_desc') {
      items = [...items].sort((a, b) => b.specs.releaseDate.localeCompare(a.specs.releaseDate));
    } else if (sort === 'release_asc') {
      items = [...items].sort((a, b) => a.specs.releaseDate.localeCompare(b.specs.releaseDate));
    } else if (sort === 'name_asc') {
      items = [...items].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'brand_power_desc') {
      const order = { NVIDIA: 0, AMD: 1, Intel: 2 };
      items = [...items].sort(
        (a, b) => order[a.brand] - order[b.brand] || b.specs.fp32 - a.specs.fp32 || a.name.localeCompare(b.name),
      );
    } else if (sort === 'vram_desc') {
      items = [...items].sort((a, b) => b.specs.vram - a.specs.vram);
    } else if (sort === 'tdp_asc') {
      items = [...items].sort(
        (a, b) => (a.specs.tdp ?? Number.POSITIVE_INFINITY) - (b.specs.tdp ?? Number.POSITIVE_INFINITY),
      );
    }

    const total = items.length;
    const limitParam = url.searchParams.get('limit');
    const offsetParam = url.searchParams.get('offset');
    const limit = limitParam === null ? null : Number(limitParam);
    const offset = offsetParam === null ? 0 : Number(offsetParam);
    const page = limit === null ? items.slice(offset) : items.slice(offset, offset + limit);

    return json({ items: page, total });
  }) as unknown as typeof fetch;

  return () => {
    globalThis.fetch = previous;
  };
}
