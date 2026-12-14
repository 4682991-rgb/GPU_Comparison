import { useMemo } from 'react';
import { TICKER_GPU_IDS } from '../data/ticker';
import { useLanguage } from '../i18n';
import type { Gpu } from '../types';
import styles from './GpuTicker.module.css';

const brandClass: Record<Gpu['brand'], string> = {
  NVIDIA: styles.nvidia,
  AMD: styles.amd,
  Intel: styles.intel,
};

export function GpuTicker({ gpus, onPick }: { gpus: Gpu[]; onPick: (id: string) => void }) {
  const { c } = useLanguage();
  const items = useMemo(() => {
    const byId = new Map(gpus.map((gpu) => [gpu.id, gpu]));
    return TICKER_GPU_IDS.flatMap((id) => {
      const gpu = byId.get(id);
      return gpu ? [gpu] : [];
    });
  }, [gpus]);

  const row = [...items, ...items].map((gpu, index) => {
    const duplicate = index >= items.length;

    return (
      <button
        type="button"
        className={styles.item}
        key={`${gpu.id}-${index}`}
        onClick={() => onPick(gpu.id)}
        title={c.ticker.add(gpu.name)}
        aria-label={c.ticker.add(gpu.name)}
        aria-hidden={duplicate || undefined}
        tabIndex={duplicate ? -1 : undefined}
      >
        <span className={[styles.name, brandClass[gpu.brand]].join(' ')}>{gpu.name}</span>
        <span className={styles.separator} aria-hidden="true">
          ·
        </span>
      </button>
    );
  });

  return (
    <div className={styles.ticker} role="region" aria-label={c.ticker.label}>
      {items.length > 0 ? <div className={styles.track}>{row}</div> : null}
    </div>
  );
}
