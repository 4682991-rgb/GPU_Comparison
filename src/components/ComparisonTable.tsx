import { formatSpecValue, SPEC_FIELDS } from '../data/specs';
import type { Gpu } from '../types';
import { PerformanceIndex } from './PerformanceIndex';
import styles from './ComparisonTable.module.css';

type ComparisonTableProps = {
  gpus: Gpu[];
  maxSlots: number;
  onRemove: (id: string) => void;
  onClearAll: () => void;
};

export function ComparisonTable({ gpus, maxSlots, onRemove, onClearAll }: ComparisonTableProps) {
  return (
    <section className={styles.section} aria-labelledby="comparison-heading">
      <div className={styles.head}>
        <h2 id="comparison-heading" className={styles.title}>
          Comparison Table
        </h2>
        <div className={styles.headRight}>
          <span className={styles.meta}>
            {gpus.length} / {maxSlots} selected
          </span>
          {gpus.length > 0 && (
            <button type="button" className={styles.clearAll} onClick={onClearAll}>
              Clear all
            </button>
          )}
        </div>
      </div>

      {gpus.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No GPUs selected</p>
          <p className={styles.emptyText}>Pick up to five cards above to build a side-by-side comparison.</p>
        </div>
      ) : (
        <>
          <div className={styles.wrap}>
            <table className={styles.table}>
              <caption className="srOnly">Technical specifications of selected graphics cards</caption>
              <thead>
                <tr>
                  <th scope="col" className={styles.cornerCell}>
                    <span className={styles.cornerLabel}>Spec</span>
                  </th>
                  {gpus.map((gpu, columnIndex) => (
                    <th
                      key={gpu.id}
                      scope="col"
                      className={[styles.gpuHeadCell, columnIndex % 2 === 1 ? styles.columnAlt : '']
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <span className={styles.chip}>
                        <span className={styles.chipName}>{gpu.name}</span>
                        <button
                          type="button"
                          className={styles.chipRemove}
                          onClick={() => onRemove(gpu.id)}
                          aria-label={`Remove ${gpu.fullName} from comparison`}
                        >
                          <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
                            <path d="M1 1l6 6M7 1L1 7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                          </svg>
                        </button>
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SPEC_FIELDS.map((field) => {
                  const values = gpus.map((gpu) => gpu.specs[field.key]);
                  const numbers = values.filter((value): value is number => typeof value === 'number');
                  const canCompare =
                    field.compare !== undefined && gpus.length > 1 && numbers.length === values.length;

                  const best = canCompare
                    ? field.compare === 'higher'
                      ? Math.max(...numbers)
                      : Math.min(...numbers)
                    : null;
                  const allEqual = best !== null && numbers.every((value) => value === best);

                  return (
                    <tr key={field.key} className={styles.row}>
                      <th scope="row" className={styles.labelCell}>
                        {field.label}
                      </th>
                      {gpus.map((gpu, columnIndex) => {
                        const raw = gpu.specs[field.key];
                        const isBest = best !== null && !allEqual && raw === best;

                        return (
                          <td
                            key={gpu.id}
                            className={[
                              styles.valueCell,
                              columnIndex % 2 === 1 ? styles.columnAlt : '',
                              isBest ? styles.bestCell : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                          >
                            {formatSpecValue(field.key, raw)}
                            {isBest && (
                              <>
                                <span className={styles.bestMark} aria-hidden="true">
                                  {field.compare === 'higher' ? '▲' : '▼'}
                                </span>
                                <span className="srOnly"> (best in comparison)</span>
                              </>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <PerformanceIndex gpus={gpus} />
        </>
      )}
    </section>
  );
}
