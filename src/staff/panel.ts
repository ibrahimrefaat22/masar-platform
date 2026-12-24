import { useEffect, useRef } from 'react';

/** On a phone the panel opens under the list, so bring it into view and move the focus to its title. */
export function usePanel<T extends HTMLElement>(key: string | null) {
  const panel = useRef<T>(null);
  useEffect(() => {
    if (key === null || !panel.current) return;
    if (matchMedia('(max-width: 860px)').matches) panel.current.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    panel.current.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }, [key]);
  return panel;
}
