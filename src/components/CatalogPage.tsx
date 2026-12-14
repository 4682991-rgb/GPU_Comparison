import { useEffect, useState } from 'react';
import { fetchGpus, type SortKey } from '../api/client';
import { formatSpecValue } from '../data/specs';
import { useLanguage } from '../i18n';
import { gpuPath } from '../lib/routes';
import type { Brand, Gpu } from '../types';
import { AppLink } from './AppLink';
import styles from './CatalogPage.module.css';

type BrandFilter = 'ALL' | Brand;

const BRAND_FILTERS: BrandFilter[] = ['ALL', 'NVIDIA', 'AMD', 'Intel'];

const VRAM_FILTERS: Array<number | null | 'over32'> = [null, 6, 8, 12, 16, 24, 32, 'over32'];

const PAGE_SIZE = 60;

const SORT_OPTIONS = [
  'vram_seniority',
  'release_desc',
  'release_asc',
  'vram_desc',
  'tdp_asc',
] as const;

type CatalogPageProps = {
  selectedIds: (string | null)[];
  allCount: number;
  onAdd: (id: string) => void;
  initialItems?: Gpu[];
  initialTotal?: number;
};

export function CatalogPage({
  selectedIds,
  allCount,
  onAdd,
  initialItems,
  initialTotal,
}: CatalogPageProps) {
  const { lang, c } = useLanguage();
  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState<BrandFilter>('ALL');
  const [vramFilter, setVramFilter] = useState<number | null | 'over32'>(null);
  const [sort, setSort] = useState<SortKey>('vram_seniority');
  const [items, setItems] = useState<Gpu[]>(() => initialItems ?? []);
  const [total, setTotal] = useState(() => initialTotal ?? 0);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(() =>
    initialItems ? 'ready' : 'loading',
  );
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
          vramMax: typeof vramFilter === 'number' ? vramFilter : undefined,
          vramOver: vramFilter === 'over32' ? 32 : undefined,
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
  }, [query, brand, sort, vramFilter, limit, attempt]);

  const hasFilters = Boolean(query.trim()) || brand !== 'ALL' || vramFilter !== null;
  const canAdd = selectedIds.some((value) => value === null);
  const shownTotal = status === 'ready' ? total : allCount;

  return (
    <section className={styles.catalog} aria-label={c.catalog.title}>
      <div className={styles.head}>
        <p className={styles.subtitle}>
          <span>
            {hasFilters
              ? c.catalog.filteredCount(shownTotal, allCount)
              : c.catalog.count(shownTotal)}
          </span>
          {' · NVIDIA, AMD, Intel'}
        </p>
      </div>

      <div className={styles.controls}>
        <div className={styles.searchBox}>
          <span className={styles.prompt} aria-hidden="true">
            $
          </span>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className={styles.searchIcon}>
            <circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <path d="M9.2 9.2L12.4 12.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            className={styles.search}
            placeholder={c.catalog.searchPlaceholder}
            aria-label={c.catalog.searchLabel}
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
              aria-label={c.catalog.clearSearch}
            >
              <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
                <path d="M1 1l7 7M8 1L1 8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>

        <div className={styles.brands} role="group" aria-label={c.catalog.filterLabel}>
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
              {option === 'ALL' ? c.catalog.all : option}
            </button>
          ))}
        </div>

        <label className={styles.sortLabel}>
          <span className="srOnly">{c.catalog.sortLabel}</span>
          <select
            className={styles.sort}
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as SortKey);
              setLimit(PAGE_SIZE);
            }}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {c.catalog.sort[option]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className={styles.vramTitle}>{c.catalog.vramFilterTitle}</p>
      <div className={styles.vramFilters} role="group" aria-label={c.catalog.vramFilterLabel}>
        {VRAM_FILTERS.map((value) => (
          <label
            key={value ?? 'all'}
            className={[styles.vramOption, vramFilter === value ? styles.vramOptionActive : '']
              .filter(Boolean)
              .join(' ')}
          >
            <input
              type="checkbox"
              className={styles.vramCheckbox}
              name="vram"
              checked={vramFilter === value}
              onClick={(event) => {
                if (vramFilter === value) event.preventDefault();
              }}
              onChange={() => {
                setVramFilter(value);
                setLimit(PAGE_SIZE);
              }}
            />
            <span>
              {value === null
                ? c.catalog.all
                : value === 'over32'
                  ? c.catalog.vramOver32
                  : `${value} GB`}
            </span>
          </label>
        ))}
      </div>

      {status === 'error' ? (
        <div className={styles.message}>
          <p className={styles.messageTitle}>{c.catalog.errorTitle}</p>
          <p className={styles.messageText}>{c.catalog.errorText}</p>
          <div className={styles.actions}>
            <button
              type="button"
              className="btn"
              onClick={() => setAttempt((value) => value + 1)}
            >
              {c.catalog.retry}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="srOnly">{c.catalog.caption}</caption>
            <thead>
              <tr>
                <th scope="col" className={styles.gpuHead}>
                  {c.catalog.columns.gpu}
                </th>
                <th scope="col">{c.catalog.columns.architecture}</th>
                <th scope="col">{c.catalog.columns.vram}</th>
                <th scope="col">{c.catalog.columns.memoryBus}</th>
                <th scope="col">{c.catalog.columns.bandwidth}</th>
                <th scope="col">{c.catalog.columns.tdp}</th>
                <th scope="col">{c.catalog.columns.released}</th>
                <th scope="col" className={styles.actionHead}>
                  <span className="srOnly">{c.catalog.columns.comparison}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((gpu) => {
                const selected = selectedIds.includes(gpu.id);
                const disabled = !canAdd && !selected;
                const categoryClass =
                  gpu.category === 'workstation'
                    ? styles.badgeWorkstation
                    : gpu.category === 'datacenter'
                      ? styles.badgeDatacenter
                      : styles.badgeMining;

                return (
                  <tr key={gpu.id}>
                    <th scope="row" className={styles.gpuCell}>
                      <span className={styles.gpuText}>
                        <span className={styles.gpuNameRow}>
                          <AppLink to={gpuPath(gpu.id)} className={styles.gpuName}>
                            {gpu.name}
                          </AppLink>
                          {gpu.category !== 'consumer' && (
                            <span className={[styles.categoryBadge, categoryClass].join(' ')}>
                              {c.catalog.categories[gpu.category]}
                            </span>
                          )}
                        </span>
                        <span className={styles.gpuMeta}>
                          {gpu.series} · {gpu.year}
                        </span>
                      </span>
                    </th>
                    <td>{gpu.specs.architecture}</td>
                    <td className={styles.num}>{gpu.specs.vram} GB</td>
                    <td className={styles.num}>{gpu.specs.memoryBus}-bit</td>
                    <td className={styles.num}>{gpu.specs.bandwidth} GB/s</td>
                    <td className={styles.num}>{formatSpecValue('tdp', gpu.specs.tdp, lang)}</td>
                    <td className={styles.num}>
                      {formatSpecValue('releaseDate', gpu.specs.releaseDate, lang)}
                    </td>
                    <td className={styles.actionCell}>
                      <button
                        type="button"
                        className={styles.add}
                        onClick={() => onAdd(gpu.id)}
                        disabled={disabled || selected}
                        title={
                          selected
                            ? c.catalog.already
                            : disabled
                              ? c.catalog.full
                              : c.catalog.add(gpu.name)
                        }
                        aria-label={
                          selected
                            ? c.catalog.addedAria(gpu.name)
                            : c.catalog.compareAria(gpu.name)
                        }
                      >
                        {selected ? c.catalog.added : c.catalog.compare}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {status === 'loading' && items.length === 0 && (
            <div className={styles.message}>
              <p className={styles.messageText}>{c.catalog.loading}</p>
            </div>
          )}

          {status === 'ready' && items.length === 0 && (
            <div className={styles.message}>
              <p className={styles.messageTitle}>{c.catalog.noMatchTitle}</p>
              <p className={styles.messageText}>{c.catalog.noMatchText}</p>
            </div>
          )}
        </div>

          {items.length < total && (
            <div className={styles.more}>
              <span className={styles.moreMeta}>{c.catalog.showing(items.length, total)}</span>
              <button
                type="button"
                className="btn"
                onClick={() => setLimit((value) => value + PAGE_SIZE)}
                disabled={status === 'loading'}
              >
                {status === 'loading' ? c.catalog.loadingMore : c.catalog.showMore}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
