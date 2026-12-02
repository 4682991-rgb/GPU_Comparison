import { useEffect, useState } from 'react';
import { CatalogPage } from './components/CatalogPage';
import { ComparisonView } from './components/ComparisonView';
import { Header } from './components/Header';
import { useGpus } from './hooks/useGpus';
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
  return (
    <section className={styles.notFound} aria-labelledby="not-found-title">
      <p className={styles.errorCode}>404</p>
      <h2 id="not-found-title" className={styles.notFoundTitle}>
        Page not found
      </h2>
      <p className={styles.notFoundText}>The page you are looking for does not exist.</p>
      <button type="button" className={styles.primary} onClick={onBack}>
        Back to comparison
      </button>
    </section>
  );
}

export default function App() {
  const { gpus, status, reload } = useGpus();
  const [view, setView] = useState<View>(() => viewFromPath(window.location.pathname));

  useEffect(() => {
    const handlePopState = () => setView(viewFromPath(window.location.pathname));
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.title =
      view === 'catalog'
        ? 'GPU Database — GPU Compare'
        : view === 'notFound'
          ? 'Page not found — GPU Compare'
          : 'GPU Compare — Technical Database';
  }, [view]);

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

    const params = new URLSearchParams();
    params.set('gpus', serializeSelection(selection));
    navigate(`/?${params.toString().replace(/%2C/g, ',')}`);
  };

  return (
    <div className={styles.page}>
      <main className={styles.shell}>
        <Header
          view={view === 'catalog' ? 'catalog' : 'compare'}
          gpuCount={status === 'ready' ? gpus.length : undefined}
          onNavigate={navigateTo}
        />

        {view === 'notFound' && <NotFound onBack={() => navigate('/')} />}

        {view !== 'notFound' && status === 'loading' && (
          <div className={styles.status} role="status">
            <p className={styles.statusTitle}>Loading GPU database…</p>
            <p className={styles.statusText}>Connecting to the local API.</p>
          </div>
        )}

        {view !== 'notFound' && status === 'error' && (
          <div className={styles.status} role="alert">
            <p className={styles.statusTitle}>API is unavailable</p>
            <p className={styles.statusText}>Start the API server and try again.</p>
            <button type="button" className={styles.retry} onClick={reload}>
              Retry
            </button>
          </div>
        )}

        {view === 'compare' && status === 'ready' && <ComparisonView gpus={gpus} />}

        {view === 'catalog' && status === 'ready' && (
          <CatalogPage selectedIds={selectedIds} allCount={gpus.length} onAdd={addToComparison} />
        )}

        <footer className={styles.footer}>
          <span>
            SRC: SQLITE // {status === 'ready' ? `${gpus.length} GPUS` : 'CONNECTING'} // LOCAL
          </span>
          <span>GPU COMPARE // 2026</span>
        </footer>
      </main>
    </div>
  );
}
