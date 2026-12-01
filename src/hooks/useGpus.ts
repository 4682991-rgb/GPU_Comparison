import { useCallback, useEffect, useState } from 'react';
import { fetchGpus } from '../api/client';
import type { Gpu } from '../types';

type GpuState = {
  gpus: Gpu[];
  status: 'loading' | 'ready' | 'error';
};

export function useGpus() {
  const [state, setState] = useState<GpuState>({ gpus: [], status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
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
  }, [attempt]);

  const reload = useCallback(() => {
    setState((current) => ({ ...current, status: 'loading' }));
    setAttempt((current) => current + 1);
  }, []);

  return { ...state, reload };
}
