import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { western } from '../../shared/digits.ts';
import { post, useLoad } from '../api.ts';
import { useLanguage, useTitle } from '../i18n.tsx';
import { Icon, Segments } from '../parts.tsx';
import { useScene } from '../scene.ts';
import { Kept, loadLibrary } from './Library.tsx';
import { explain } from './messages.ts';
import { lessonCode, useRowName, useSlideCount, useUnitName } from './picks.tsx';
import { recentLessons } from './recent.ts';
import { fillScreen } from './show.tsx';
import { useMe } from './Staff.tsx';
import type { Lesson, LessonLine, LibraryCourse } from './types.ts';

const covers = new Map<string, Promise<string | null>>();
/** The first slide of a lesson. */
export function cover(id: string) {
  if (!covers.has(id))
    covers.set(
      id,
      post<Lesson | null>('lesson', { lesson: id }).then(
        (l) => (l?.files.slides?.[0] ? `/media/${l.files.slides[0].id}` : null),
        () => {
          covers.delete(id);
          return null;
        },
      ),
    );
  return covers.get(id)!;
}
export const forgetCovers = () => covers.clear();
export const inOrder = (c: LibraryCourse) =>
  c.lessons
    .filter((l) => l.sort === 'lesson')
    .sort((a, b) => a.term - b.term || a.unit - b.unit || a.number - b.number);
const grade = (name: string) =>
  name.replace(/^(بكالوريا|Baccalaureate): ?/, '').replace(/^[a-z]/, (c) => c.toUpperCase());
/** So that a search finds a word however its letters are written. */
const plain = (s: string) =>
  western(s)
    .toLowerCase()
    .replace(/[\u064B-\u0652]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s*-\s*/g, '-')
    .trim()
    .split(/[\s:،]+/)
    .map((word) => word.replace(/^ال(?=..)/, ''))
    .filter(Boolean);
/** A number finds that unit or that lesson only: 1 finds 1-3 and not 10-3. */
const has = (words: string[], asked: string) =>
  words.some((w) => (/^\d+$/.test(asked) ? w === asked || w.startsWith(`${asked}-`) : w.includes(asked)));

/** The lesson that is open now: the last one taught, or the one after it when it was finished. */
export function nowIn(lessons: LessonLine[], recent = recentLessons()) {
  const last = recent.find((r) => lessons.some((l) => l.id === r.id)),
    was = lessons.findIndex((l) => l.id === last?.id),
    over = !!last && last.slide >= last.all;
  return { was, focus: was < 0 ? 0 : over && was + 1 < lessons.length ? was + 1 : was };
}
export const newestOf = (courses: LibraryCourse[], recent = recentLessons()) => {
  const r = recent.find((r) => courses.some((c) => c.lessons.some((l) => l.id === r.id)));
  return courses.find((c) => c.lessons.some((l) => l.id === r?.id)) ?? courses[0];
};

