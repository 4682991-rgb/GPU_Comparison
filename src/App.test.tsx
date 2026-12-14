import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { SPEC_FIELDS } from './data/specs';
import { installFetchMock, TEST_GPUS } from './test/mockApi';

let restoreFetch: () => void;

const THREE_GPUS = 'rtx-3080-10gb,rtx-4070-ti,rx-7900-xtx';

function setUrl(path: string) {
  window.history.replaceState(null, '', path);
}

function withSelection(ids = THREE_GPUS) {
  setUrl(`/?gpus=${ids}`);
}

beforeEach(() => {
  setUrl('/');
  window.localStorage.clear();
  window.localStorage.setItem('gpu-compare-lang', 'en');
  restoreFetch = installFetchMock();
});

afterEach(() => {
  restoreFetch();
});

describe('GPU comparison', () => {
  it('starts with five empty slots and a skeleton table', async () => {
    render(<App />);

    expect(await screen.findByText('0 / 5 selected')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Select a card' })).toHaveLength(5);
    expect(screen.queryAllByRole('button', { name: /Change selection/i })).toHaveLength(0);

    const table = screen.getByRole('table', {
      name: 'Technical specifications of selected graphics cards',
    });
    expect(within(table).getAllByRole('columnheader')).toHaveLength(2);
    const cells = within(table).getAllByRole('cell');
    expect(cells).toHaveLength(SPEC_FIELDS.length);
    expect(cells.every((cell) => cell.textContent === '—')).toBe(true);
    expect(screen.queryByRole('list', { name: 'FP32 performance index' })).toBeNull();
  });

  it('adds a GPU from the ticker to the first empty slot', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('0 / 5 selected');

    await user.click(screen.getByRole('button', { name: 'Add RTX 4090 to comparison' }));

    expect(await screen.findByText('1 / 5 selected')).toBeTruthy();
    const slots = screen.getByRole('region', { name: 'GPU selection' });
    expect(within(slots).getByRole('button', { name: /RTX 4090/ })).toBeTruthy();
    expect(window.location.search).toContain('gpus=rtx-4090');
  });

  it('adds a ticker GPU while already comparing', async () => {
    withSelection('rtx-4080-super');
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('1 / 5 selected');

    await user.click(screen.getByRole('button', { name: 'Add RTX 5090 to comparison' }));

    expect(await screen.findByText('2 / 5 selected')).toBeTruthy();
    expect(window.location.search).toContain('rtx-5090');
  });

  it('shows four slots on mobile', async () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query === '(max-width: 640px)',
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as typeof window.matchMedia;

    try {
      render(<App />);
      expect(await screen.findByText('0 / 4 selected')).toBeTruthy();
      expect(screen.getAllByRole('button', { name: 'Select a card' })).toHaveLength(4);
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it('switches the interface to Russian and back', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('0 / 5 selected');

    await user.click(screen.getByRole('button', { name: 'Русский' }));

    expect(screen.getByRole('button', { name: 'Каталог' })).toBeTruthy();
    expect(await screen.findByText('0 / 5 выбрано')).toBeTruthy();
    expect(screen.getByText('Архитектура')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Выбрать карту' })).toHaveLength(5);

    await user.click(screen.getByRole('button', { name: 'English' }));

    expect(screen.getByRole('button', { name: 'Catalog' })).toBeTruthy();
    expect(await screen.findByText('0 / 5 selected')).toBeTruthy();
    expect(screen.getByText('Architecture')).toBeTruthy();
  });

  it('marks the best value in each comparable row', async () => {
    withSelection();
    render(<App />);
    await screen.findByText('3 / 5 selected');

    expect(screen.getByText('24 GB').closest('td')?.textContent).toContain('▲');
    expect(screen.getByText('285 W').closest('td')?.textContent).toContain('▼');
    expect(screen.getByText('Ampere').closest('td')?.textContent).not.toMatch(/[▲▼]/);
  });

  it('shows NVIDIA tensor core counts', async () => {
    withSelection();
    render(<App />);
    await screen.findByText('3 / 5 selected');

    const table = screen.getByRole('table', {
      name: 'Technical specifications of selected graphics cards',
    });
    const row = within(table)
      .getAllByRole('row')
      .find((item) => within(item).queryByText('Tensor Cores'));
    expect(row).toBeTruthy();
    expect(within(row as HTMLElement).getByText('272')).toBeTruthy();
    expect(within(row as HTMLElement).getByText('240')).toBeTruthy();
  });

  it('shows technologies as the last row', async () => {
    withSelection();
    render(<App />);
    await screen.findByText('3 / 5 selected');

    const table = screen.getByRole('table', {
      name: 'Technical specifications of selected graphics cards',
    });
    const rows = within(table).getAllByRole('row');
    const lastRow = rows[rows.length - 1];

    expect(within(lastRow).getByText('Technologies')).toBeTruthy();
    expect(within(lastRow).getAllByText('DLSS').length).toBeGreaterThan(0);
    expect(within(lastRow).queryByText('XeSS')).toBeNull();
  });

  it('renders the FP32 index sorted by relative performance', async () => {
    withSelection();
    render(<App />);
    await screen.findByText('3 / 5 selected');

    const list = screen.getByRole('list', { name: 'FP32 performance index' });
    const items = within(list).getAllByRole('listitem');

    expect(items).toHaveLength(3);
    expect(items[0].textContent).toContain('RX 7900 XTX');
    expect(items[0].textContent).toContain('100%');
    expect(items[0].textContent).toContain('61.4 TFLOPS');
    expect(items[1].textContent).toContain('RTX 4070 Ti');
    expect(items[1].textContent).toContain('65%');
    expect(items[2].textContent).toContain('RTX 3080 10GB');
    expect(items[2].textContent).toContain('49%');
  });

  it('hides the FP32 index when a single GPU is selected', async () => {
    setUrl('/?gpus=rtx-5090');
    render(<App />);
    await screen.findByText('1 / 5 selected');

    expect(screen.queryByRole('list', { name: 'FP32 performance index' })).toBeNull();
  });

  it('filters the dropdown and adds a GPU', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('0 / 5 selected');

    await user.click(screen.getAllByRole('button', { name: 'Select a card' })[0]);
    const search = screen.getByRole('combobox');

    await user.type(search, '770');
    expect(screen.queryByRole('option', { name: /RTX 3060/ })).toBeNull();

    await user.click(screen.getByRole('option', { name: /Arc A770/ }));

    expect(screen.getByText('1 / 5 selected')).toBeTruthy();
    const slots = screen.getByRole('region', { name: 'GPU selection' });
    expect(within(slots).getByRole('button', { name: /Arc A770 16GB/i })).toBeTruthy();
  });

  it('orders picker options by brand and then by FP32 power', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('0 / 5 selected');

    await user.click(screen.getAllByRole('button', { name: 'Select a card' })[0]);
    const options = screen.getAllByRole('option');

    expect(options[0].textContent).toContain('RTX 5090');
    expect(options.slice(0, 5).some((option) => option.textContent?.includes('RTX 4090'))).toBe(true);
    expect(options[options.length - 1].textContent).toContain('CMP');
  });

  it('shows a not found page for unknown routes', async () => {
    setUrl('/missing');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy();
    expect(document.title).toContain('Page not found');

    await user.click(screen.getByRole('button', { name: 'Back to comparison' }));

    expect(window.location.pathname).toBe('/');
    expect(await screen.findByText('0 / 5 selected')).toBeTruthy();
  });

  it('removes a GPU from the comparison', async () => {
    withSelection();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('3 / 5 selected');

    await user.click(screen.getByRole('button', { name: 'Clear GPU 2' }));

    expect(screen.getByText('2 / 5 selected')).toBeTruthy();
    const table = screen.getByRole('table', {
      name: 'Technical specifications of selected graphics cards',
    });
    expect(within(table).queryByText('RTX 4070 Ti')).toBeNull();
  });

  it('restores the selection from the URL', async () => {
    setUrl('/?gpus=rtx-3060-12gb');
    render(<App />);

    expect(await screen.findByText('1 / 5 selected')).toBeTruthy();
    expect(screen.getAllByText('RTX 3060 12GB').length).toBeGreaterThan(0);
  });

  it('writes the selection to the URL when it changes', async () => {
    withSelection();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('3 / 5 selected');

    await user.click(screen.getByRole('button', { name: 'Clear GPU 3' }));
    await user.click(screen.getByRole('button', { name: 'Clear GPU 2' }));
    await user.click(screen.getByRole('button', { name: 'Clear GPU 1' }));

    await waitFor(() => expect(window.location.search).toBe('?gpus='));
  });
});

