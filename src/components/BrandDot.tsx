import type { Brand } from '../types';
import styles from './BrandDot.module.css';

export function BrandDot({ brand }: { brand: Brand }) {
  return <span className={`${styles.dot} ${styles[brand.toLowerCase()]}`} aria-hidden="true" />;
}
