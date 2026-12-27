import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { Footer, Header } from './Header.tsx';

/** Where each visited page was left, so that Back returns to the same place. */
const places = new Map<string, number>();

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
  const { key } = useLocation(),
    type = useNavigationType(),
    first = useRef(true);
  useLayoutEffect(() => {
    if (type !== 'POP') {
      scrollTo({ top: 0, behavior: 'instant' });
      document.querySelector('main')?.focus({ preventScroll: true });
    }
    const letGo = type === 'POP' && !first.current ? hold(places.get(key) ?? 0) : undefined;
    first.current = false;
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
      if (Math.abs(down) > 8 || end) {
        document.body.classList.toggle('reading', down > 0 && !end);
        last = scrollY;
      }
    };
    look();
    addEventListener('scroll', look, { passive: true });
    return () => {
      removeEventListener('scroll', look);
      document.body.classList.remove('reading');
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
