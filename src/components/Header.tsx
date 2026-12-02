import styles from './Header.module.css';

type HeaderProps = {
  view: 'compare' | 'catalog';
  gpuCount?: number;
  onNavigate: (view: 'compare' | 'catalog') => void;
};

export function Header({ view, gpuCount, onNavigate }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.shebang}>#!/usr/bin/env gpu-compare</div>

      <div className={styles.titleRow}>
        <h1 className={styles.brand}>GPU Compare — technical database</h1>
        <span className={styles.status}># {gpuCount ?? '---'} gpus · sqlite</span>
      </div>

      <div className={styles.promptRow}>
        <span className={styles.prompt}>$</span>
        <span className={styles.command}>gpu-compare</span>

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
      </div>
    </header>
  );
}
