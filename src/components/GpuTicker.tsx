import { useMemo } from 'react';
import { TICKER_GPUS } from '../data/ticker';
import type { Gpu } from '../types';
import styles from './GpuTicker.module.css';

const brandClass: Record<Gpu['brand'], string> = {
  NVIDIA: styles.nvidia,
  AMD: styles.amd,
  Intel: styles.intel,
};

const tierClass = {
  flagship: styles.flagship,
  mid: styles.mid,
  budget: styles.budget,
};

export function GpuTicker({ gpus }: { gpus: Gpu[] }) {
  const items = useMemo(() => {
    const byId = new Map(gpus.map((gpu) => [gpu.id, gpu]));
    return TICKER_GPUS.flatMap((entry) => {
      const gpu = byId.get(entry.id);
      return gpu ? [{ gpu, tier: entry.tier }] : [];
    });
  }, [gpus]);

  if (items.length === 0) return <div className={styles.ticker} aria-hidden="true" />;

  const doubled = [...items, ...items];
  const row = doubled.map(({ gpu, tier }, index) => (
    <span className={styles.item} key={`${gpu.id}-${index}`}>
      <span className={[styles.name, tierClass[tier], brandClass[gpu.brand]].join(' ')}>
        {gpu.name}
      </span>
      <span className={styles.separator} aria-hidden="true">
        ·
      </span>
    </span>
  ));

  return (
    <div className={styles.ticker} aria-hidden="true">
      <div className={styles.track}>{row}</div>
    </div>
  );
}
