export const MAX_COMPARE_GPUS = 5;

export type Route =
  | { name: 'compare' }
  | { name: 'compareShare'; ids: string[] }
  | { name: 'catalog' }
  | { name: 'gpu'; id: string }
  | { name: 'notFound' };

const GPU_ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

export function gpuPath(id: string): string {
  return `/gpu/${encodeURIComponent(id)}`;
}

export function comparePath(ids: string[]): string {
  return `/compare/${ids.join('-vs-')}`;
}

export function parseCompareSlug(slug: string): string[] | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    return null;
  }

  const ids = decoded
    .split('-vs-')
    .map((id) => id.trim())
    .filter(Boolean);

  if (ids.length === 0) return null;
  if (!ids.every((id) => GPU_ID_PATTERN.test(id))) return null;

  const unique = [...new Set(ids)];
  if (unique.length !== ids.length) return null;

  return ids;
}

export function parseRoute(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/';

  if (path === '/') return { name: 'compare' };
  if (path === '/compare') return { name: 'compare' };
  if (path === '/catalog') return { name: 'catalog' };

  const gpuMatch = /^\/gpu\/([^/]+)$/.exec(path);
  if (gpuMatch) {
    let id: string;
    try {
      id = decodeURIComponent(gpuMatch[1]);
    } catch {
      return { name: 'notFound' };
    }
    return GPU_ID_PATTERN.test(id) ? { name: 'gpu', id } : { name: 'notFound' };
  }

  const compareMatch = /^\/compare\/([^/]+)$/.exec(path);
  if (compareMatch) {
    const ids = parseCompareSlug(compareMatch[1]);
    if (!ids) return { name: 'notFound' };
    if (ids.length > MAX_COMPARE_GPUS) return { name: 'notFound' };
    if (ids.length === 1) return { name: 'gpu', id: ids[0] };
    return { name: 'compareShare', ids };
  }

  return { name: 'notFound' };
}
