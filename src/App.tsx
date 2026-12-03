import { useEffect, useState } from 'react';
import { CatalogPage } from './components/CatalogPage';
import { ComparisonView } from './components/ComparisonView';
import { Header } from './components/Header';
import { useGpus } from './hooks/useGpus';
import { LanguageProvider, useLanguage } from './i18n';
import { parseSelection, serializeSelection } from './lib/selection';
import styles from './App.module.css';

type View = 'compare' | 'catalog' | 'notFound';

function viewFromPath(pathname: string): View {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return 'compare';
  if (path === '/catalog') return 'catalog';
  return 'notFound';
}

function LanguageSwitcher() {
  const { lang, setLang, c } = useLanguage();

  return (
    <div className={styles.langSwitch} role="group" aria-label={c.language.label}>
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
  );
}

function NotFound({ onBack }: { onBack: () => void }) {
  const { c } = useLanguage();

  return (
    <section className={styles.notFound} aria-labelledby="not-found-title">
      <p className={styles.errorCode}>404</p>
      <h2 id="not-found-title" className={styles.notFoundTitle}>
        {c.app.notFoundTitle}
      </h2>
      <p className={styles.notFoundText}>{c.app.notFoundText}</p>
      <button type="button" className={styles.primary} onClick={onBack}>
        {c.app.back}
      </button>
    </section>
  );
}

function AppContent() {
  const { gpus, status, reload } = useGpus();
  const { lang, c } = useLanguage();
  const [view, setView] = useState<View>(() => viewFromPath(window.location.pathname));

  useEffect(() => {
    const handlePopState = () => setView(viewFromPath(window.location.pathname));
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.title =
      view === 'catalog'
        ? c.app.titleCatalog
        : view === 'notFound'
          ? c.app.titleNotFound
          : c.app.titleCompare;
  }, [view, lang]);

  const navigate = (path: string) => {
    window.history.pushState(null, '', path);
    setView(viewFromPath(window.location.pathname));
  };

  const navigateTo = (target: 'compare' | 'catalog') => {
    const search = window.location.search;
    navigate(target === 'catalog' ? `/catalog${search}` : `/${search}`);
  };

  const ids = gpus.map((gpu) => gpu.id);
  const selectedIds = parseSelection(window.location.search, ids);

  const addToComparison = (id: string) => {
    const selection = parseSelection(window.location.search, ids);

    if (!selection.includes(id)) {
      const freeSlot = selection.findIndex((value) => value === null);
      if (freeSlot === -1) return;
      selection[freeSlot] = id;
    }

    const params = new URLSearchParams(window.location.search);
    params.set('gpus', serializeSelection(selection));
    navigate(`/?${params.toString().replace(/%2C/g, ',')}`);
  };

  return (
    <div className={styles.page}>
      <main className={styles.shell}>
        <Header
          view={view === 'catalog' ? 'catalog' : 'compare'}
          title={
            view === 'compare'
              ? c.header.compare
              : view === 'catalog'
                ? c.catalog.title
                : 'GPU Compare'
          }
          onNavigate={navigateTo}
        />

        {view === 'notFound' && <NotFound onBack={() => navigate('/')} />}

        {view !== 'notFound' && status === 'loading' && (
          <div className={styles.status} role="status">
            <p className={styles.statusTitle}>{c.app.loadingTitle}</p>
            <p className={styles.statusText}>{c.app.loadingText}</p>
          </div>
        )}

        {view !== 'notFound' && status === 'error' && (
          <div className={styles.status} role="alert">
            <p className={styles.statusTitle}>{c.app.errorTitle}</p>
            <p className={styles.statusText}>{c.app.errorText}</p>
            <button type="button" className={styles.retry} onClick={reload}>
              {c.app.retry}
            </button>
          </div>
        )}

        {view === 'compare' && status === 'ready' && <ComparisonView gpus={gpus} />}

        {view === 'catalog' && status === 'ready' && (
          <CatalogPage selectedIds={selectedIds} allCount={gpus.length} onAdd={addToComparison} />
        )}

        <LanguageSwitcher />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
