import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../i18n';
import type { Gpu, GpuCategory } from '../types';
import styles from './GpuSlot.module.css';

const CATEGORY_ORDER: Record<GpuCategory, number> = {
  consumer: 0,
  workstation: 1,
  datacenter: 2,
  mining: 3,
};

type GpuSlotProps = {
  index: number;
  gpu: Gpu | null;
  options: Gpu[];
  onSelect: (id: string) => void;
  onClear: () => void;
};

export function GpuSlot({ index, gpu, options, onSelect, onClear }: GpuSlotProps) {
  const { c } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = !q
      ? options
      : options.filter((item) =>
          [item.name, item.fullName, item.brand, item.series, item.year]
            .join(' ')
            .toLowerCase()
            .includes(q),
        );

    return [...matched].sort(
      (a, b) => CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category],
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActive(0);
    searchRef.current?.focus();
  }, [open]);

  useEffect(() => {
    setActive((current) => Math.min(current, Math.max(filtered.length - 1, 0)));
  }, [filtered.length]);

  useEffect(() => {
    if (!open) return;
    const item = filtered[active];
    if (!item) return;
    document
      .getElementById(`gpu-option-${index}-${item.id}`)
      ?.scrollIntoView?.({ block: 'nearest' });
  }, [active, filtered, index, open]);

  const close = (returnFocus = false) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  const pick = (item: Gpu) => {
    onSelect(item.id);
    close(true);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActive((current) => Math.min(current + 1, filtered.length - 1));
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActive((current) => Math.max(current - 1, 0));
        break;
      case 'Enter': {
        event.preventDefault();
        const item = filtered[active] ?? filtered[0];
        if (item) pick(item);
        break;
      }
      case 'Escape':
        event.preventDefault();
        close(true);
        break;
      default:
        break;
    }
  };

  const listId = `gpu-list-${index}`;
  const activeItem = filtered[active];
  const showHint = index === 0 && !gpu;

  return (
    <div className={[styles.slot, open ? styles.open : ''].join(' ')} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={[styles.trigger, gpu ? styles.filled : '', open ? styles.open : '', showHint ? styles.hint : '']
          .filter(Boolean)
          .join(' ')}
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {gpu ? (
          <>
            <span className={styles.name}>{gpu.name}</span>
            <span
              className={[
                styles.brand,
                gpu.brand === 'NVIDIA'
                  ? styles.brandNvidia
                  : gpu.brand === 'AMD'
                    ? styles.brandAmd
                    : styles.brandIntel,
              ].join(' ')}
            >
              {gpu.brand}
            </span>
            <span className="srOnly">{c.slots.change}</span>
          </>
        ) : (
          <>
            <span className={styles.plus} aria-hidden="true">
              +
            </span>{' '}
            <span className={styles.emptyLabel}>{c.slots.selectCard}</span>
          </>
        )}
      </button>

      {gpu && (
        <button
          type="button"
          className={styles.clear}
          onClick={() => {
            onClear();
            close();
            triggerRef.current?.focus();
          }}
          aria-label={c.slots.clear(index + 1)}
        >
          <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
            <path d="M1 1l7 7M8 1L1 8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
        </button>
      )}

      {open && (
        <div className={styles.dropdown}>
          <div className={styles.searchRow}>
            <svg className={styles.searchIcon} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.3" />
              <path d="M9.2 9.2L12.4 12.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
            <input
              ref={searchRef}
              type="text"
              role="combobox"
              className={styles.search}
              aria-label={c.slots.searchLabel}
              placeholder={c.slots.search(options.length)}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={handleKeyDown}
              aria-expanded={open}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={activeItem ? `gpu-option-${index}-${activeItem.id}` : undefined}
            />
          </div>

          <ul className={styles.list} id={listId} role="listbox" aria-label={c.slots.available(index + 1)}>
            {filtered.map((item, itemIndex) => (
              <li
                key={item.id}
                id={`gpu-option-${index}-${item.id}`}
                role="option"
                aria-selected={item.id === gpu?.id}
                className={[styles.option, itemIndex === active ? styles.optionActive : ''].join(' ')}
                onMouseEnter={() => setActive(itemIndex)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(item)}
              >
                <span className={styles.optionText}>
                  <span className={styles.optionName}>{item.name}</span>
                  <span className={styles.optionMeta}>
                    {item.brand} · {item.series} · {item.year}
                    {item.category !== 'consumer'
                      ? ` · ${c.catalog.categories[item.category]}`
                      : ''}
                  </span>
                </span>
                {item.id === gpu?.id && (
                  <svg className={styles.check} width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M2 6.2l2.6 2.6L10 3.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </li>
            ))}
            {filtered.length === 0 && <li className={styles.noResults}>{c.slots.noMatches(query)}</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
