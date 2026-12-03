import { useLanguage } from '../i18n';
import styles from './Header.module.css';

type HeaderProps = {
  view: 'compare' | 'catalog';
  title: string;
  onNavigate: (view: 'compare' | 'catalog') => void;
};

export function Header({ view, title, onNavigate }: HeaderProps) {
  const { c } = useLanguage();

  return (
    <header className={styles.header}>
      <div className={styles.top}>
        <h1 className={styles.title}>{title}</h1>
        <nav className={styles.nav} aria-label={c.nav.label}>
          <button
            type="button"
            className={[styles.navButton, view === 'compare' ? styles.active : ''].join(' ')}
            aria-current={view === 'compare' ? 'page' : undefined}
            onClick={() => onNavigate('compare')}
          >
            {c.nav.compare}
          </button>
          <button
            type="button"
            className={[styles.navButton, view === 'catalog' ? styles.active : ''].join(' ')}
            aria-current={view === 'catalog' ? 'page' : undefined}
            onClick={() => onNavigate('catalog')}
          >
            {c.nav.database}
          </button>
        </nav>
      </div>
    </header>
  );
}
