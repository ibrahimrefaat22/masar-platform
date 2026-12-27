import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { useLanguage } from '../i18n.tsx';
import { WhatsApp } from '../parts.tsx';
import { useScene } from '../scene.ts';

// the letters arrive once per visit. Coming back from a course page finds them in place
let seen = false;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The first screen: the letters of the logo build the name, then the words come. */
export function Opening() {
  const { lang, t } = useLanguage(),
    box = useRef<HTMLElement>(null),
    [told, setTold] = useState(false);
  const [host] = useScene(async (el, signal) => {
    const { mountOpening } = await import('../scenes/opening.js');
    signal.throwIfAborted();
    mountOpening(el, {
      again: seen,
      onTold: () => {
        seen = true;
        setTold(true);
      },
      signal,
    });
  });
  // the words never wait long for a scene that is slow or does not come
  useEffect(() => {
    const late = setTimeout(() => setTold(true), 5500);
    return () => clearTimeout(late);
  }, []);
  useEffect(() => {
    const el = box.current!,
      here = new IntersectionObserver(([e]) => document.body.classList.toggle('on-open', e!.isIntersecting), {
        rootMargin: '-90px 0px 0px',
      }),
      stop = new AbortController();
    here.observe(el);
    // the next part starts under the bar
    const end = () => el.offsetHeight - (document.querySelector<HTMLElement>('.bar')?.offsetHeight ?? 0);
    const go = (down: boolean) => scrollTo({ top: down ? end() : 0, behavior: 'smooth' }),
      leaves = (down: boolean) => (down ? scrollY < end() - 2 : scrollY > 2 && scrollY < end() + 2);
    // one gesture goes to the next part, and the rest of the same gesture does not go past it
    let last = 0,
      mine = false;
    addEventListener(
      'wheel',
      (e) => {
        if (
          e.ctrlKey ||
          !e.deltaY ||
          Math.abs(e.deltaX) > Math.abs(e.deltaY) ||
          document.querySelector('dialog[open]') ||
          calm()
        )
          return;
        const fresh = e.timeStamp - last > 170;
        last = e.timeStamp;
        if (fresh) mine = false;
        if (!mine && leaves(e.deltaY > 0)) {
          mine = true;
          go(e.deltaY > 0);
        }
        if (mine && e.cancelable) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      { passive: false, capture: true, signal: stop.signal },
    );
    addEventListener(
      'keydown',
      (e) => {
        const down = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey),
          up = e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey);
        if (
          (!down && !up) ||
          e.metaKey ||
          e.ctrlKey ||
          e.altKey ||
          calm() ||
          (e.target as Element).closest?.('button,a,input,select,textarea,dialog') ||
          !leaves(down)
        )
          return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) go(down);
      },
      { capture: true, signal: stop.signal },
    );
    // a short swipe does not leave the page between the two: it is finished in its own direction. Links to other parts are not touched
    let finger = false,
      swiped = false,
      height = 0,
      start = 0,
      down = true,
      still = 0;
    const settle = () => {
      clearTimeout(still);
      still = setTimeout(() => {
        if (
          !finger &&
          swiped &&
          scrollY > 2 &&
          scrollY < end() - 2 &&
          !calm() &&
          !document.body.classList.contains('flat')
        )
          go(down);
      }, 140);
    };
    if (matchMedia('(pointer: coarse)').matches) {
      addEventListener(
        'touchstart',
        (e) => {
          finger = true;
          swiped = false;
          start = height = e.touches[0]!.clientY;
        },
        { passive: true, signal: stop.signal },
      );
      addEventListener(
        'touchmove',
        (e) => {
          const y = e.touches[0]!.clientY;
          if (Math.abs(y - height) > 3) {
            down = y < height;
            height = y;
          }
          swiped = true;
        },
        { passive: true, signal: stop.signal },
      );
      addEventListener(
        'touchcancel',
        () => {
          finger = false;
          settle();
        },
        { passive: true, signal: stop.signal },
      );
      addEventListener(
        'touchend',
        (e) => {
          finger = e.touches.length > 0;
          // a very slow phone may report only where the finger started and where it left, and the page has not moved at all
          if (
            !swiped &&
            !finger &&
            scrollY <= 2 &&
            start - e.changedTouches[0]!.clientY > 40 &&
            !document.querySelector('dialog[open]') &&
            !calm() &&
            !document.body.classList.contains('flat')
          )
            go(true);
          else settle();
        },
        { passive: true, signal: stop.signal },
      );
      addEventListener('scroll', settle, { passive: true, signal: stop.signal });
    }
    return () => {
      here.disconnect();
      stop.abort();
      clearTimeout(still);
      document.body.classList.remove('on-open');
    };
  }, []);
  return (
    <section id="open" className={told ? 'told' : ''} ref={box}>
      <div className="gl" ref={host} />
      <div className="dawn" />
      <div className="hello" key={lang}>
        <h1>
          {t('بيستخدم التكنولوجيا؟ خلّيه يعملها.', 'They use technology. Let them make it.')
            .split(' ')
            .flatMap((w, i) => [
              i ? ' ' : '',
              <span className="w" key={i} style={{ '--i': i } as CSSProperties}>
                {w}
              </span>,
            ])}
        </h1>
        <p>
          {t(
            'برمجة وروبوتكس ومنهج البكالوريا، من سن 6 لـ\u00a018. أونلاين لايف أو في الأكاديمية.',
            'Programming, robotics and the Baccalaureate curriculum for ages 6 to 18, live online or at the academy.',
          )}
        </p>
        <div className="calls">
          <Link className="go" viewTransition to="/courses">
            {t('شوف الكورس المناسب', 'Find the right course')}
          </Link>
          <WhatsApp className="ask">{t('كلّمنا على واتساب', 'Message us on WhatsApp')}</WhatsApp>
        </div>
      </div>
    </section>
  );
}
