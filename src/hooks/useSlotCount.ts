import { useEffect, useState } from 'react';

export const DESKTOP_SLOT_COUNT = 5;
export const MOBILE_SLOT_COUNT = 4;

const MOBILE_QUERY = '(max-width: 640px)';

function getSlotCount(): number {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return DESKTOP_SLOT_COUNT;
  }
  return window.matchMedia(MOBILE_QUERY).matches ? MOBILE_SLOT_COUNT : DESKTOP_SLOT_COUNT;
}

export function useSlotCount(): number {
  const [count, setCount] = useState(getSlotCount);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;

    const media = window.matchMedia(MOBILE_QUERY);
    const update = () => setCount(media.matches ? MOBILE_SLOT_COUNT : DESKTOP_SLOT_COUNT);

    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return count;
}
