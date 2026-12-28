import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { Course } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { useScene } from '../scene.ts';
import type { Road } from '../scenes/road.js';

const STATIONS: {
  course?: string;
  name: [string, string];
  title?: [string, string];
  text: [string, string];
}[] = [
  {
    name: ['البداية', 'Start'],
    title: ['من أول بلوك لحد البكالوريا', 'From the first block to the Baccalaureate'],
    text: [
      'ده طريق مسار. كل محطة كورس، والروبوت هيوصّلك.',
      'This is the Masar road. Every stop is a course, and the robot takes you there.',
    ],
  },
  {
    course: 'scratch',
    name: ['سكراتش', 'Scratch'],
    text: [
      'الطفل يركّب الأوامر فوق بعض ويشوف النتيجة قدامه، من غير ما يكتب كود.',
      'A child snaps commands together and sees the result at once, with no typing.',
    ],
  },
  {
    course: 'web',
    name: ['تصميم مواقع', 'Web'],
    text: [
      'الطالب يبني موقع حقيقي: يرتّب أجزاءه ويختار ألوانه ويفتحه من المتصفح.',
      'The student builds a real website: arranges it, colors it and opens it in the browser.',
    ],
  },
  {
    course: 'robotics',
    name: ['روبوتكس', 'Robotics'],
    text: [
      'الكود يطلع بره الشاشة: الطالب يركّب روبوت ويبرمجه ويجرّبه بإيده.',
      'The code leaves the screen: the student builds a robot, programs it and tests it by hand.',
    ],
  },
  {
    course: 'python',
    name: ['بايثون', 'Python'],
    text: [
      'هنا الكتابة بجد. الطالب يكتب البرنامج بنفسه سطر سطر.',
      'Now it is real typing. The student writes the program line by line.',
    ],
  },
  {
    course: 'ai',
    name: ['ذكاء اصطناعي', 'AI'],
    title: ['ذكاء اصطناعي', 'Artificial intelligence'],
    text: [
      'الطالب يفهم إزاي الكمبيوتر يتعلّم من الأمثلة ويتعرّف على اللي قدامه.',
      'The student learns how a computer learns from examples and recognises what it sees.',
    ],
  },
  {
    name: ['بكالوريا', 'Baccalaureate'],
    text: [
      'منهج البرمجة والذكاء الاصطناعي لأولى وتانية ثانوي، درس درس مع الكتاب.',
      'The programming and AI curriculum for first and second secondary, lesson by lesson with the book.',
    ],
  },
];

/** Every word is its own element, because the words arrive one after another. */
const Moving = ({ text }: { text: string }) =>
  text.split(' ').flatMap((word, i) => [
    i ? ' ' : '',
    <span className="w" key={i}>
      {word}
    </span>,
  ]);

export function Hero({ courses }: { courses: Course[] }) {
  const { lang, t } = useLanguage(),
    [near, setNear] = useState(0),
    first = useRef(true),
    finger = useRef<number | null>(null),
    last = STATIONS.length - 1;
  // a press before the 3D has arrived is marked at once and kept, and the robot starts from it
  const early = useRef(0);
  const goTo = (i: number) => {
    if (road.current) road.current.goTo(i);
    else setNear((early.current = i));
  };
  const step = (by: 1 | -1) => {
    if (road.current) road.current.step(by);
    else goTo(Math.min(last, Math.max(0, early.current + by)));
  };
  const forward = lang === 'en' ? 'ArrowRight' : 'ArrowLeft',
    back = lang === 'en' ? 'ArrowLeft' : 'ArrowRight';
  const factsOf = (id?: string) => {
    const c = courses.find((x) => x.id === id);
    return (
      c && (
        <p className="cost">
          {t(
            `من ${c.from} لـ ${c.to} سنة، ${c.month} جنيه في الشهر`,
            `Ages ${c.from} to ${c.to}, ${c.month} EGP a month`,
          )}
        </p>
      )
    );
  };
  const now = useRef(lang);
  now.current = lang;
  const [trip, road] = useScene<Road>(async (host, signal) => {
    const { mountRoad } = await import('../scenes/road.js');
    signal.throwIfAborted();
    const made = mountRoad(host, { lang: now.current, onNear: setNear, signal });
    if (early.current) made.goTo(early.current);
    early.current = 0;
    return made;
  });
  useEffect(() => {
    if (first.current) first.current = false;
    else road.current?.setLang(lang);
  }, [lang, road]);
  useEffect(() => {
    // the arrows of the road are at the bottom of the screen, so the floating buttons leave it
    const seen = new IntersectionObserver(
      ([e]) => document.body.classList.toggle('on-road', e!.isIntersecting),
      { rootMargin: '-75% 0px 0px' },
    );
    seen.observe(trip.current!);
    return () => {
      seen.disconnect();
      document.body.classList.remove('on-road');
    };
  }, [trip]);

  return (
    <div
      id="trip"
      ref={trip}
      onKeyDown={(e) => {
        if (e.key === forward) step(1);
        else if (e.key === back) step(-1);
      }}
    >
      <div
        className="pin"
        onPointerDown={(e) => {
          finger.current = e.pointerType === 'mouse' ? null : e.clientX;
        }}
        onPointerCancel={() => {
          finger.current = null;
        }}
        onPointerUp={(e) => {
          const moved = e.clientX - (finger.current ?? e.clientX);
          finger.current = null;
          if (Math.abs(moved) > 40) step(moved > 0 === (lang === 'ar') ? 1 : -1);
        }}
      >
        {STATIONS.map((s, i) => {
          return (
            <div key={i} className={`say s${i}${i ? '' : ' on'}`}>
              <h2 key={`t${lang}`}>
                <Moving text={t(...(s.title ?? s.name))} />
              </h2>
              <p key={`p${lang}`}>
                <Moving text={t(...s.text)} />
              </p>
              {factsOf(s.course)}
              {!i && (
                <button type="button" className="go" onClick={() => step(1)}>
                  {t('ابدأ الطريق', 'Start the road')}
                </button>
              )}
              {courses.some((c) => c.id === s.course) && (
                <Link className="go" viewTransition to={`/courses/${s.course}`}>
                  {t(`شوف كورس ${s.name[0]}`, `See the ${s.name[1]} course`)}
                </Link>
              )}
              {i === last && courses.some((c) => c.type === 'bac') && (
                <Link className="go" viewTransition to="/baccalaureate">
                  {t('شوف كورسات البكالوريا', 'See the Baccalaureate courses')}
                </Link>
              )}
            </div>
          );
        })}
        <p className="vh" role="status">
          {t(`محطة ${STATIONS[near]!.name[0]}`, `Station: ${STATIONS[near]!.name[1]}`)}
        </p>
        <nav className="stops" aria-label={t('المحطات', 'Stations')}>
          <button
            type="button"
            className="hop"
            aria-disabled={!near}
            aria-label={t('المحطة اللي قبلها', 'Previous station')}
            onClick={() => near > 0 && step(-1)}
          >
            <Icon name={t('next', 'prev') as 'next' | 'prev'} />
          </button>
          <div className="halts">
            {STATIONS.map((s, i) => (
              <button key={i} type="button" aria-current={i === near} onClick={() => goTo(i)}>
                <span>{t(...s.name)}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="hop"
            aria-disabled={near === last}
            aria-label={t('المحطة اللي بعدها', 'Next station')}
            onClick={() => near < last && step(1)}
          >
            <Icon name={t('prev', 'next') as 'next' | 'prev'} />
          </button>
        </nav>
      </div>
    </div>
  );
}
