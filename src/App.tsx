import { useEffect, useState } from 'react';
import { CatalogPage } from './components/CatalogPage';
import { ComparisonView } from './components/ComparisonView';
import { Footer } from './components/Footer';
import { GpuPage } from './components/GpuPage';
import { GpuTicker } from './components/GpuTicker';
import { Header } from './components/Header';
import { useGpus } from './hooks/useGpus';
import { useSlotCount } from './hooks/useSlotCount';
import { LanguageProvider, useLanguage, type Lang } from './i18n';
import { parseRoute, type Route } from './lib/routes';
import { parseSelection, serializeSelection } from './lib/selection';
import { applyPageMeta } from './seo/dom';
import {
  buildCatalogMeta,
  buildCompareMeta,
  buildGpuMeta,
  buildHomeMeta,
  buildNotFoundMeta,
  DEFAULT_SITE_URL,
} from './seo/meta';
import type { InitialCatalog } from './ssr';
import type { Gpu } from './types';
import styles from './App.module.css';

type AppProps = {
  initialGpus?: Gpu[];
  initialCatalog?: InitialCatalog;
  initialPath?: string;
  initialSearch?: string;
  initialLang?: Lang;
};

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

function initialPathname(path?: string): string {
  if (path !== undefined) return path;
  return typeof window !== 'undefined' ? window.location.pathname : '/';
}

function initialQuery(search?: string): string {
  if (search !== undefined) return search;
  return typeof window !== 'undefined' ? window.location.search : '';
}

function AppContent({
  initialGpus,
  initialCatalog,
  initialPath,
  initialSearch,
}: Omit<AppProps, 'initialLang'>) {
  const { gpus, status, reload } = useGpus(initialGpus);
  const { lang, c } = useLanguage();
  const slotCount = useSlotCount();
  const [route, setRoute] = useState<Route>(() => parseRoute(initialPathname(initialPath)));
  const [compareEpoch, setCompareEpoch] = useState(0);

  useEffect(() => {
    const handlePopState = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (path: string) => {
    window.history.pushState(null, '', path);
    setRoute(parseRoute(window.location.pathname));
  };

  const navigateTo = (target: 'compare' | 'catalog') => {
    const search = window.location.search;
    navigate(target === 'catalog' ? `/catalog${search}` : `/${search}`);
  };

  const ids = gpus.map((gpu) => gpu.id);
  const search = typeof window !== 'undefined' ? window.location.search : initialQuery(initialSearch);
  const selectedIds = parseSelection(search, ids, slotCount);

  const gpu = route.name === 'gpu' ? gpus.find((item) => item.id === route.id) ?? null : null;
  const shareGpus =
    route.name === 'compareShare'
      ? route.ids.map((id) => gpus.find((item) => item.id === id) ?? null)
      : null;
  const shareValid = Boolean(shareGpus && shareGpus.every((item) => item !== null));

  const missingRoute =
    status === 'ready' &&
    ((route.name === 'gpu' && !gpu) || (route.name === 'compareShare' && !shareValid));
  const showNotFound = route.name === 'notFound' || missingRoute;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const siteUrl = DEFAULT_SITE_URL;

    if (route.name === 'notFound' || missingRoute) {
      applyPageMeta(buildNotFoundMeta(lang, siteUrl, window.location.pathname));
      return;
    }
    if (route.name === 'gpu') {
      if (!gpu) return;
      applyPageMeta(buildGpuMeta(gpu, lang, siteUrl));
      return;
    }
    if (route.name === 'compareShare') {
      if (!shareGpus || !shareGpus.every((item): item is Gpu => item !== null)) return;
      applyPageMeta(buildCompareMeta(shareGpus, lang, siteUrl));
      return;
    }
    if (route.name === 'catalog') {
      if (status !== 'ready' && gpus.length === 0) return;
      applyPageMeta(buildCatalogMeta(lang, siteUrl, gpus.length));
      return;
    }
    applyPageMeta(buildHomeMeta(lang, siteUrl));
  }, [route, lang, status, gpus, gpu, shareGpus, shareValid, missingRoute]);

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

  const headerView = route.name === 'catalog' ? 'catalog' : route.name === 'gpu' ? 'gpu' : 'compare';
  const headerTitle = showNotFound
    ? ''
    : route.name === 'compare'
      ? c.header.compare
      : route.name === 'catalog'
        ? c.catalog.title
        : route.name === 'gpu'
          ? gpu?.name ?? ''
          : shareGpus
            ? shareGpus
                .filter((item): item is Gpu => item !== null)
                .map((item) => item.name)
                .join(' vs ')
            : '';

  return (
    <div className={styles.site}>
      <div className={styles.page}>
        <div className={styles.topShell}>
          <Header view={headerView} title={headerTitle} onNavigate={navigateTo} />
          <div className={styles.tickerSlot}>
            <GpuTicker gpus={gpus} onPick={addToComparison} />
          </div>
        </div>

        <main className={styles.shell}>
          {showNotFound && <NotFound onBack={() => navigate('/')} />}

          {!showNotFound && status === 'loading' && (
            <div className={styles.status} role="status">
              <p className={styles.statusTitle}>{c.app.loadingTitle}</p>
              <p className={styles.statusText}>{c.app.loadingText}</p>
            </div>
          )}

          {!showNotFound && status === 'error' && (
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

          {!showNotFound && status === 'ready' && route.name === 'compare' && (
            <ComparisonView
              key={compareEpoch}
              gpus={gpus}
              slotCount={slotCount}
              initialSearch={search}
            />
          )}

          {!showNotFound && status === 'ready' && route.name === 'compareShare' && (
            <ComparisonView
              key={compareEpoch}
              gpus={gpus}
              slotCount={slotCount}
              initialIds={route.ids}
              initialSearch={search}
            />
          )}

          {!showNotFound && status === 'ready' && route.name === 'catalog' && (
            <CatalogPage
              selectedIds={selectedIds}
              allCount={gpus.length}
              onAdd={addToComparison}
              initialItems={initialCatalog?.items}
              initialTotal={initialCatalog?.total}
            />
          )}

          {!showNotFound && status === 'ready' && route.name === 'gpu' && gpu && (
            <GpuPage gpu={gpu} allGpus={gpus} onAdd={addToComparison} />
          )}

          <Footer />
        </main>
      </div>
    </div>
  );
}

export default function App(props: AppProps = {}) {
  const { initialLang, ...rest } = props;
  return (
    <LanguageProvider initialLang={initialLang}>
      <AppContent {...rest} />
    </LanguageProvider>
  );
}
