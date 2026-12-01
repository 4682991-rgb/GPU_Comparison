import styles from './Header.module.css';

type HeaderProps = {
  view: 'compare' | 'catalog';
  onNavigate: () => void;
};

export function Header({ view, onNavigate }: HeaderProps) {
  return (
    <header className={styles.header}>
      <h1 className={styles.brand}>GPU Compare</h1>
      <button
        type="button"
        className={styles.badge}
        onClick={onNavigate}
        aria-label={view === 'compare' ? 'Open GPU database' : 'Back to compare'}
      >
        {view === 'compare' ? 'Database' : 'Compare'}
      </button>
    </header>
  );
}
