import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ApiError, post, useLoad } from '../api.ts';
import { useLanguage, useTitle } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { inOrder } from './Home.tsx';
import { loadLibrary } from './Library.tsx';
import { explain } from './messages.ts';
import { keepLesson, openKept } from './offline.ts';
import { lessonCode, useRowName, useSlideCount, useUnitName } from './picks.tsx';
import { recentLessons } from './recent.ts';
import { fillScreen, Thumb } from './show.tsx';
import { FILE_NAMES, type FileKind, type Lesson } from './types.ts';

/** Downloads the slides as soon as the page opens, and says when the lesson can be taught without internet. */
function useReady(id: string, wanted: boolean) {
  const [state, setState] = useState<{ done: number; all: number; ready: boolean; error?: unknown }>({
      done: 0,
      all: 0,
      ready: false,
    }),
    [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!wanted) return;
    const stop = new AbortController();
    setState({ done: 0, all: 0, ready: false });
    keepLesson(
      id,
      (done, all) => {
        if (!stop.signal.aborted) setState({ done, all, ready: false });
      },
      stop.signal,
    ).then(
      (l) => {
        if (!stop.signal.aborted) setState({ done: l.slides.length, all: l.slides.length, ready: true });
      },
      (error) => {
        if (!stop.signal.aborted) setState((s) => ({ ...s, error }));
      },
    );
    return () => stop.abort();
  }, [id, wanted, turn]);
  return { ...state, again: () => setTurn((n) => n + 1) };
}

/** The slides that are saved on this device, for the small copies and for looking at any of them. */
function usePictures(id: string, ready: boolean) {
  const [pictures, setPictures] = useState<Blob[]>([]),
    [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    if (!ready) return;
    let gone = false,
      mine: string[] = [];
    void openKept(id).then(
      (kept) => {
        if (gone || !kept) return;
        mine = kept.pictures.map((p) => URL.createObjectURL(p));
        setPictures(kept.pictures);
        setUrls(mine);
      },
      () => {},
    );
    return () => {
      gone = true;
      mine.forEach((u) => URL.revokeObjectURL(u));
      setPictures([]);
      setUrls([]);
    };
  }, [id, ready]);
  return { pictures, urls };
}

