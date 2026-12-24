import { useEffect, useRef, type RefObject } from 'react';

/**
 * Loads a 3D scene after the text is on screen, and removes it with the page.
 * Without 3D the page gets the class `flat` and works as plain text.
 */
export function useScene<H>(mount: (host: HTMLElement, signal: AbortSignal) => Promise<H>, key?: string): [RefObject<HTMLDivElement | null>, RefObject<H | null>] {
  const host = useRef<HTMLDivElement>(null), handle = useRef<H>(null), latest = useRef(mount);
  latest.current = mount;
  useEffect(() => {
    const stop = new AbortController();
    const start = () => { if (!stop.signal.aborted && host.current) latest.current(host.current, stop.signal).then((h) => { handle.current = h; }).catch((e: unknown) => { if (stop.signal.aborted) return; console.warn('3D is off:', e instanceof Error ? e.message : e); document.body.classList.add('flat'); }); };
    const idle = 'requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 1200 }) : setTimeout(start, 200);
    return () => { stop.abort(); handle.current = null; if ('cancelIdleCallback' in window) cancelIdleCallback(idle as number); else clearTimeout(idle); };
  }, [key]);
  return [host, handle];
}
