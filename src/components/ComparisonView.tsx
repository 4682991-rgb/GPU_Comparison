import { useEffect, useRef, useState } from 'react';
import { ComparisonTable } from './ComparisonTable';
import { GpuSlot } from './GpuSlot';
import { parseSelection, serializeSelection } from '../lib/selection';
import { useLanguage } from '../i18n';
import type { Gpu } from '../types';
import styles from './ComparisonView.module.css';

export function ComparisonView({ gpus, slotCount }: { gpus: Gpu[]; slotCount: number }) {
  const { c } = useLanguage();
  const [selectedIds, setSelectedIds] = useState<(string | null)[]>(() =>
    parseSelection(
      window.location.search,
      gpus.map((gpu) => gpu.id),
      slotCount,
    ),
  );
  const lastSerialized = useRef(serializeSelection(selectedIds));

  useEffect(() => {
    setSelectedIds((current) => {
      if (current.length === slotCount) return current;
      return Array.from({ length: slotCount }, (_, index) => current[index] ?? null);
    });
  }, [slotCount]);

  const visibleIds = selectedIds.slice(0, slotCount);
  const selectedGpus = visibleIds.map((id) => gpus.find((gpu) => gpu.id === id) ?? null);
  const usedIds = visibleIds.filter((id): id is string => id !== null);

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

  return (
    <>
      <section className={styles.slotsSection} aria-label={c.slots.selection}>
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
        maxSlots={slotCount}
      />
    </>
  );
}
