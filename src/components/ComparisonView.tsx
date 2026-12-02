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
