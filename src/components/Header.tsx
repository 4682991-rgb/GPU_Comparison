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
      <div className={styles.topbar}>
        <span className={styles.brand}>
          <svg className={styles.logo} width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
            <rect
              x="4.5"
              y="4.5"
              width="6"
              height="6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <path
              d="M7.5 2v2.5M7.5 10.5V13M2 7.5h2.5M10.5 7.5H13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>
          <span className={styles.brandName}>GPU Compare</span>
        </span>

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

      {title && (
        <div className={styles.titleBlock}>
          <h1 className={[styles.title, view === 'compare' ? styles.titleCenter : ''].join(' ')}>
            {title}
          </h1>
        </div>
      )}
    </header>
  );
}
