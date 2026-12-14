import { useMemo } from 'react';
import { TICKER_GPU_IDS } from '../data/ticker';
import type { Gpu } from '../types';
import styles from './GpuTicker.module.css';

const brandClass: Record<Gpu['brand'], string> = {
  NVIDIA: styles.nvidia,
  AMD: styles.amd,
  Intel: styles.intel,
};

export function GpuTicker({ gpus }: { gpus: Gpu[] }) {
  const items = useMemo(() => {
    const byId = new Map(gpus.map((gpu) => [gpu.id, gpu]));
    return TICKER_GPU_IDS.flatMap((id) => {
      const gpu = byId.get(id);
      return gpu ? [gpu] : [];
    });
  }, [gpus]);

  if (items.length === 0) return <div className={styles.ticker} aria-hidden="true" />;

  const doubled = [...items, ...items];
  const row = doubled.map((gpu, index) => (
    <span className={styles.item} key={`${gpu.id}-${index}`}>
      <span className={[styles.name, brandClass[gpu.brand]].join(' ')}>{gpu.name}</span>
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
