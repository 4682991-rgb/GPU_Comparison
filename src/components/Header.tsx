import { useLanguage } from '../i18n';
import styles from './Header.module.css';

type HeaderProps = {
  view: 'compare' | 'catalog' | 'gpu';
  title: string;
  onNavigate: (view: 'compare' | 'catalog') => void;
};

export function Header({ view, title, onNavigate }: HeaderProps) {
  const { lang, setLang, c } = useLanguage();

  return (
    <header className={styles.header}>
      <div className={styles.topbar}>
        <span className={styles.brand}>
          <svg className={styles.logo} width="18" height="18" viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="16" r="13.2" fill="none" stroke="currentColor" strokeWidth="2" />
            <g fill="currentColor">
              <path d="M16.6 12.8C14.8 11 13 8.6 13 5.8C16 6.2 18.6 8.4 19.8 11.8C18.8 12.4 17.7 12.7 16.6 12.8Z" />
              <path d="M16.6 12.8C14.8 11 13 8.6 13 5.8C16 6.2 18.6 8.4 19.8 11.8C18.8 12.4 17.7 12.7 16.6 12.8Z" transform="rotate(60 16 16)" />
              <path d="M16.6 12.8C14.8 11 13 8.6 13 5.8C16 6.2 18.6 8.4 19.8 11.8C18.8 12.4 17.7 12.7 16.6 12.8Z" transform="rotate(120 16 16)" />
              <path d="M16.6 12.8C14.8 11 13 8.6 13 5.8C16 6.2 18.6 8.4 19.8 11.8C18.8 12.4 17.7 12.7 16.6 12.8Z" transform="rotate(180 16 16)" />
              <path d="M16.6 12.8C14.8 11 13 8.6 13 5.8C16 6.2 18.6 8.4 19.8 11.8C18.8 12.4 17.7 12.7 16.6 12.8Z" transform="rotate(240 16 16)" />
              <path d="M16.6 12.8C14.8 11 13 8.6 13 5.8C16 6.2 18.6 8.4 19.8 11.8C18.8 12.4 17.7 12.7 16.6 12.8Z" transform="rotate(300 16 16)" />
            </g>
            <circle cx="16" cy="16" r="3.7" fill="var(--bg)" stroke="currentColor" strokeWidth="2" />
            <circle cx="16" cy="16" r="1.3" fill="currentColor" />
          </svg>
          <span className={styles.brandName}>GPU Compare</span>
        </span>

        {title && <h1 className={styles.title}>{title}</h1>}

        <div className={styles.right}>
          <div className={styles.lang} role="group" aria-label={c.language.label}>
            <button
              type="button"
              className={styles.langButton}
              aria-pressed={lang === 'en'}
              aria-label={c.language.en}
              lang="en"
              onClick={() => setLang('en')}
            >
              en
            </button>
            <span className={styles.langDivider} aria-hidden="true">
              /
            </span>
            <button
              type="button"
              className={styles.langButton}
              aria-pressed={lang === 'ru'}
              aria-label={c.language.ru}
              lang="ru"
              onClick={() => setLang('ru')}
            >
              ru
            </button>
          </div>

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
      </div>
    </header>
  );
}
