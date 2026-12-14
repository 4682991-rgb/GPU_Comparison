import { useCallback, useEffect, useState } from 'react';
import { fetchGpus } from '../api/client';
import type { Gpu } from '../types';

type GpuState = {
  gpus: Gpu[];
  status: 'loading' | 'ready' | 'error';
};

export function useGpus(initialGpus?: Gpu[]) {
  const hasInitial = initialGpus !== undefined;
  const [state, setState] = useState<GpuState>(() =>
    initialGpus ? { gpus: initialGpus, status: 'ready' } : { gpus: [], status: 'loading' },
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (hasInitial && attempt === 0) return;
    let active = true;

    fetchGpus({ sort: 'brand_power_desc' })
      .then((response) => {
        if (active) setState({ gpus: response.items, status: 'ready' });
      })
      .catch(() => {
        if (active) setState({ gpus: [], status: 'error' });
      });

    return () => {
      active = false;
    };
  }, [attempt, hasInitial]);

  const reload = useCallback(() => {
    setState((current) => ({ ...current, status: 'loading' }));
    setAttempt((current) => current + 1);
  }, []);

  return { ...state, reload };
}
