import type { Brand, Gpu } from '../types';

export type SortKey =
  | 'default'
  | 'release_desc'
  | 'release_asc'
  | 'vram_desc'
  | 'tdp_asc'
  | 'name_asc'
  | 'brand_power_desc'
  | 'vram_seniority';

export type GpuListResponse = {
  items: Gpu[];
  total: number;
};

export type GpuQuery = {
  q?: string;
  brands?: Brand[];
  sort?: SortKey;
  vramMax?: number;
  vramOver?: number;
  limit?: number;
  offset?: number;
  signal?: AbortSignal;
};

export async function fetchGpus(query: GpuQuery = {}): Promise<GpuListResponse> {
  const params = new URLSearchParams();
  if (query.q) params.set('q', query.q);
  if (query.brands?.length) params.set('brand', query.brands.join(','));
  if (query.sort) params.set('sort', query.sort);
  if (query.vramMax !== undefined) params.set('vramMax', String(query.vramMax));
  if (query.vramOver !== undefined) params.set('vramOver', String(query.vramOver));
  if (query.limit !== undefined) params.set('limit', String(query.limit));
  if (query.offset !== undefined) params.set('offset', String(query.offset));

  const qs = params.toString();
  const response = await fetch(`/api/gpus${qs ? `?${qs}` : ''}`, { signal: query.signal });

  if (!response.ok) throw new Error(`GPU API error: ${response.status}`);

  return (await response.json()) as GpuListResponse;
}
