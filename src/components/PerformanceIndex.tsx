import type { Gpu } from '../types';
import { BrandDot } from './BrandDot';
import styles from './PerformanceIndex.module.css';

export function PerformanceIndex({ gpus }: { gpus: Gpu[] }) {
  if (gpus.length < 2) return null;

  const fastest = Math.max(...gpus.map((gpu) => gpu.specs.fp32));
  if (!Number.isFinite(fastest) || fastest <= 0) return null;

  const rows = [...gpus].sort((a, b) => b.specs.fp32 - a.specs.fp32);

  return (
    <section className={styles.index} aria-labelledby="performance-index-heading">
      <div className={styles.head}>
        <h3 id="performance-index-heading" className={styles.title}>
          FP32 Performance Index
        </h3>
        <span className={styles.meta}>Fastest selected GPU = 100%</span>
      </div>

      <ul className={styles.rows} aria-label="FP32 performance index">
        {rows.map((gpu) => {
          const percent = Math.max(1, Math.round((gpu.specs.fp32 / fastest) * 100));

          return (
            <li key={gpu.id} className={styles.row}>
              <span className={styles.name}>
                <BrandDot brand={gpu.brand} />
                <span className={styles.nameText}>{gpu.name}</span>
              </span>
              <span className={styles.track} aria-hidden="true">
                <span className={styles.fill} style={{ width: `${percent}%` }} />
              </span>
              <span className={styles.value}>
                <span className={styles.percent}>{percent}%</span>
                <span className={styles.fp32}>{gpu.specs.fp32} TFLOPS</span>
              </span>
            </li>
          );
        })}
      </ul>

      <p className={styles.note}>Relative single-precision (FP32) compute peak, not a gaming benchmark.</p>
    </section>
  );
}
