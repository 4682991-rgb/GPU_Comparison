import { useLanguage } from '../i18n';
import { comparePath, gpuPath } from '../lib/routes';
import type { Gpu } from '../types';
import { AppLink } from './AppLink';
import { ComparisonTable } from './ComparisonTable';
import styles from './GpuPage.module.css';

type GpuPageProps = {
  gpu: Gpu;
  allGpus: Gpu[];
  onAdd: (id: string) => void;
};

function pickRelated(gpu: Gpu, allGpus: Gpu[], limit = 6): Gpu[] {
  const score = (item: Gpu) => {
    let value = 0;
    if (item.brand === gpu.brand) value += 4;
    if (item.series === gpu.series) value += 3;
    if (item.specs.architecture === gpu.specs.architecture) value += 2;
    if (item.category === gpu.category) value += 1;
    return value;
  };

  return allGpus
    .filter((item) => item.id !== gpu.id)
    .sort((a, b) => score(b) - score(a) || b.specs.fp32 - a.specs.fp32 || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export function GpuPage({ gpu, allGpus, onAdd }: GpuPageProps) {
  const { c } = useLanguage();
  const related = pickRelated(gpu, allGpus);

  return (
    <article className={styles.page}>
      <nav className={styles.breadcrumbs} aria-label={c.gpuPage.breadcrumbLabel}>
        <AppLink to="/">{c.nav.compare}</AppLink>
        <span aria-hidden="true">/</span>
        <AppLink to="/catalog">{c.nav.database}</AppLink>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{gpu.name}</span>
      </nav>

      <header className={styles.summary}>
        <p className={styles.metaLine}>
          <span>{gpu.brand}</span>
          <span>{gpu.series}</span>
          <span>{c.catalog.categories[gpu.category]}</span>
          <span>{gpu.year}</span>
        </p>
        {gpu.fullName && gpu.fullName !== gpu.name && (
          <p className={styles.fullName}>{gpu.fullName}</p>
        )}
        <div className={styles.actions}>
          <button type="button" className="btn" onClick={() => onAdd(gpu.id)}>
            {c.gpuPage.compare}
          </button>
        </div>
      </header>

      <h2 className={styles.sectionTitle}>{c.gpuPage.specsTitle}</h2>
      <ComparisonTable gpus={[gpu]} maxSlots={1} linkGpus={false} />

      {related.length > 0 && (
        <section className={styles.related} aria-labelledby="related-gpus-title">
          <h2 id="related-gpus-title" className={styles.sectionTitle}>
            {c.gpuPage.relatedTitle}
          </h2>
          <ul className={styles.relatedList}>
            {related.map((item) => (
              <li key={item.id} className={styles.relatedItem}>
                <span className={styles.relatedMain}>
                  <AppLink to={gpuPath(item.id)} className={styles.relatedName}>
                    {item.name}
                  </AppLink>
                  <span className={styles.relatedMeta}>
                    {item.brand} · {item.specs.architecture} · {item.specs.vram} GB · {item.year}
                  </span>
                </span>
                <AppLink
                  to={comparePath([gpu.id, item.id])}
                  className={styles.relatedCompare}
                  aria-label={c.gpuPage.relatedCompareAria(gpu.name, item.name)}
                >
                  {c.gpuPage.relatedCompare}
                </AppLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
