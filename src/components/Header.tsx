import styles from './Header.module.css';

type HeaderProps = {
  view: 'compare' | 'catalog';
  gpuCount?: number;
  onNavigate: (view: 'compare' | 'catalog') => void;
};

export function Header({ view, gpuCount, onNavigate }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.brandBlock}>
        <h1 className={styles.brand}>GPU Compare</h1>
        <span className={styles.tagline}>// Technical database</span>
      </div>

      <div className={styles.right}>
        <nav className={styles.nav} aria-label="Primary">
          <button
            type="button"
            className={[styles.navButton, view === 'compare' ? styles.active : ''].join(' ')}
            aria-current={view === 'compare' ? 'page' : undefined}
            onClick={() => onNavigate('compare')}
          >
            Compare
          </button>
          <button
            type="button"
            className={[styles.navButton, view === 'catalog' ? styles.active : ''].join(' ')}
            aria-current={view === 'catalog' ? 'page' : undefined}
            onClick={() => onNavigate('catalog')}
          >
            Database
          </button>
        </nav>

        <span className={styles.status}>
          <span className={styles.dot} aria-hidden="true" />
          {gpuCount ?? '---'} GPUs
        </span>
      </div>
    </header>
  );
}
