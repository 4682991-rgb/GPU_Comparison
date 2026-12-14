export function navigateToPath(to: string) {
  if (typeof window === 'undefined') return;
  window.history.pushState(null, '', to);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
