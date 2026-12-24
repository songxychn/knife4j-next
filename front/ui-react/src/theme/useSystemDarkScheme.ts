import { useSyncExternalStore } from 'react';

const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)';

const subscribeDarkScheme = (notify: () => void) => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const query = window.matchMedia(DARK_SCHEME_QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};

const darkSchemeSnapshot = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(DARK_SCHEME_QUERY).matches
    : false;

export function useSystemDarkScheme(): boolean {
  return useSyncExternalStore(subscribeDarkScheme, darkSchemeSnapshot, () => false);
}