describe('GPU database page', () => {
  it('opens from the header and returns to the comparison', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('0 / 5 selected');

    await user.click(screen.getByRole('button', { name: 'Catalog' }));

    expect(await screen.findByRole('heading', { name: 'GPU Catalog' })).toBeTruthy();
    expect(window.location.pathname).toBe('/catalog');
    expect(window.location.search).toBe('');

    await user.click(screen.getByRole('button', { name: 'Compare' }));
    expect(await screen.findByText('0 / 5 selected')).toBeTruthy();
    expect(window.location.pathname).toBe('/');
  });

  it('loads more catalog rows on demand', async () => {
    setUrl('/catalog');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText(`Showing 60 of ${TEST_GPUS.length}`)).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Show more' }));

    expect(await screen.findByText(`Showing 120 of ${TEST_GPUS.length}`)).toBeTruthy();
  });

  it('filters catalog rows by maximum VRAM', async () => {
    setUrl('/catalog');
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText(`${TEST_GPUS.length} GPUs`);

    const all = screen.getByRole('checkbox', { name: 'All' }) as HTMLInputElement;
    const twelve = screen.getByRole('checkbox', { name: '12 GB' }) as HTMLInputElement;
    const eight = screen.getByRole('checkbox', { name: '8 GB' }) as HTMLInputElement;

    expect(all.checked).toBe(true);

    await user.click(twelve);

    const expected = TEST_GPUS.filter((gpu) => gpu.specs.vram <= 12).length;
    expect(await screen.findByText(`${expected} of ${TEST_GPUS.length} GPUs`)).toBeTruthy();
    expect(twelve.checked).toBe(true);
    expect(all.checked).toBe(false);

    await user.click(eight);

    const expectedEight = TEST_GPUS.filter((gpu) => gpu.specs.vram <= 8).length;
    expect(await screen.findByText(`${expectedEight} of ${TEST_GPUS.length} GPUs`)).toBeTruthy();
    expect(eight.checked).toBe(true);
    expect(twelve.checked).toBe(false);

    const over32 = screen.getByRole('checkbox', { name: 'Over 32GB' }) as HTMLInputElement;
    await user.click(over32);

    const expectedOver = TEST_GPUS.filter((gpu) => gpu.specs.vram > 32).length;
    expect(await screen.findByText(`${expectedOver} of ${TEST_GPUS.length} GPUs`)).toBeTruthy();
    expect(over32.checked).toBe(true);
    expect(eight.checked).toBe(false);
  });

  it('shows category badges for professional cards', async () => {
    setUrl('/catalog');
    const user = userEvent.setup();
    render(<App />);

    const catalogSection = await screen.findByRole('region', { name: 'GPU Catalog' });
    await screen.findByText(`${TEST_GPUS.length} GPUs`);

    await user.type(within(catalogSection).getByLabelText('Search GPUs'), 'Tesla V100 PCIe 16GB');

    expect(await within(catalogSection).findByText('Tesla V100 PCIe 16GB')).toBeTruthy();
    expect(within(catalogSection).getByText('Data center')).toBeTruthy();
  });

  it('searches on the server and adds a GPU to the comparison', async () => {
    setUrl('/catalog');
    const user = userEvent.setup();
    render(<App />);

    const catalogSection = await screen.findByRole('region', { name: 'GPU Catalog' });
    expect(within(catalogSection).getByText(`${TEST_GPUS.length} GPUs`)).toBeTruthy();

    await user.type(screen.getByLabelText('Search GPUs'), '9070');
    const matches = TEST_GPUS.filter((gpu) =>
      [gpu.name, gpu.fullName, gpu.brand, gpu.series, gpu.specs.architecture]
        .join(' ')
        .toLowerCase()
        .includes('9070'),
    ).length;
    expect(await screen.findByText(`${matches} of ${TEST_GPUS.length} GPUs`)).toBeTruthy();
    expect(within(catalogSection).getByText('RX 9070 XT')).toBeTruthy();
    expect(within(catalogSection).getByText('RX 9070')).toBeTruthy();
    expect(within(catalogSection).queryByText('RTX 5090')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Compare RX 9070 XT' }));

    expect(await screen.findByText('1 / 5 selected')).toBeTruthy();
    expect(window.location.pathname).toBe('/');
    expect(window.location.search).toContain('rx-9070-xt');
  });

  it('opens a GPU page from a catalog row and returns to comparison', async () => {
    setUrl('/catalog');
    const user = userEvent.setup();
    render(<App />);

    const catalogSection = await screen.findByRole('region', { name: 'GPU Catalog' });
    await user.type(within(catalogSection).getByLabelText('Search GPUs'), '9070');
    await within(catalogSection).findByText('RX 9070 XT');

    await user.click(within(catalogSection).getByRole('link', { name: 'RX 9070 XT' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'RX 9070 XT' }),
    ).toBeTruthy();
    expect(window.location.pathname).toBe('/gpu/rx-9070-xt');
    expect(document.title).toContain('RX 9070 XT');
  });
});

