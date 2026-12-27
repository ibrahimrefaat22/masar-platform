import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { get, useLoad } from '../api.ts';
import { useLanguage, useTitle } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { cover, Find, inOrder, newestOf, nowIn } from './Home.tsx';
import { explain } from './messages.ts';
import { keptLessons } from './offline.ts';
import { GradeAndTerm, lessonCode, usePicks, useRowName, useSlideCount, useUnitName } from './picks.tsx';
import { recentLessons } from './recent.ts';
import { fillScreen } from './show.tsx';
import type { LessonLine, LibraryCourse, Shown } from './types.ts';

export const loadLibrary = () => get<LibraryCourse[]>('library');

export function Kept() {
  const { t } = useLanguage(),
    [list, setList] = useState<Shown[]>([]),
    slides = useSlideCount();
  useEffect(() => {
    keptLessons().then(setList, () => {});
  }, []);
  return (
    <div className="wrap">
      <h1>{t('النت مقطوع', 'You are offline')}</h1>
      {list.length ? (
        <>
          <p className="mute">
            {t(
              'الدروس دي محفوظة على الجهاز وتقدر تشرحها دلوقتي.',
              'These lessons are saved on this device. You can teach them now.',
            )}
          </p>
          <ol className="road">
            {list.map((l) => (
              <li key={l.id}>
                <Link className="dot" to={`/teach/${l.id}`}>
                  {lessonCode(l)}
                </Link>
                <b>{slides(l.slides.length)}</b>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p>{t('مفيش دروس محفوظة على الجهاز ده.', 'No lessons are saved on this device.')}</p>
      )}
    </div>
  );
}

/** A sign beside the road: the first slide of the lesson. It is asked for only when the sign comes near the screen. */
export function Sign({ id }: { id: string }) {
  const box = useRef<HTMLSpanElement>(null),
    [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let gone = false;
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e!.isIntersecting) return;
        near.disconnect();
        void cover(id).then((u) => {
          if (!gone) setUrl(u);
        });
      },
      { rootMargin: '300px' },
    );
    near.observe(box.current!);
    return () => {
      gone = true;
      near.disconnect();
    };
  }, [id]);
  return (
    <span className="pic" ref={box}>
      {url && <img src={url} alt="" width={1920} height={1080} />}
    </span>
  );
}

