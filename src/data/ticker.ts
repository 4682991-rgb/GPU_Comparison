export type TickerTier = 'flagship' | 'mid' | 'budget';

export type TickerGpu = {
  id: string;
  tier: TickerTier;
};

// Curated, brand-interleaved list for the top ticker. Flagships are larger,
// budget cards smaller; missing ids are skipped silently.
export const TICKER_GPUS: TickerGpu[] = [
  { id: 'rtx-5090', tier: 'flagship' },
  { id: 'rx-7900-xtx', tier: 'flagship' },
  { id: 'arc-a770-16gb', tier: 'flagship' },
  { id: 'rtx-4090', tier: 'flagship' },
  { id: 'rx-9070-xt', tier: 'flagship' },
  { id: 'rtx-4080-super', tier: 'mid' },
  { id: 'rx-6900-xt', tier: 'mid' },
  { id: 'arc-b580', tier: 'mid' },
  { id: 'rtx-3090', tier: 'mid' },
  { id: 'rx-6800-xt', tier: 'mid' },
  { id: 'rtx-3080-10gb', tier: 'mid' },
  { id: 'rtx-4070-ti', tier: 'mid' },
  { id: 'rx-5700-xt', tier: 'mid' },
  { id: 'rtx-2080-ti', tier: 'mid' },
  { id: 'rtx-3060-12gb', tier: 'budget' },
  { id: 'rx-6600', tier: 'budget' },
  { id: 'arc-a380', tier: 'budget' },
  { id: 'rtx-4060', tier: 'budget' },
  { id: 'gtx-1080-ti', tier: 'mid' },
  { id: 'arc-a310', tier: 'budget' },
];