describe('SEO pages and share routes', () => {
  it('renders a GPU page with specs, related links, and compare action', async () => {
    setUrl('/gpu/rtx-4090');
    const user = userEvent.setup();
    render(<App />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'RTX 4090' }),
    ).toBeTruthy();
    expect(document.title).toBe('NVIDIA RTX 4090 specs — GPU Compare');
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://gpuinside.com/gpu/rtx-4090',
    );

    expect(screen.getByRole('heading', { name: 'Specifications' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Related GPUs' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /^Compare RTX 4090 vs/ }).length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Compare this GPU' }));

    expect(await screen.findByText('1 / 5 selected')).toBeTruthy();
    expect(window.location.pathname).toBe('/');
    expect(window.location.search).toBe('?gpus=rtx-4090');
  });

  it('renders a shared comparison from /compare/... and keeps the path in sync', async () => {
    setUrl('/compare/rtx-4090-vs-rx-7900-xtx');
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('2 / 5 selected')).toBeTruthy();
    expect(
      screen.getByRole('heading', { level: 1, name: 'RTX 4090 vs RX 7900 XTX' }),
    ).toBeTruthy();
    expect(document.title).toBe('Compare RTX 4090 vs RX 7900 XTX — GPU Compare');
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://gpuinside.com/compare/rtx-4090-vs-rx-7900-xtx',
    );

    const table = screen.getByRole('table', {
      name: 'Technical specifications of selected graphics cards',
    });
    expect(within(table).getByText('RTX 4090')).toBeTruthy();
    expect(within(table).getByText('RX 7900 XTX')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Clear GPU 2' }));
    expect(window.location.pathname).toBe('/compare/rtx-4090');
    expect(window.location.search).toBe('');
  });

  it('copies the shareable comparison link', async () => {
    setUrl('/compare/rtx-4090-vs-rx-7900-xtx');
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    const originalClipboard = navigator.clipboard;
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    try {
      render(<App />);
      await screen.findByText('2 / 5 selected');

      await user.click(screen.getByRole('button', { name: 'Copy link' }));

      await waitFor(() =>
        expect(writeText).toHaveBeenCalledWith(
          expect.stringMatching(/\/compare\/rtx-4090-vs-rx-7900-xtx$/),
        ),
      );
      expect(await screen.findByText('Link copied')).toBeTruthy();
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        value: originalClipboard,
        configurable: true,
      });
    }
  });

  it('shows not found for an unknown GPU id', async () => {
    setUrl('/gpu/does-not-exist');
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy();
    expect(document.title).toContain('Page not found');
  });

  it('shows not found for an unknown GPU in a shared comparison', async () => {
    setUrl('/compare/rtx-4090-vs-does-not-exist');
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy();
  });
});

