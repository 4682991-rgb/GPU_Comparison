import { useEffect, useState } from 'react';
import { fetchGpus, type SortKey } from '../api/client';
import { formatSpecValue } from '../data/specs';
import type { Brand, Gpu } from '../types';
import { BrandDot } from './BrandDot';
import styles from './CatalogPage.module.css';

type BrandFilter = 'ALL' | Brand;

const BRAND_FILTERS: BrandFilter[] = ['ALL', 'NVIDIA', 'AMD', 'Intel'];

const PAGE_SIZE = 60;

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'release_desc', label: 'Newest first' },
  { value: 'release_asc', label: 'Oldest first' },
  { value: 'vram_desc', label: 'Most VRAM' },
  { value: 'tdp_asc', label: 'Lowest TDP' },
  { value: 'name_asc', label: 'Name A–Z' },
];

type CatalogPageProps = {
  selectedIds: (string | null)[];
  allCount: number;
  onAdd: (id: string) => void;
};

export function CatalogPage({ selectedIds, allCount, onAdd }: CatalogPageProps) {
  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState<BrandFilter>('ALL');
  const [sort, setSort] = useState<SortKey>('release_desc');
  const [items, setItems] = useState<Gpu[]>([]);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const trimmed = query.trim();

    const timer = setTimeout(
      () => {
        setStatus('loading');

        fetchGpus({
          q: trimmed || undefined,
          brands: brand === 'ALL' ? undefined : [brand],
          sort,
          limit,
          signal: controller.signal,
        })
          .then((response) => {
            setItems(response.items);
            setTotal(response.total);
            setStatus('ready');
          })
          .catch(() => {
            if (!controller.signal.aborted) setStatus('error');
          });
      },
      trimmed ? 250 : 0,
    );

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, brand, sort, limit, attempt]);

  const hasFilters = Boolean(query.trim()) || brand !== 'ALL';
  const canAdd = selectedIds.some((value) => value === null);
  const shownTotal = status === 'ready' ? total : allCount;

  return (
    <section className={styles.catalog} aria-labelledby="catalog-heading">
      <div className={styles.head}>
        <div>
          <h2 id="catalog-heading" className={styles.title}>
            GPU Database
          </h2>
          <p className={styles.subtitle}>
            <span>{hasFilters ? `${shownTotal} of ${allCount} GPUs` : `${shownTotal} GPUs`}</span>
            {' · NVIDIA, AMD, Intel'}
          </p>
        </div>
      </div>

      <div className={styles.controls}>
        <div className={styles.searchBox}>
          <span className={styles.prompt} aria-hidden="true">
            &gt;
          </span>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className={styles.searchIcon}>
            <circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <path d="M9.2 9.2L12.4 12.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            className={styles.search}
            placeholder="Search by name, brand or architecture"
            aria-label="Search GPUs"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setLimit(PAGE_SIZE);
            }}
          />
          {query && (
            <button
              type="button"
              className={styles.clearSearch}
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
                <path d="M1 1l7 7M8 1L1 8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>

        <div className={styles.brands} role="group" aria-label="Filter by brand">
          {BRAND_FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              className={styles.brandButton}
              aria-pressed={brand === option}
              onClick={() => {
                setBrand(option);
                setLimit(PAGE_SIZE);
              }}
            >
              {option === 'ALL' ? 'All' : option}
            </button>
          ))}
        </div>

        <label className={styles.sortLabel}>
          <span className="srOnly">Sort by</span>
          <select
            className={styles.sort}
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as SortKey);
              setLimit(PAGE_SIZE);
            }}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {status === 'error' ? (
        <div className={styles.message}>
          <p className={styles.messageTitle}>Could not load the GPU database</p>
          <p className={styles.messageText}>Check that the API server is running.</p>
          <button type="button" className={styles.retry} onClick={() => setAttempt((value) => value + 1)}>
            Retry
          </button>
        </div>
      ) : (
        <>
          <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="srOnly">GPU database with filtering and sorting</caption>
            <thead>
              <tr>
                <th scope="col" className={styles.gpuHead}>
                  GPU
                </th>
                <th scope="col">Architecture</th>
                <th scope="col">VRAM</th>
                <th scope="col">Memory Bus</th>
                <th scope="col">Bandwidth</th>
                <th scope="col">TDP</th>
                <th scope="col">Released</th>
                <th scope="col" className={styles.actionHead}>
                  <span className="srOnly">Comparison</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((gpu) => {
                const selected = selectedIds.includes(gpu.id);
                const disabled = !canAdd && !selected;

                return (
                  <tr key={gpu.id}>
                    <th scope="row" className={styles.gpuCell}>
                      <BrandDot brand={gpu.brand} />
                      <span className={styles.gpuText}>
                        <span className={styles.gpuName}>{gpu.name}</span>
                        <span className={styles.gpuMeta}>
                          {gpu.series} · {gpu.year}
                        </span>
                      </span>
                    </th>
                    <td>{gpu.specs.architecture}</td>
                    <td className={styles.num}>{gpu.specs.vram} GB</td>
                    <td className={styles.num}>{gpu.specs.memoryBus}-bit</td>
                    <td className={styles.num}>{gpu.specs.bandwidth} GB/s</td>
                    <td className={styles.num}>{formatSpecValue('tdp', gpu.specs.tdp)}</td>
                    <td className={styles.num}>{formatSpecValue('releaseDate', gpu.specs.releaseDate)}</td>
                    <td className={styles.actionCell}>
                      <button
                        type="button"
                        className={styles.add}
                        onClick={() => onAdd(gpu.id)}
                        disabled={disabled || selected}
                        title={
                          selected
                            ? 'Already in the comparison'
                            : disabled
                              ? 'All five comparison slots are full'
                              : `Add ${gpu.name} to comparison`
                        }
                        aria-label={
                          selected ? `${gpu.name} added to comparison` : `Compare ${gpu.name}`
                        }
                      >
                        {selected ? 'Added' : 'Compare'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {status === 'loading' && items.length === 0 && (
            <div className={styles.message}>
              <p className={styles.messageText}>Loading GPUs…</p>
            </div>
          )}

          {status === 'ready' && items.length === 0 && (
            <div className={styles.message}>
              <p className={styles.messageTitle}>No GPUs match</p>
              <p className={styles.messageText}>Try a different name, brand or filter.</p>
            </div>
          )}
        </div>

          {items.length < total && (
            <div className={styles.more}>
              <span className={styles.moreMeta}>
                Showing {items.length} of {total}
              </span>
              <button
                type="button"
                className={styles.moreButton}
                onClick={() => setLimit((value) => value + PAGE_SIZE)}
                disabled={status === 'loading'}
              >
                {status === 'loading' ? 'Loading…' : 'Show more'}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
