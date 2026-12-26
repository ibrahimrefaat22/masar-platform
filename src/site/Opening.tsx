import { useEffect, useRef, useState } from 'react';
import { useLanguage, type Words } from '../i18n.tsx';
import { Icon, WhatsApp } from '../parts.tsx';
import { useScene } from '../scene.ts';
import type { Opening as Scene, OpeningIdea, Wish } from '../scenes/opening.js';

const IDEAS: { id: OpeningIdea; name: Words; title: Words; text: Words }[] = [
  { id: 'letters', name: ['حروف فاتح', 'Letters, light'], title: ['بيستخدم التكنولوجيا؟ خلّيه يعملها.', 'They use technology. Let them make it.'], text: ['برمجة وروبوتكس ومنهج البكالوريا، من سن 6 لـ\u00a018. أونلاين لايف أو في الأكاديمية.', 'Programming, robotics and the Baccalaureate curriculum for ages 6 to 18, live online or at the academy.'] },
  { id: 'night', name: ['حروف غامق', 'Letters, dark'], title: ['بيستخدم التكنولوجيا؟ خلّيه يعملها.', 'They use technology. Let them make it.'], text: ['برمجة وروبوتكس ومنهج البكالوريا، من سن 6 لـ\u00a018. أونلاين لايف أو في الأكاديمية.', 'Programming, robotics and the Baccalaureate curriculum for ages 6 to 18, live online or at the academy.'] },
  { id: 'academy', name: ['الأكاديمية', 'The academy'], title: ['أهلاً بيك في أكاديمية مسار', 'Welcome to Masar Academy'], text: ['برمجة وروبوتكس ومنهج البكالوريا، من سن 6 لـ\u00a018. أونلاين لايف أو هنا في الأكاديمية.', 'Programming, robotics and the Baccalaureate curriculum for ages 6 to 18, live online or here at the academy.'] },
  { id: 'workshop', name: ['الورشة', 'The workshop'], title: ['بيستخدم التكنولوجيا؟ خلّيه يعملها.', 'They use technology. Let them make it.'], text: ['أكاديمية مسار: برمجة وروبوتكس ومنهج البكالوريا، من سن 6 لـ\u00a018. أونلاين لايف أو في الأكاديمية.', 'Masar Academy: programming, robotics and the Baccalaureate curriculum for ages 6 to 18, live online or at the academy.'] },
  { id: 'wish', name: ['نفسه يعمل إيه؟', 'The wish'], title: ['نفسه يعمل إيه؟', 'What do they want to make?'], text: ['في أكاديمية مسار بيتعلّم يعمله بإيده. من سن 6 لـ\u00a018، أونلاين لايف أو في الأكاديمية.', 'At Masar Academy they learn to make it themselves. Ages 6 to 18, live online or at the academy.'] },
];
const WISHES: [Wish, Words][] = [['game', ['لعبة', 'A game']], ['web', ['موقع', 'A website']], ['robot', ['روبوت', 'A robot']], ['ai', ['برنامج بيتعلّم', 'A program that learns']]];
const first = new URLSearchParams(location.search).get('opening');

/** For review only (`/?opening`): the ideas for the first screen, before the road. */
export function Opening({ hasCourses }: { hasCourses: boolean }) {
  const { lang, t } = useLanguage(), box = useRef<HTMLElement>(null), [n, setN] = useState(() => Math.max(0, Number(first) - 1) % IDEAS.length), [wish, setWish] = useState<Wish>('game'), chosen = useRef(false), now = useRef(wish), [told, setTold] = useState(false);
  const idea = IDEAS[n]!; now.current = wish;
  const [host, scene] = useScene<Scene>(async (el, signal) => { const { mountOpening } = await import('../scenes/opening.js'); signal.throwIfAborted(); return mountOpening(el, { idea: idea.id, wish: now.current, onTold: () => setTold(true), signal }); }, idea.id);
  // the words never wait long for a scene that is slow or does not come
  useEffect(() => { setTold(false); const late = setTimeout(() => setTold(true), 5500); return () => clearTimeout(late); }, [idea.id]);
  useEffect(() => scene.current?.wish(wish), [wish, scene]);
  useEffect(() => { document.body.classList.toggle('open-dark', idea.id === 'night' || idea.id === 'workshop'); }, [idea.id]);
  // the wishes change on their own until the visitor chooses one
  useEffect(() => { if (idea.id !== 'wish' || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const every = setInterval(() => { if (!chosen.current && !document.hidden && scrollY < innerHeight / 2) setWish((w) => WISHES[(WISHES.findIndex(([k]) => k === w) + 1) % WISHES.length]![0]); }, 3800); return () => clearInterval(every); }, [idea.id]);
  useEffect(() => {
    const el = box.current!, seen = new IntersectionObserver(([e]) => document.body.classList.toggle('on-open', e!.isIntersecting), { rootMargin: '-90px 0px 0px' }), stop = new AbortController(); seen.observe(el);
    // one gesture goes to the road, and the rest of the same gesture does not start the road
    let last = 0, mine = false;
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY) || document.querySelector('dialog[open]') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const time = e.timeStamp, fresh = time - last > 170, road = el.offsetHeight; last = time; if (fresh) mine = false;
      if (!mine && (e.deltaY > 0 ? scrollY < road - 2 : scrollY > 2 && scrollY < road + 2)) { mine = true; scrollTo({ top: e.deltaY > 0 ? road : 0, behavior: 'smooth' }); }
      if (mine && e.cancelable) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, { passive: false, capture: true, signal: stop.signal });
    return () => { seen.disconnect(); stop.abort(); document.body.classList.remove('on-open', 'open-lit', 'open-dark'); };
  }, []);
  return <section id="open" className={`${idea.id === 'night' ? 'letters night' : idea.id}${told ? ' told' : ''}`} ref={box}>
    <div className="gl" ref={host} />
    <div className="dawn" />
    <div className="hello" key={idea.id + lang}>
      <h1>{idea.id === 'letters' || idea.id === 'night' ? t(...idea.title).split(' ').flatMap((w, i) => [i ? ' ' : '', <span className="w" key={i} style={{ '--i': i } as React.CSSProperties}>{w}</span>]) : t(...idea.title)}</h1>
      {idea.id === 'wish' && <div className="wishes" role="group" aria-label={t(...idea.title)}>{WISHES.map(([k, name]) => <button key={k} type="button" aria-pressed={k === wish} onClick={() => { chosen.current = true; setWish(k); }}>{t(...name)}</button>)}</div>}
      <p>{t(...idea.text)}</p>
      <div className="calls"><a className="go" href={hasCourses ? '#courses' : '#why'}>{t('شوف الكورس المناسب', 'Find the right course')}</a><WhatsApp className="ask">{t('كلّمنا على واتساب', 'Message us on WhatsApp')}</WhatsApp></div>
      {idea.id === 'workshop' && <button type="button" className="again" onClick={() => scene.current?.again()}><Icon name="back" />{t('فكّه وخلّيه يتركّب تاني', 'Take it apart again')}</button>}
    </div>
    <div className="compare"><span>{t('للمقارنة بس:', 'For review only:')}</span>{IDEAS.map((x, i) => <button key={x.id} type="button" aria-pressed={i === n} onClick={() => setN(i)}><i>{i + 1}. </i>{t(...x.name)}</button>)}</div>
  </section>;
}
