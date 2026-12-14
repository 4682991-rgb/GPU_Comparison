import { formatSpecValue, SPEC_FIELDS } from '../data/specs';
import { useLanguage } from '../i18n';
import { gpuPath } from '../lib/routes';
import type { Gpu } from '../types';
import { AppLink } from './AppLink';
import { PerformanceIndex } from './PerformanceIndex';
import styles from './ComparisonTable.module.css';

type ComparisonTableProps = {
  gpus: Gpu[];
  maxSlots: number;
  linkGpus?: boolean;
};

export function ComparisonTable({ gpus, maxSlots, linkGpus = true }: ComparisonTableProps) {
  const { lang, c } = useLanguage();

  return (
    <section className={styles.section} aria-label={c.table.label}>
      <p className="srOnly" aria-live="polite">
        {c.table.selected(gpus.length, maxSlots)}
      </p>

      {gpus.length === 0 ? (
        <>
          <p className={styles.hint}>{c.table.emptyText(maxSlots)}</p>
          <div className={styles.frame}>
            <div className={styles.wrap}>
              <table className={[styles.table, styles.single].join(' ')}>
                <caption className="srOnly">{c.table.caption}</caption>
                <thead>
                  <tr>
                    <th scope="col" className={styles.cornerHead}>
                      {c.table.specHead}
                    </th>
                    <th scope="col" className={styles.gpuHead}>
                      <span className="srOnly">{c.table.emptyTitle}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {SPEC_FIELDS.map((field) => (
                    <tr key={field.key} className={styles.row}>
                      <th scope="row" className={styles.labelCell}>
                        {c.spec[field.key]}
                      </th>
                      <td className={[styles.valueCell, styles.skeletonCell].join(' ')}>—</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className={styles.frame}>
            <div className={styles.wrap}>
              <table
                className={[styles.table, gpus.length === 1 ? styles.single : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                <caption className="srOnly">{c.table.caption}</caption>
                <thead>
                  <tr>
                    <th scope="col" className={styles.cornerHead}>
                      {c.table.specHead}
                    </th>
                    {gpus.map((gpu) => (
                      <th key={gpu.id} scope="col" className={styles.gpuHead} title={gpu.fullName}>
                        {linkGpus ? (
                          <AppLink to={gpuPath(gpu.id)} className={styles.gpuLink}>
                            {gpu.name}
                          </AppLink>
                        ) : (
                          gpu.name
                        )}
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
                          {c.spec[field.key]}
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
                                field.key === 'cache' ? styles.wrapCell : '',
                              ]
                                .filter(Boolean)
                                .join(' ')}
                            >
                              {Array.isArray(raw) ? (
                                raw.length > 0 ? (
                                  <span className={styles.techList}>
                                    {raw.map((tech) => (
                                      <span key={tech}>{tech}</span>
                                    ))}
                                  </span>
                                ) : (
                                  <span className={styles.techEmpty}>—</span>
                                )
                              ) : (
                                formatSpecValue(field.key, raw, lang)
                              )}
                              {isBest && (
                                <>
                                  <span className={styles.bestMark} aria-hidden="true">
                                    {field.compare === 'higher' ? '▲' : '▼'}
                                  </span>
                                  <span className="srOnly"> {c.table.best}</span>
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
