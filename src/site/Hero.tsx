import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../i18n.tsx';
import { useScene } from '../scene.ts';
import type { Road } from '../scenes/road.js';

const STATIONS: { name: [string, string]; title?: [string, string]; text: [string, string] }[] = [
  { name: ['البداية', 'Start'], title: ['من أول بلوك لحد البكالوريا', 'From the first block to the Baccalaureate'], text: ['برمجة وروبوتكس ومنهج البكالوريا، من سن 6 لـ 18. أونلاين لايف أو في الأكاديمية.', 'Programming, robotics and the Baccalaureate curriculum for ages 6 to 18, live online or at the academy.'] },
  { name: ['سكراتش', 'Scratch'], text: ['الطفل يركّب الأوامر فوق بعض ويشوف النتيجة قدامه، من غير ما يكتب كود.', 'A child snaps commands together and sees the result at once, with no typing.'] },
  { name: ['تصميم مواقع', 'Web'], text: ['الطالب يبني موقع حقيقي: يرتّب أجزاءه ويختار ألوانه ويفتحه من المتصفح.', 'The student builds a real website: arranges it, colors it and opens it in the browser.'] },
  { name: ['روبوتكس', 'Robotics'], text: ['الكود يطلع بره الشاشة: الطالب يركّب روبوت ويبرمجه ويجرّبه بإيده.', 'The code leaves the screen: the student builds a robot, programs it and tests it by hand.'] },
  { name: ['بايثون', 'Python'], text: ['هنا الكتابة بجد. الطالب يكتب البرنامج بنفسه سطر سطر.', 'Now it is real typing. The student writes the program line by line.'] },
  { name: ['ذكاء اصطناعي', 'AI'], title: ['ذكاء اصطناعي', 'Artificial intelligence'], text: ['الطالب يفهم إزاي الكمبيوتر يتعلّم من الأمثلة ويتعرّف على اللي قدامه.', 'The student learns how a computer learns from examples and recognises what it sees.'] },
  { name: ['بكالوريا', 'Baccalaureate'], text: ['منهج البرمجة والذكاء الاصطناعي لأولى وتانية ثانوي، درس درس مع الكتاب.', 'The programming and AI curriculum for first and second secondary, lesson by lesson with the book.'] },
];

/** Every word is its own element, because the words arrive one after another. */
const Moving = ({ text }: { text: string }) => text.split(' ').flatMap((word, i) => [i ? ' ' : '', <span className="w" key={i}>{word}</span>]);

export function Hero({ hasCourses }: { hasCourses: boolean }) {
  const { lang, t } = useLanguage(), [near, setNear] = useState(0), first = useRef(true);
  const now = useRef(lang); now.current = lang;
  const [trip, road] = useScene<Road>(async (host, signal) => {
    const { mountRoad } = await import('../scenes/road.js');
    signal.throwIfAborted();
    return mountRoad(host, { lang: now.current, onNear: setNear, signal });
  });
  useEffect(() => { if (first.current) first.current = false; else road.current?.setLang(lang); }, [lang, road]);
  useEffect(() => {
    // the bar is clear over the road and solid after it
    const seen = new IntersectionObserver(([e]) => document.body.classList.toggle('bar-solid', !e!.isIntersecting), { rootMargin: '-90px 0px 0px' });
    seen.observe(trip.current!);
    return () => { seen.disconnect(); document.body.classList.remove('bar-solid'); };
  }, [trip]);

  return <div id="trip" ref={trip}>
    {STATIONS.map((_, i) => <i key={i} style={{ top: `${i * 100}svh` }} />)}
    <div className="pin">
      {STATIONS.map((s, i) => {
        const Title = i ? 'h2' : 'h1';
        return <div key={i} className={`say s${i}${i ? '' : ' on'}`}>
          <Title key={`t${lang}`}><Moving text={t(...(s.title ?? s.name))} /></Title>
          <p key={`p${lang}`}><Moving text={t(...s.text)} /></p>
          {!i && hasCourses && <a className="go" href="#courses">{t('شوف الكورس المناسب', 'Find the right course')}</a>}
        </div>;
      })}
      <nav className="stops" aria-label={t('المحطات', 'Stations')}>
        {STATIONS.map((s, i) => <button key={i} type="button" aria-current={i === near} onClick={() => road.current?.goTo(i)}><span>{t(...s.name)}</span></button>)}
      </nav>
    </div>
  </div>;
}
