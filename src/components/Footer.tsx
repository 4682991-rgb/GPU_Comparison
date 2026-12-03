import { useLanguage } from '../i18n';
import styles from './Footer.module.css';

export function Footer() {
  const { lang, setLang, c } = useLanguage();

  return (
    <footer className={styles.footer}>
      <div className={styles.brand}>
        <span className={styles.name}>GPU Compare</span>
        <span className={styles.attribution}>{c.footer.data}</span>
      </div>

      <div className={styles.lang} role="group" aria-label={c.language.label}>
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
        <span className={styles.langDivider} aria-hidden="true">
          /
        </span>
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
      </div>
    </footer>
  );
}
