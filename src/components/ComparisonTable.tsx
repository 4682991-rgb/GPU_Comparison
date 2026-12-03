import { formatSpecValue, SPEC_FIELDS } from '../data/specs';
import type { Gpu } from '../types';
import { PerformanceIndex } from './PerformanceIndex';
import styles from './ComparisonTable.module.css';

type ComparisonTableProps = {
  gpus: Gpu[];
  maxSlots: number;
};

export function ComparisonTable({ gpus, maxSlots }: ComparisonTableProps) {
  return (
    <section className={styles.section} aria-label="GPU comparison table">
      <p className="srOnly" aria-live="polite">
        {gpus.length} / {maxSlots} selected
      </p>

      {gpus.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No GPUs selected</p>
          <p className={styles.emptyText}>Pick up to five cards above to build a side-by-side comparison.</p>
        </div>
      ) : (
        <>
          <div className={styles.frame}>
            <div className={styles.wrap}>
              <table className={styles.table}>
                <caption className="srOnly">Technical specifications of selected graphics cards</caption>
                <thead className="srOnly">
                  <tr>
                    <th scope="col">Specification</th>
                    {gpus.map((gpu) => (
                      <th key={gpu.id} scope="col">
                        {gpu.fullName}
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
          </div>

          <PerformanceIndex gpus={gpus} />
        </>
      )}
    </section>
  );
}
