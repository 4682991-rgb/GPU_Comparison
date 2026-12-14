import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jetbrains-mono';
import App from './App';
import { fetchGpus } from './api/client';
import { parseRoute } from './lib/routes';
import type { InitialCatalog } from './ssr';
import type { Gpu } from './types';
import './styles/global.css';

const rootElement = document.getElementById('root')!;
const hasServerHtml = rootElement.childNodes.length > 0;

async function loadInitialData(): Promise<{ gpus?: Gpu[]; catalog?: InitialCatalog }> {
  if (!hasServerHtml) return {};

  try {
    const route = parseRoute(window.location.pathname);
    const [gpusResponse, catalogResponse] = await Promise.all([
      fetchGpus({ sort: 'brand_power_desc' }),
      route.name === 'catalog'
        ? fetchGpus({ sort: 'vram_seniority', limit: 60 })
        : Promise.resolve(null),
    ]);

    return {
      gpus: gpusResponse.items,
      catalog: catalogResponse
        ? { items: catalogResponse.items, total: catalogResponse.total }
        : undefined,
    };
  } catch {
    return {};
  }
}

void loadInitialData().then(({ gpus, catalog }) => {
  createRoot(rootElement).render(
    <StrictMode>
      <App initialGpus={gpus} initialCatalog={catalog} />
    </StrictMode>,
  );
});
