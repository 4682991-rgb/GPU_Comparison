import { useEffect, useRef, useState } from 'react';
import { ComparisonTable } from './ComparisonTable';
import { GpuSlot } from './GpuSlot';
import { parseSelection, selectionFromIds, serializeSelection } from '../lib/selection';
import { comparePath } from '../lib/routes';
import { useLanguage } from '../i18n';
import type { Gpu } from '../types';
import styles from './ComparisonView.module.css';

type ComparisonViewProps = {
  gpus: Gpu[];
  slotCount: number;
  initialIds?: string[];
  initialSearch?: string;
};

function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => copyWithTextarea(text));
  }
  return Promise.resolve(copyWithTextarea(text));
}

function copyWithTextarea(text: string): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand?.('copy') ?? false;
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

export function ComparisonView({
  gpus,
  slotCount,
  initialIds,
  initialSearch,
}: ComparisonViewProps) {
  const { c } = useLanguage();
  const validIds = gpus.map((gpu) => gpu.id);
  const isShared = Array.isArray(initialIds);
  const [selectedIds, setSelectedIds] = useState<(string | null)[]>(() => {
    if (initialIds) return selectionFromIds(initialIds, validIds, slotCount);
    const search =
      initialSearch ?? (typeof window !== 'undefined' ? window.location.search : '');
    return parseSelection(search, validIds, slotCount);
  });
  const lastSerialized = useRef(serializeSelection(selectedIds));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setSelectedIds((current) => {
      if (current.length === slotCount) return current;
      return Array.from({ length: slotCount }, (_, index) => current[index] ?? null);
    });
  }, [slotCount]);

  const visibleIds = selectedIds.slice(0, slotCount);
  const selectedGpus = visibleIds.map((id) => gpus.find((gpu) => gpu.id === id) ?? null);
  const usedIds = visibleIds.filter((id): id is string => id !== null);
  const selectedCount = selectedGpus.filter((gpu): gpu is Gpu => gpu !== null).length;

  useEffect(() => {
    const serialized = serializeSelection(selectedIds);
    if (serialized === lastSerialized.current) return;

    lastSerialized.current = serialized;
    const url = new URL(window.location.href);
    if (isShared) {
      const nonEmpty = selectedIds.filter((id): id is string => id !== null);
      url.pathname = nonEmpty.length > 0 ? comparePath(nonEmpty) : '/';
      url.searchParams.delete('gpus');
    } else {
      url.searchParams.set('gpus', serialized);
    }
    window.history.replaceState(null, '', url.toString().replace(/%2C/g, ','));
  }, [selectedIds, isShared]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const setSlot = (index: number, id: string | null) => {
    setSelectedIds((current) => current.map((value, slotIndex) => (slotIndex === index ? id : value)));
  };

  const shareIds = selectedGpus
    .filter((gpu): gpu is Gpu => gpu !== null)
    .map((gpu) => gpu.id);

  const copyShareLink = () => {
    const link = `${window.location.origin}${comparePath(shareIds)}`;
    void copyToClipboard(link).then((ok) => {
      if (ok) setCopied(true);
    });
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

        {selectedCount >= 2 && (
          <div className={styles.shareBar}>
            <span className={styles.shareLabel}>{c.comparePage.share}</span>
            <button type="button" className={styles.shareButton} onClick={copyShareLink}>
              {copied ? c.comparePage.copied : c.comparePage.copyLink}
            </button>
          </div>
        )}
      </section>

      <ComparisonTable
        gpus={selectedGpus.filter((gpu): gpu is Gpu => gpu !== null)}
        maxSlots={slotCount}
      />
    </>
  );
}
