import { useEffect, useState } from 'react';
import { CatalogPage } from './components/CatalogPage';
import { ComparisonView } from './components/ComparisonView';
import { Footer } from './components/Footer';
import { GpuTicker } from './components/GpuTicker';
import { Header } from './components/Header';
import { useGpus } from './hooks/useGpus';
import { useSlotCount } from './hooks/useSlotCount';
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

function NotFound({ onBack }: { onBack: () => void }) {
  const { c } = useLanguage();

  return (
    <section className={styles.notFound} aria-labelledby="not-found-title">
      <p className={styles.errorCode}>404</p>
      <h1 id="not-found-title" className={styles.notFoundTitle}>
        {c.app.notFoundTitle}
      </h1>
      <p className={styles.notFoundText}>{c.app.notFoundText}</p>
      <div className={styles.actions}>
        <button type="button" className="btn" onClick={onBack}>
          {c.app.back}
        </button>
      </div>
    </section>
  );
}

function AppContent() {
  const { gpus, status, reload } = useGpus();
  const { lang, c } = useLanguage();
  const slotCount = useSlotCount();
  const [view, setView] = useState<View>(() => viewFromPath(window.location.pathname));
  const [compareEpoch, setCompareEpoch] = useState(0);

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
  const selectedIds = parseSelection(window.location.search, ids, slotCount);

  const addToComparison = (id: string) => {
    const selection = parseSelection(window.location.search, ids, slotCount);

    if (!selection.includes(id)) {
      const freeSlot = selection.findIndex((value) => value === null);
      if (freeSlot === -1) return;
      selection[freeSlot] = id;
    }

    const params = new URLSearchParams(window.location.search);
    params.set('gpus', serializeSelection(selection));
    navigate(`/?${params.toString().replace(/%2C/g, ',')}`);
    setCompareEpoch((value) => value + 1);
  };

  return (
    <div className={styles.site}>
      <div className={styles.page}>
        <div className={styles.topShell}>
          <Header
            view={view === 'catalog' ? 'catalog' : 'compare'}
            title={
              view === 'compare'
                ? c.header.compare
                : view === 'catalog'
                  ? c.catalog.title
                  : ''
            }
            onNavigate={navigateTo}
          />
          <div className={styles.tickerSlot}>
            <GpuTicker gpus={gpus} onPick={addToComparison} />
          </div>
        </div>

        <main className={styles.shell}>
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
              <div className={styles.actions}>
                <button type="button" className="btn" onClick={reload}>
                  {c.app.retry}
                </button>
              </div>
            </div>
          )}

          {view === 'compare' && status === 'ready' && (
            <ComparisonView key={compareEpoch} gpus={gpus} slotCount={slotCount} />
          )}

          {view === 'catalog' && status === 'ready' && (
            <CatalogPage selectedIds={selectedIds} allCount={gpus.length} onAdd={addToComparison} />
          )}

          <Footer />
        </main>
      </div>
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