function Lessons({ courses }: { courses: LibraryCourse[] }) {
  const { t, lang } = useLanguage(),
    navigate = useNavigate(),
    unitName = useUnitName(),
    slides = useSlideCount(),
    rowName = useRowName(),
    [recent] = useState(recentLessons),
    [kept, setKept] = useState<string[]>([]);
  // without a choice in the address, the page opens where the teacher is now
  const full = useMemo(() => courses.filter((c) => c.lessons.some((l) => l.files.slides)), [courses]),
    mine = newestOf(full, recent),
    order = mine ? inOrder(mine).filter((l) => l.files.slides) : [],
    now = order[nowIn(order, recent).focus];
  const picks = usePicks(courses, mine && now && { course: mine.id, term: now.term, unit: now.unit }),
    { course, term, inTerm, units, unit, set } = picks;
  const here = inTerm.filter((l) => l.unit === unit),
    lessons = here.filter((l) => l.sort === 'lesson'),
    papers = here.filter((l) => l.sort !== 'lesson'),
    name = unitName(course.unit);
  useEffect(() => {
    keptLessons().then(
      (all) => setKept(all.map((l) => l.id)),
      () => {},
    );
  }, []);
  const teach = (l: LessonLine, from: number) => {
    fillScreen();
    navigate(`/teach/${l.id}${from > 1 ? `?slide=${from}` : ''}`, { viewTransition: true });
  };
  return (
    <div className="wrap wide">
      <div className="hd">
        <h1>{t('هتشرح إيه النهارده؟', 'What are you teaching today?')}</h1>
        <Find courses={courses} quick />
      </div>
      <GradeAndTerm courses={courses} picks={picks} />
      {units.length > 0 && (
        <div className="chaps" role="group" aria-label={name}>
          <span aria-hidden="true">{name}</span>
          {units.map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${name} ${n}`}
              aria-pressed={n === unit}
              className={mine?.id === course.id && now?.term === term && now.unit === n ? 'now-in' : ''}
              onClick={() => set({ unit: n })}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      {!units.length && <p>{t('مفيش دروس في الترم ده لسه.', 'No lessons in this term yet.')}</p>}
      <ol className="lane" key={`${course.id} ${term} ${unit}`}>
        {lessons.map((l) => {
          const code = lessonCode(l),
            stop = recent.find((r) => r.id === l.id),
            over = !!stop && stop.slide >= stop.all,
            half = !!stop && !over && stop.slide > 1,
            on = l.id === now?.id;
          return (
            <li key={l.id} className={on ? 'on' : ''}>
              <Link
                className="face"
                viewTransition
                to={`/lessons/${l.id}`}
                aria-label={t(`درس ${code}`, `Lesson ${code}`)}
              >
                {l.files.slides ? (
                  <Sign id={l.id} />
                ) : (
                  <span className="pic none">{t('السلايدز لسه بتتجهّز', 'Slides in progress')}</span>
                )}
                <span className="num" aria-hidden="true">
                  {code}
                </span>
                {on && <img className="bot" src="/robot.webp" alt="" width={364} height={533} />}
              </Link>
              {!!l.files.slides && (
                <div className="hang">
                  <button
                    type="button"
                    className="begin"
                    aria-label={
                      half
                        ? t(
                            `كمّل درس ${code} من سلايد ${stop.slide}`,
                            `Continue lesson ${code} from slide ${stop.slide}`,
                          )
                        : t(`اشرح درس ${code} دلوقتي`, `Teach lesson ${code} now`)
                    }
                    onClick={() => teach(l, half ? stop.slide : 1)}
                  >
                    <Icon name="play" />
                  </button>
                </div>
              )}
              <div className="told-of">
                <b>{l[lang] || t(`درس ${code}`, `Lesson ${code}`)}</b>
                <small>
                  {half
                    ? t(
                        `وقفت عند سلايد ${stop.slide} من ${stop.all}`,
                        `You stopped at slide ${stop.slide} of ${stop.all}`,
                      )
                    : over
                      ? t('خلّصته قبل كده', 'You finished it before')
                      : l.files.slides
                        ? slides(l.files.slides)
                        : ''}
                  {kept.includes(l.id) && t('، ومحفوظ من غير نت', ', saved for offline')}
                </small>
                {half && (
                  <i className="far">
                    <u style={{ scale: `${stop.slide / stop.all} 1` }} />
                  </i>
                )}
                <ul className="got">
                  {(
                    [
                      [l.files.homework, t('الواجب', 'Homework')],
                      [l.files.exam, t('الامتحان', 'Exam')],
                    ] as const
                  ).map(([has, what]) => (
                    <li key={what} className={has ? '' : 'miss'}>
                      {has ? <Icon name="ok" /> : null}
                      {what}
                      {!has && t(' لسه', ' to come')}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>
      {papers.length > 0 && (
        <ul className="papers" key={`p ${course.id} ${term} ${unit}`}>
          {papers.map((l) => (
            <li key={l.id}>
              <Link viewTransition to={`/lessons/${l.id}`}>
                <Icon name="paper" />
                <span>
                  <b>{rowName(l, course.unit)}</b>
                  {l.sort === 'exam' && l[lang] && <small>{l[lang]}</small>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Library() {
  useTitle('الدروس', 'Lessons');
  const { t } = useLanguage(),
    { data, error, again } = useLoad(useCallback(loadLibrary, []), 'library');
  useEffect(() => {
    addEventListener('online', again);
    return () => removeEventListener('online', again);
  }, [again]);
  if (error?.status === 0) return <Kept />;
  if (!data && error)
    return (
      <div className="wrap">
        <p className="err" role="alert">
          {t(...explain(error))}
        </p>
        <button type="button" className="btn" onClick={again}>
          {t('جرّب تاني', 'Try again')}
        </button>
      </div>
    );
  if (!data)
    return (
      <p className="wrap" role="status">
        {t('بنحمّل الدروس…', 'Loading lessons…')}
      </p>
    );
  return data.length ? (
    <Lessons courses={data} />
  ) : (
    <div className="wrap">
      <h1>{t('مفيش دروس لسه', 'No lessons yet')}</h1>
      <p>
        {t(
          'المالك يضيف كورس البكالوريا، وبعده الدروس من صفحة المحتوى.',
          'The owner adds the Baccalaureate course, then lessons on the Content page.',
        )}
      </p>
    </div>
  );
}
