import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { useLanguage } from '../i18n.tsx';
import { WhatsApp } from '../parts.tsx';
import { useScene } from '../scene.ts';

// the letters arrive once per visit. Coming back from a course page finds them in place
let seen = false;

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
      });
    here.observe(el);
    return () => {
      here.disconnect();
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
