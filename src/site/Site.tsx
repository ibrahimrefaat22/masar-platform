import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { Footer, Header } from './Header.tsx';

/** Where each visited page was left, so that Back and a reload return to the same place. For this tab only. */
const KEY = 'masar-places';
const places = new Map<string, number>();
try {
  const [opened] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (opened?.type !== 'navigate')
    for (const [k, y] of JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as [string, number][])
      places.set(k, y);
  addEventListener('pagehide', () => sessionStorage.setItem(KEY, JSON.stringify([...places].slice(-40))));
} catch {
  /* no storage: only Back inside the visit remembers */
}

/** Goes to a place and stays there while the page is still filling up, until the visitor moves or two seconds pass. */
function hold(top: number) {
  const go = () => scrollTo({ top, behavior: 'instant' }),
    grows = new ResizeObserver(go),
    moved = new AbortController();
  const stop = () => {
    grows.disconnect();
    moved.abort();
    clearTimeout(enough);
  };
  const enough = setTimeout(stop, 2000);
  go();
  grows.observe(document.body);
  for (const act of ['wheel', 'touchstart', 'pointerdown', 'keydown'])
    addEventListener(act, stop, { capture: true, passive: true, signal: moved.signal });
  return stop;
}

/** A new page opens at its top. Back and Forward return to where the visitor was. */
function usePlace() {
  const { key: visit, pathname } = useLocation(),
    key = `${visit} ${pathname}`,
    type = useNavigationType();
  useLayoutEffect(() => {
    if (type !== 'POP') {
      scrollTo({ top: 0, behavior: 'instant' });
      document.querySelector('main')?.focus({ preventScroll: true });
    }
    const letGo = type === 'POP' && places.has(key) ? hold(places.get(key)!) : undefined;
    const keep = () => {
      places.set(key, scrollY);
    };
    addEventListener('scroll', keep, { passive: true });
    return () => {
      letGo?.();
      removeEventListener('scroll', keep);
    };
  }, [key, type]);
}

/** Goes back to the top of a long page. On a phone it leaves while reading down, and returns on the way up. */
function Up() {
  const { t } = useLanguage(),
    [on, setOn] = useState(false);
  useEffect(() => {
    let last = scrollY;
    const look = () => {
      const down = scrollY - last,
        end = scrollY + innerHeight > document.documentElement.scrollHeight - 60;
      setOn(scrollY > innerHeight * 1.2);
      // the first screen has its own WhatsApp button, and the floating one would cover its words
      document.body.classList.toggle('past', scrollY > innerHeight * 0.6);
      if (Math.abs(down) > 8 || end) {
        document.body.classList.toggle('reading', down > 0 && !end);
        last = scrollY;
      }
    };
    look();
    addEventListener('scroll', look, { passive: true });
    return () => {
      removeEventListener('scroll', look);
      document.body.classList.remove('reading', 'past');
    };
  }, []);
  const go = () =>
    scrollTo({
      top: 0,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  return (
    <button
      type="button"
      className={`toup${on ? ' on' : ''}`}
      aria-label={t('اطلع لأول الصفحة', 'Back to the top')}
      onClick={go}
    >
      <Icon name="f" />
    </button>
  );
}

/** The menu, the page and the footer. */
export function Frame({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main tabIndex={-1}>{children}</main>
      <Footer />
      <Up />
    </>
  );
}

export function Site() {
  usePlace();
  return (
    <Frame>
      <Outlet />
    </Frame>
  );
}