/** The lesson before and the lesson after, on the same road. */
function Around({ id, course }: { id: string; course: string }) {
  const { t, lang } = useLanguage(),
    { data } = useLoad(loadLibrary, 'library'),
    c = data?.find((c) => c.id === course),
    lessons = c ? inOrder(c) : [],
    at = lessons.findIndex((l) => l.id === id);
  if (at < 0 || lessons.length < 2) return null;
  return (
    <nav className="around" aria-label={t('الدروس اللي جنبه', 'Lessons beside this one')}>
      <ol className="road five">
        {lessons.slice(Math.max(0, at - 1), at + 2).map((l) => (
          <li key={l.id}>
            {l.id === id ? (
              <span className="dot cur" aria-current="page">
                {lessonCode(l)}
              </span>
            ) : (
              <Link
                className="dot"
                viewTransition
                to={`/lessons/${l.id}`}
                aria-label={t(`درس ${lessonCode(l)}`, `Lesson ${lessonCode(l)}`)}
              >
                {lessonCode(l)}
              </Link>
            )}
            <b>{l[lang]}</b>
            <span>
              {l.id === id
                ? t('إنت هنا', 'You are here')
                : lessons.indexOf(l) < at
                  ? t('اللي قبله', 'Before it')
                  : t('اللي بعده', 'After it')}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function LessonPage() {
  const { id = '' } = useParams(),
    { t, lang } = useLanguage(),
    navigate = useNavigate(),
    unitName = useUnitName(),
    slides = useSlideCount(),
    rowName = useRowName();
  const {
    data: lesson,
    error,
    again,
  } = useLoad(
    useCallback(async () => {
      const l = await post<Lesson | null>('lesson', { lesson: id });
      if (!l) throw new ApiError(404, 'no_lesson');
      return l;
    }, [id]),
    `lesson ${id}`,
  );
  const label = !lesson
    ? ''
    : lesson.sort === 'lesson'
      ? lessonCode(lesson)
      : rowName(lesson, lesson.unitName);
  useTitle(
    lesson?.sort === 'lesson' ? `درس ${label}` : label || 'الدروس',
    lesson?.sort === 'lesson' ? `Lesson ${label}` : label || 'Lessons',
  );
  const count = lesson?.files.slides?.length ?? 0,
    ready = useReady(id, count > 0),
    { pictures, urls } = usePictures(id, ready.ready);
  const stop = useMemo(() => recentLessons().find((r) => r.id === id), [id]),
    over = !!stop && stop.slide >= stop.all,
    stopped = stop && !over && stop.slide > 1 ? stop.slide : 1;
  const [chosen, setChosen] = useState<{ id: string; n: number }>(),
    from = Math.min(count || 1, chosen?.id === id ? chosen.n : stopped);
  const [saved, setSaved] = useState(false),
    offline = error?.status === 0;
  useEffect(() => {
    if (offline)
      void openKept(id).then(
        (k) => setSaved(!!k),
        () => {},
      );
  }, [offline, id]);
  const film = useRef<HTMLOListElement>(null);
  // the strip shows the chosen slide, and the page itself does not move
  useEffect(() => {
    const strip = film.current,
      on = strip?.children[from - 1];
    if (strip && on) {
      const a = on.getBoundingClientRect(),
        b = strip.getBoundingClientRect();
      strip.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2;
    }
  }, [from, count]);
  if (!lesson)
    return (
      <div className="wrap">
        {error ? (
          <>
            <p className="err" role="alert">
              {error.status === 404 || error.status === 400
                ? t('الدرس ده مش موجود.', 'This lesson does not exist.')
                : t(...explain(error))}
            </p>
            {offline && saved && (
              <p>
                {t(
                  'السلايدز محفوظة على الجهاز، وتقدر تشرح دلوقتي.',
                  'The slides are saved on this device. You can teach now.',
                )}
              </p>
            )}
            <div className="row">
              {offline && saved && (
                <Link className="btn" to={`/teach/${id}`}>
                  <Icon name="play" />
                  {t('ابدأ الشرح', 'Start teaching')}
                </Link>
              )}
              <button type="button" className="btn line" onClick={again}>
                {t('جرّب تاني', 'Try again')}
              </button>
            </div>
          </>
        ) : (
          <p role="status">{t('لحظة واحدة…', 'One moment…')}</p>
        )}
      </div>
    );

  const start = (n: number) => {
    fillScreen();
    navigate(`/teach/${id}${n > 1 ? `?slide=${n}` : ''}`, {
      viewTransition: true,
      state: { lesson: true },
    });
  };
  const plain = lesson.sort !== 'lesson',
    soon =
      count > 0
        ? t('لسه بيتجهّز، والشرح شغال عادي', 'In progress. You can still teach')
        : t('لسه بيتجهّز', 'In progress');
  const file = (kind: FileKind) => lesson.files[kind]?.[0],
    name = (kind: Exclude<FileKind, 'preview'>) => t(...FILE_NAMES[kind]);
  /** A sheet of paper, with its answers on a second sheet behind it. */
  const sheet = (
    title: string,
    ok: boolean,
    note: string,
    action: ReactNode,
    answers?: Exclude<FileKind, 'preview'>,
    phone = false,
  ) => {
    const a = answers && file(answers);
    return (
      <li key={title} className={`paper${ok ? '' : ' miss'}${phone ? ' phone' : ''}${a ? ' two-of' : ''}`}>
        <div className="front">
          <b>{title}</b>
          <span>{ok ? note : soon}</span>
          {ok && action}
        </div>
        {answers &&
          (a ? (
            <a className="behind-it" href={`/media/${a.id}`} target="_blank" rel="noopener">
              <Icon name="eye" />
              <span>
                {name(answers)} <small>{t('ليك إنت بس', 'For you only')}</small>
              </span>
            </a>
          ) : (
            ok && <p className="no-answer">{t('الإجابة لسه بتتجهّز', 'Answers in progress')}</p>
          ))}
      </li>
    );
  };
  const open = (href: string, icon: 'eye' | 'link' = 'eye') => (
      <a className="btn line" href={href} target="_blank" rel="noopener noreferrer">
        <Icon name={icon} />
        {t('افتحه', 'Open')}
      </a>
    ),
    pdf = t('PDF جاهز', 'PDF ready');
  const homework = file('homework'),
    exam = file('exam'),
    review = file('review');
  return (
    <div className="wrap wide">
      <Link
        className="crumb"
        viewTransition
        to={`/lessons?course=${lesson.course}&term=${lesson.term}&unit=${lesson.unit}`}
      >
        {lang === 'en' ? lesson.courseEn : lesson.courseAr}
        {t('، ترم ', ', term ')}
        {lesson.term}
        {t('، ', ', ')}
        {unitName(lesson.unitName)} {lesson.unit}
      </Link>
      {plain ? (
        <>
          <h1>{rowName(lesson, lesson.unitName)}</h1>
          {lesson.sort === 'exam' && lesson[lang] && <p className="title">{lesson[lang]}</p>}
        </>
      ) : (
        <div className="les">
          {count > 0 && (
            <div className="easel">
              <span className="pic">
                <img
                  className="cover"
                  src={
                    from > 1 && urls[from - 1]
                      ? urls[from - 1]
                      : `/media/${lesson.files.slides![from - 1]!.id}`
                  }
                  alt={t(`هنبدأ من سلايد ${from}`, `Starting from slide ${from}`)}
                  width={1920}
                  height={1080}
                />
              </span>
              <img className="bot" src="/robot.webp" alt="" width={364} height={533} />
            </div>
          )}
          <div className="about">
            <h1>
              {t('درس', 'Lesson')} <bdi>{lessonCode(lesson)}</bdi>
            </h1>
            {lesson[lang] && <p className="title">{lesson[lang]}</p>}
            {count > 0 ? (
              <>
                <p className="mute">
                  {stopped > 1
                    ? t(
                        `وقفت عند سلايد ${stopped} من ${count}`,
                        `You stopped at slide ${stopped} of ${count}`,
                      )
                    : over
                      ? t(`خلّصته قبل كده، ${slides(count)}`, `You finished it before, ${slides(count)}`)
                      : slides(count)}
                </p>
                <div className="row">
                  <button
                    type="button"
                    className="btn big"
                    disabled={!ready.ready}
                    onClick={() => start(from)}
                  >
                    <Icon name="play" />
                    {from === 1
                      ? t('ابدأ الشرح', 'Start teaching')
                      : from === stopped
                        ? t(`كمّل من سلايد ${from}`, `Continue from slide ${from}`)
                        : t(`اشرح من سلايد ${from}`, `Teach from slide ${from}`)}
                  </button>
                  {from > 1 && (
                    <button
                      type="button"
                      className="btn line big"
                      disabled={!ready.ready}
                      onClick={() => start(1)}
                    >
                      {t('من الأول', 'From the start')}
                    </button>
                  )}
                  {ready.error !== undefined && (
                    <button type="button" className="btn line" onClick={ready.again}>
                      {t('حمّل تاني', 'Load again')}
                    </button>
                  )}
                </div>
                <div className={`load${ready.ready ? ' ok' : ''}`}>
                  <b role="status">
                    {ready.ready && <Icon name="ok" />}
                    {ready.error !== undefined
                      ? t(...explain(ready.error))
                      : ready.ready
                        ? t('جاهزة. اشرح حتى لو النت قطع', 'Ready. Teach even if the internet drops')
                        : t(
                            `بنحمّل السلايدز: ${ready.done} من ${ready.all || count}`,
                            `Loading slides: ${ready.done} of ${ready.all || count}`,
                          )}
                  </b>
                  {!ready.ready && (
                    <span>
                      <i style={{ width: `${(ready.done / (ready.all || count)) * 100}%` }} />
                    </span>
                  )}
                </div>
              </>
            ) : (
              <p>{t('سلايدز الدرس ده لسه ما اترفعتش.', 'The slides of this lesson are not uploaded yet.')}</p>
            )}
          </div>
          {count > 1 && (
            <ol className="film" ref={film} aria-label={t('سلايدز الدرس', 'Slides of the lesson')}>
              {lesson.files.slides!.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    aria-pressed={i + 1 === from}
                    aria-label={t(`سلايد ${i + 1}`, `Slide ${i + 1}`)}
                    onClick={() => setChosen({ id, n: i + 1 })}
                  >
                    <Thumb picture={pictures[i]} />
                    <span aria-hidden="true">{i + 1}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
      <section className="desk">
        {!plain && <h2>{t('ورق الدرس', 'Papers of the lesson')}</h2>}
        <ul className="files">
          {!plain &&
            sheet(
              name('homework'),
              !!homework,
              pdf,
              homework && (
                <a
                  className="btn line"
                  href={`/media/${homework.id}?download`}
                  download={`homework-${lessonCode(lesson)}.pdf`}
                >
                  <Icon name="down" />
                  {t('نزّله', 'Download')}
                </a>
              ),
              'homework_answers',
            )}
          {lesson.sort === 'review' ? (
            sheet(name('review'), !!review, pdf, review && open(`/media/${review.id}`), 'review_answers')
          ) : (
            <>
              {sheet(
                t('الامتحان الورقي', 'Paper exam'),
                !!exam,
                pdf,
                exam && open(`/media/${exam.id}`),
                'exam_answers',
              )}
              {sheet(
                t('الامتحان الأونلاين', 'Online exam'),
                !!lesson.form,
                'Google Form',
                lesson.form && open(lesson.form, 'link'),
                'online_exam_answers',
                true,
              )}
            </>
          )}
        </ul>
      </section>
      {!plain && <Around id={id} course={lesson.course} />}
    </div>
  );
}
