import type { GpuSpecs } from '../types';

export type SpecKey = keyof GpuSpecs;

export type SpecCompare = 'higher' | 'lower';

export type SpecField = {
  key: SpecKey;
  label: string;
  compare?: SpecCompare;
};

export const SPEC_FIELDS: SpecField[] = [
  { key: 'architecture', label: 'Architecture' },
  { key: 'process', label: 'Manufacturing Process' },
  { key: 'cores', label: 'GPU Cores' },
  { key: 'baseClock', label: 'Base Clock', compare: 'higher' },
  { key: 'boostClock', label: 'Boost Clock', compare: 'higher' },
  { key: 'vram', label: 'VRAM', compare: 'higher' },
  { key: 'memoryType', label: 'Memory Type' },
  { key: 'memoryBus', label: 'Memory Bus', compare: 'higher' },
  { key: 'bandwidth', label: 'Memory Bandwidth', compare: 'higher' },
  { key: 'cache', label: 'Cache' },
  { key: 'fp32', label: 'FP32 Performance', compare: 'higher' },
  { key: 'tdp', label: 'TDP', compare: 'lower' },
  { key: 'pcie', label: 'PCIe Interface' },
  { key: 'releaseDate', label: 'Release Date' },
  { key: 'psu', label: 'Recommended PSU', compare: 'lower' },
  { key: 'tensorCores', label: 'Tensor Cores', compare: 'higher' },
  { key: 'technologies', label: 'Technologies' },
];

type DateLocale = 'en' | 'ru';

const dateFormatters: Record<DateLocale, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }),
  ru: new Intl.DateTimeFormat('ru-RU', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }),
};

export function formatSpecValue(
  key: SpecKey,
  value: string | number | string[] | null | undefined,
  lang: DateLocale = 'en',
): string {
  if (value === null || value === undefined || value === '') return '—';
  if (Array.isArray(value)) return value.join(', ');

  switch (key) {
    case 'baseClock':
    case 'boostClock':
      return `${value} MHz`;
    case 'vram':
      return `${value} GB`;
    case 'memoryBus':
      return `${value}-bit`;
    case 'bandwidth':
      return `${value} GB/s`;
    case 'fp32':
      return `${value} TFLOPS`;
    case 'tdp':
    case 'psu':
      return `${value} W`;
    case 'tensorCores':
      return String(value);
    case 'releaseDate':
      return dateFormatters[lang].format(new Date(`${value}T00:00:00Z`));
    default:
      return String(value);
  }
}