function Today({ courses }: { courses: LibraryCourse[] }) {
  const { t, lang } = useLanguage(),
    me = useMe(),
    navigate = useNavigate(),
    [recent] = useState(recentLessons),
    slides = useSlideCount();
  const [courseId, setCourse] = useState(() => newestOf(courses, recent)!.id),
    [picked, setPicked] = useState<string>();
  const course = courses.find((c) => c.id === courseId) ?? courses[0]!,
    lessons = useMemo(() => inOrder(course).filter((l) => l.files.slides), [course]);
  const { was, focus } = nowIn(lessons, recent);
  const chosen = lessons.find((l) => l.id === picked) ?? lessons[focus],
    first = Math.max(0, Math.min(focus - 1, lessons.length - 5)),
    path = lessons.slice(first, first + 5),
    stop = recent.find((r) => r.id === chosen?.id),
    resume = !!stop && stop.slide > 1 && stop.slide < stop.all;
  const picture = useRef<string | null>(null),
    [image, setImage] = useState<string | null>(null);
  const [host, board] = useScene(async (el, signal) => {
    const { mountBoard } = await import('../scenes/objects.js');
    signal.throwIfAborted();
    const b = mountBoard(el, { signal });
    if (picture.current) b.show(picture.current);
    return b;
  });
  useEffect(() => {
    let gone = false;
    if (chosen)
      void cover(chosen.id).then((url) => {
        if (gone) return;
        picture.current = url;
        setImage(url);
        board.current?.show(url);
      });
    return () => {
      gone = true;
    };
  }, [chosen, board]);
  const teach = () => {
    fillScreen();
    navigate(`/teach/${chosen!.id}${resume ? `?slide=${stop!.slide}` : ''}`, { viewTransition: true });
  };
  const hour = new Date().getHours(),
    code = chosen && lessonCode(chosen);
  return (
    <section className="today">
      <div className="now">
        <p className="hey">
          {hour < 12
            ? t('صباح الخير', 'Good morning')
            : t('مساء الخير', hour < 18 ? 'Good afternoon' : 'Good evening')}
          {t(' يا ', ', ')}
          {me?.name}
        </p>
        {chosen ? (
          <div className="pick" key={chosen.id}>
            <h1>
              {resume
                ? t('نكمّل درس ', 'Continue lesson ')
                : chosen.id === lessons[focus]?.id && was >= 0 && focus !== was
                  ? t('الجاي درس ', 'Next, lesson ')
                  : t('نشرح درس ', 'Teach lesson ')}
              <bdi>{code}</bdi>
            </h1>
            <p className="title">{chosen[lang]}</p>
            <p className="mute">
              {resume
                ? t(
                    `وقفت عند سلايد ${stop!.slide} من ${stop!.all}`,
                    `You stopped at slide ${stop!.slide} of ${stop!.all}`,
                  )
                : stop && stop.slide >= stop.all
                  ? t('خلّصت الدرس ده قبل كده', 'You finished this lesson before')
                  : t(
                      `${slides(chosen.files.slides!)}، جاهزة للشرح`,
                      `${slides(chosen.files.slides!)}, ready to teach`,
                    )}
            </p>
            <div className="row">
              <button type="button" className="btn big" onClick={teach}>
                <Icon name="play" />
                {resume ? t('كمّل الشرح', 'Continue') : t('ابدأ الشرح', 'Start teaching')}
              </button>
              <Link className="btn line big" viewTransition to={`/lessons/${chosen.id}`}>
                {t('الواجب والامتحان', 'Homework and exam')}
              </Link>
            </div>
          </div>
        ) : (
          <h1>{t('مفيش سلايدز لسه', 'No slides yet')}</h1>
        )}
      </div>
      <div className="slot board" ref={host}>
        {image && <img src={image} alt="" />}
      </div>
      {chosen && (
        <div className="way">
          {courses.length > 1 && (
            <Segments
              label={t('الصف', 'Grade')}
              value={course.id}
              onChange={(id) => {
                setCourse(id);
                setPicked(undefined);
              }}
              items={courses.map((c) => [c.id, grade(c[lang])])}
            />
          )}
          <ol className="road five" key={course.id}>
            {path.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  className={`dot${l.id === chosen.id ? ' cur' : ''}`}
                  aria-pressed={l.id === chosen.id}
                  aria-label={t(`درس ${lessonCode(l)}`, `Lesson ${lessonCode(l)}`)}
                  onClick={() => setPicked(l.id)}
                >
                  {lessonCode(l)}
                </button>
                <b>{l[lang]}</b>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

export function Find({ courses, quick = false }: { courses: LibraryCourse[]; quick?: boolean }) {
  const { t, lang } = useLanguage(),
    rowName = useRowName(),
    unitName = useUnitName(),
    [text, setText] = useState(''),
    asked = plain(text);
  const all = asked.length
      ? courses
          .flatMap((c) => c.lessons.map((l) => ({ l, c })))
          .filter(({ l, c }) => {
            const words = plain(`${rowName(l, c.unit)} ${unitName(c.unit)} ${l.unit} ${l.ar} ${l.en}`);
            return asked.every((w) => has(words, w));
          })
      : [],
    found = all.slice(0, 6);
  const label = <label htmlFor="find">{t('دوّر على درس', 'Find a lesson')}</label>;
  return (
    <section className={quick ? 'find quick' : 'find'}>
      {quick ? label : <h2>{label}</h2>}
      <input
        id="find"
        type="search"
        autoComplete="off"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t('اكتب رقمه أو كلمة من عنوانه', 'Its number or a word from its title')}
      />
      {found.length > 0 && (
        <ul>
          {found.map(({ l, c }) => (
            <li key={l.id}>
              <Link viewTransition to={`/lessons/${l.id}`}>
                <b>{rowName(l, c.unit)}</b>
                <span>{l.sort === 'lesson' && l[lang]}</span>
                <small>{grade(c[lang])}</small>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {all.length > found.length && (
        <p className="mute" role="status">
          {t(
            `وكمان ${all.length - found.length}. اكتب كلمة تانية عشان تقرّب.`,
            `And ${all.length - found.length} more. Add a word to narrow it down.`,
          )}
        </p>
      )}
      {asked.length > 0 && !found.length && (
        <p className="mute" role="status">
          {t('مفيش درس بالاسم ده.', 'No lesson matches.')}
        </p>
      )}
    </section>
  );
}

/** For the owner and the supervisor: how much of each course is ready. */
function Progress({ courses, edits }: { courses: LibraryCourse[]; edits: string[] }) {
  const { t, lang } = useLanguage(),
    unitName = useUnitName();
  const parts: [string, (l: LessonLine) => unknown][] = [
    [t('السلايدز', 'Slides'), (l) => l.files.slides],
    [t('الواجب', 'Homework'), (l) => l.files.homework],
    [t('الامتحان الورقي', 'Paper exam'), (l) => l.files.exam],
    [t('لينك الأونلاين', 'Online link'), (l) => l.form],
  ];
  return (
    <section className="ready">
      <h2>{t('المحتوى وصل لفين؟', 'How far is the content?')}</h2>
      <div>
        {courses.map((c) => {
          const all = inOrder(c),
            gap = all.find((l) => !l.files.homework || !l.files.exam);
          return (
            <article key={c.id}>
              <h3>{grade(c[lang])}</h3>
              <ul>
                {parts.map(([name, has]) => {
                  const n = all.filter(has).length;
                  return (
                    <li key={name}>
                      <span>{name}</span>
                      <b>
                        <bdi>{n}</bdi> {t('من', 'of')} <bdi>{all.length}</bdi>
                      </b>
                      <i className={n === all.length ? 'full' : ''}>
                        <u style={{ scale: `${all.length ? n / all.length : 0} 1` }} />
                      </i>
                    </li>
                  );
                })}
              </ul>
              {edits.includes(c.id) && (
                <Link
                  className="btn line"
                  viewTransition
                  to={
                    gap
                      ? `/content?course=${c.id}&term=${gap.term}&unit=${gap.unit}`
                      : `/content?course=${c.id}`
                  }
                >
                  {gap
                    ? t(`كمّل ${unitName(c.unit)} ${gap.unit}`, `Continue ${unitName(c.unit)} ${gap.unit}`)
                    : t('افتح المحتوى', 'Open the content')}
                </Link>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

/** The first page after signing in. */
export function Home() {
  useTitle('الرئيسية', 'Home');
  const { t } = useLanguage(),
    me = useMe(),
    { data, error, again } = useLoad(useCallback(loadLibrary, []), 'library');
  if (error?.status === 0) return <Kept />;
  if (!data)
    return (
      <div className="wrap">
        {error ? (
          <>
            <p className="err" role="alert">
              {t(...explain(error))}
            </p>
            <button type="button" className="btn" onClick={again}>
              {t('جرّب تاني', 'Try again')}
            </button>
          </>
        ) : (
          <p role="status">{t('لحظة واحدة…', 'One moment…')}</p>
        )}
      </div>
    );
  const courses = data.filter((c) => c.lessons.length);
  if (!courses.length)
    return (
      <div className="wrap">
        <h1>{t('أهلًا بيك', 'Welcome')}</h1>
        <p>{t('أول ما الدروس تترفع هتلاقيها هنا.', 'Lessons will appear here once they are uploaded.')}</p>
      </div>
    );
  return (
    <div className="wrap home">
      <Today courses={courses} />
      <Find courses={courses} />
      {me && me.role !== 'instructor' && <Progress courses={courses} edits={me.edits} />}
    </div>
  );
}
