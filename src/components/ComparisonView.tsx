import { useEffect, useRef, useState } from 'react';
import { ComparisonTable } from './ComparisonTable';
import { GpuSlot } from './GpuSlot';
import { parseSelection, serializeSelection, SLOT_COUNT } from '../lib/selection';
import type { Gpu } from '../types';
import styles from './ComparisonView.module.css';

export function ComparisonView({ gpus }: { gpus: Gpu[] }) {
  const [selectedIds, setSelectedIds] = useState<(string | null)[]>(() =>
    parseSelection(window.location.search, gpus.map((gpu) => gpu.id)),
  );
  const lastSerialized = useRef(serializeSelection(selectedIds));

  const selectedGpus = selectedIds.map((id) => gpus.find((gpu) => gpu.id === id) ?? null);
  const usedIds = selectedIds.filter((id): id is string => id !== null);
  const selected = selectedGpus.filter((gpu): gpu is Gpu => gpu !== null);

  const fastestFp32 = selected.length ? Math.max(...selected.map((gpu) => gpu.specs.fp32)) : null;
  const maxVram = selected.length ? Math.max(...selected.map((gpu) => gpu.specs.vram)) : null;
  const tdpValues = selected
    .map((gpu) => gpu.specs.tdp)
    .filter((value): value is number => value !== null);
  const minTdp = tdpValues.length ? Math.min(...tdpValues) : null;

  useEffect(() => {
    const serialized = serializeSelection(selectedIds);
    if (serialized === lastSerialized.current) return;

    lastSerialized.current = serialized;
    const url = new URL(window.location.href);
    url.searchParams.set('gpus', serialized);
    window.history.replaceState(null, '', url.toString().replace(/%2C/g, ','));
  }, [selectedIds]);

  const setSlot = (index: number, id: string | null) => {
    setSelectedIds((current) => current.map((value, slotIndex) => (slotIndex === index ? id : value)));
  };

  const removeById = (id: string) => {
    const index = selectedIds.indexOf(id);
    if (index !== -1) setSlot(index, null);
  };

  const clearAll = () => setSelectedIds(Array<string | null>(SLOT_COUNT).fill(null));

  return (
    <>
      <div className={styles.telemetry} aria-label="Selection summary">
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Selected</span>
          <span className={styles.metricValue}>
            {selected.length}
            <span className={styles.metricUnit}>/5</span>
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Top FP32</span>
          <span className={`${styles.metricValue} ${styles.highlight}`}>
            {fastestFp32 === null ? '—' : fastestFp32.toFixed(1)}
            <span className={styles.metricUnit}>TFLOPS</span>
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Max VRAM</span>
          <span className={styles.metricValue}>
            {maxVram === null ? '—' : maxVram}
            <span className={styles.metricUnit}>GB</span>
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Min TDP</span>
          <span className={styles.metricValue}>
            {minTdp === null ? '—' : minTdp}
            <span className={styles.metricUnit}>W</span>
          </span>
        </div>
      </div>

      <section className={styles.slotsSection} aria-label="GPU selection">
        <div className={styles.slots}>
          {selectedGpus.map((gpu, index) => (
            <GpuSlot
              key={index}
              index={index}
              gpu={gpu}
              options={gpus.filter((item) => item.id === gpu?.id || !usedIds.includes(item.id))}
              onSelect={(id) => setSlot(index, id)}
              onClear={() => setSlot(index, null)}
            />
          ))}
        </div>
      </section>

      <ComparisonTable
        gpus={selectedGpus.filter((gpu): gpu is Gpu => gpu !== null)}
        maxSlots={SLOT_COUNT}
        onRemove={removeById}
        onClearAll={clearAll}
      />
    </>
  );
}
