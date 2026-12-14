import { useLanguage } from '../i18n';
import styles from './Footer.module.css';

export function Footer() {
  const { c } = useLanguage();

  return (
    <footer className={styles.footer}>
      <div className={styles.brand}>
        <span className={styles.name}>GPU Compare</span>
        <span className={styles.attribution}>{c.footer.data}</span>
      </div>
    </footer>
  );
}
