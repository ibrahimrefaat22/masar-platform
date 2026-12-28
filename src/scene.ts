import { useEffect, useRef, type RefObject } from 'react';

/**
 * Loads a 3D scene after the text is on screen and when it is less than one screen away, and removes it with the page.
 * Without 3D the page gets the class `flat` and works as plain text.
 */
export function useScene<H>(
  mount: (host: HTMLElement, signal: AbortSignal) => Promise<H>,
  key?: string,
): [RefObject<HTMLDivElement | null>, RefObject<H | null>] {
  const host = useRef<HTMLDivElement>(null),
    handle = useRef<H>(null),
    latest = useRef(mount);
  latest.current = mount;
  useEffect(() => {
    const stop = new AbortController();
    let off = false;
    const start = () => {
      if (!stop.signal.aborted && host.current)
        latest
          .current(host.current, stop.signal)
          .then((h) => {
            handle.current = h;
          })
          .catch((e: unknown) => {
            if (stop.signal.aborted) return;
            console.warn('3D is off:', e instanceof Error ? e.message : e);
            off = true;
            document.body.classList.add('flat');
          });
    };
    let idle: number | undefined;
    const near = new IntersectionObserver(
      (seen) => {
        if (!seen.some((e) => e.isIntersecting)) return;
        near.disconnect();
        idle =
          'requestIdleCallback' in window
            ? requestIdleCallback(start, { timeout: 1200 })
            : (setTimeout(start, 200) as unknown as number);
      },
      { rootMargin: '100% 0px' },
    );
    near.observe(host.current!);
    return () => {
      near.disconnect();
      stop.abort();
      handle.current = null;
      // a file that did not arrive may arrive on the next page. A device without 3D stays without it
      if (off && document.createElement('canvas').getContext('webgl2'))
        document.body.classList.remove('flat');
      if (idle !== undefined) {
        if ('cancelIdleCallback' in window) cancelIdleCallback(idle);
        else clearTimeout(idle);
      }
    };
  }, [key]);
  return [host, handle];
}
