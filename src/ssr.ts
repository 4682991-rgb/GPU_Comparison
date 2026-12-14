import type { Lang } from './i18n-copy.ts';
import type { Gpu } from './types.ts';

export type InitialCatalog = {
  items: Gpu[];
  total: number;
};

export type RenderAppOptions = {
  path: string;
  search: string;
  lang: Lang;
  gpus: Gpu[];
  catalog?: InitialCatalog;
};

export type RenderApp = (options: RenderAppOptions) => string | Promise<string>;
