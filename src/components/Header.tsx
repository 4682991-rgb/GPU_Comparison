import styles from './Header.module.css';

type HeaderProps = {
  view: 'compare' | 'catalog';
  onNavigate: (view: 'compare' | 'catalog') => void;
};

export function Header({ view, onNavigate }: HeaderProps) {
  return (
    <header className={styles.header}>
      <h1 className="srOnly">GPU Compare</h1>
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
    </header>
  );
}
