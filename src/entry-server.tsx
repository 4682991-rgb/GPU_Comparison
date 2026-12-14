import { renderToString } from 'react-dom/server';
import App from './App';
import type { RenderAppOptions } from './ssr';

export function renderApp({ path, search, lang, gpus, catalog }: RenderAppOptions): string {
  return renderToString(
    <App
      initialGpus={gpus}
      initialCatalog={catalog}
      initialPath={path}
      initialSearch={search}
      initialLang={lang}
    />,
  );
}
