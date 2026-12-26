import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ApiError, post, useLoad } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { explain } from './messages.ts';
import { keepLesson, openKept } from './offline.ts';
import { lessonCode, useRowName, useSlideCount, useUnitName } from './picks.tsx';
import { FILE_NAMES, KINDS, type FileKind, type Lesson } from './types.ts';

/** Downloads the slides as soon as the page opens, and says when the lesson can be taught without internet. */
function useReady(id: string, wanted: boolean) {
  const [state, setState] = useState<{ done: number; all: number; ready: boolean; error?: unknown }>({ done: 0, all: 0, ready: false }), [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!wanted) return;
    const stop = new AbortController();
    setState({ done: 0, all: 0, ready: false });
    keepLesson(id, (done, all) => { if (!stop.signal.aborted) setState({ done, all, ready: false }); }, stop.signal)
      .then((l) => { if (!stop.signal.aborted) setState({ done: l.slides.length, all: l.slides.length, ready: true }); }, (error) => { if (!stop.signal.aborted) setState((s) => ({ ...s, error })); });
    return () => stop.abort();
  }, [id, wanted, turn]);
  return { ...state, again: () => setTurn((n) => n + 1) };
}

type Row = [ok: boolean, name: string, note: string, action?: React.ReactNode];

export function LessonPage() {
  const { id = '' } = useParams(), { t, lang } = useLanguage(), navigate = useNavigate(), unitName = useUnitName(), slides = useSlideCount(), rowName = useRowName();
  const { data: lesson, error, again } = useLoad(useCallback(async () => { const l = await post<Lesson | null>('lesson', { lesson: id }); if (!l) throw new ApiError(404, 'no_lesson'); return l; }, [id]), `lesson ${id}`);
  const count = lesson?.files.slides?.length ?? 0, ready = useReady(id, count > 0);
  const [saved, setSaved] = useState(false), offline = error?.status === 0;
  useEffect(() => { if (offline) void openKept(id).then((k) => setSaved(!!k), () => {}); }, [offline, id]);
  if (!lesson) return <div className="wrap">{error ? <><p className="err" role="alert">{error.status === 404 || error.status === 400 ? t('الدرس ده مش موجود.', 'This lesson does not exist.') : t(...explain(error))}</p>{offline && saved && <p>{t('السلايدز محفوظة على الجهاز، وتقدر تشرح دلوقتي.', 'The slides are saved on this device. You can teach now.')}</p>}<div className="row">{offline && saved && <Link className="btn" to={`/teach/${id}`}><Icon name="play" />{t('ابدأ الشرح', 'Start teaching')}</Link>}<button type="button" className="btn line" onClick={again}>{t('جرّب تاني', 'Try again')}</button><Link className="btn line" to="/lessons">{t('الدروس', 'Lessons')}</Link></div></> : <p role="status">{t('بنفتح الدرس…', 'Opening the lesson…')}</p>}</div>;

  const start = () => { document.documentElement.requestFullscreen?.().catch(() => {}); navigate(`/teach/${id}`, { viewTransition: true }); };
  const soon = t('لسه بيتجهّز، والشرح شغال عادي', 'In progress. You can still teach');
  const row = (kind: Exclude<FileKind, 'preview'>): Row => {
    const f = lesson.files[kind]?.[0], name = t(...FILE_NAMES[kind]);
    if (kind === 'slides') return [count > 0, name, count ? slides(count) : t('لسه بتتجهّز', 'In progress'), count > 0 && <em>{t('عرض بس، من غير تنزيل', 'View only')}</em>];
    if (!f) return [false, name, kind.endsWith('answers') ? t('لسه بتتجهّز', 'In progress') : soon];
    return [true, name, kind.endsWith('answers') ? t('ليك إنت بس، ومش بتظهر على شاشة العرض', 'For you only. Never appears while presenting') : t('PDF جاهز', 'PDF ready'),
      kind === 'homework' ? <a className="btn line" href={`/media/${f.id}?download`} download={`homework-${lessonCode(lesson)}.pdf`}><Icon name="down" />{t('نزّله', 'Download')}</a> : <a className="btn line" href={`/media/${f.id}`} target="_blank" rel="noopener"><Icon name="eye" />{t('افتحه', 'Open')}</a>];
  };
  const form: Row = [!!lesson.form, t('الامتحان الأونلاين', 'Online exam'), lesson.form ? 'Google Form' : soon, lesson.form && <a className="btn line" href={lesson.form} target="_blank" rel="noopener noreferrer"><Icon name="link" />{t('افتحه', 'Open')}</a>];
  const rows = KINDS[lesson.sort].flatMap((k) => (k === 'online_exam_answers' ? [form, row(k)] : [row(k)])), plain = lesson.sort !== 'lesson';
  return <div className="wrap">
    <Link className="crumb" viewTransition to={`/lessons?course=${lesson.course}&term=${lesson.term}&unit=${lesson.unit}`}>{lang === 'en' ? lesson.courseEn : lesson.courseAr}{t('، ترم ', ', term ')}{lesson.term}{t('، ', ', ')}{unitName(lesson.unitName)} {lesson.unit}</Link>
    {plain ? <><h1>{rowName(lesson, lesson.unitName)}</h1>{lesson.sort === 'exam' && lesson[lang] && <p className="title">{lesson[lang]}</p>}</> : <div className="les">
      {count > 0 && <img className="cover" src={`/media/${lesson.files.slides![0]!.id}`} alt={t('أول سلايد', 'First slide')} width={1920} height={1080} />}
      <div>
        <h1>{t('درس', 'Lesson')} <bdi>{lessonCode(lesson)}</bdi></h1>
        {lesson[lang] && <p className="title">{lesson[lang]}</p>}
        {count > 0 ? <>
          <div className={`load${ready.ready ? ' ok' : ''}`}><b role="status">{ready.error !== undefined ? t(...explain(ready.error)) : ready.ready ? t('جاهزة. اشرح حتى لو النت قطع', 'Ready. Teach even if the internet drops') : t(`بنحمّل السلايدز: ${ready.done} من ${ready.all || count}`, `Loading slides: ${ready.done} of ${ready.all || count}`)}</b><span><i style={{ width: `${ready.ready ? 100 : (ready.done / (ready.all || count)) * 100}%` }} /></span></div>
          <div className="row"><button type="button" className="btn big" disabled={!ready.ready} onClick={start}><Icon name="play" />{t('ابدأ الشرح', 'Start teaching')}</button>{ready.error !== undefined && <button type="button" className="btn line" onClick={ready.again}>{t('حمّل تاني', 'Load again')}</button>}</div>
        </> : <p>{t('سلايدز الدرس ده لسه ما اترفعتش.', 'The slides of this lesson are not uploaded yet.')}</p>}
      </div>
    </div>}
    <ul className="files">{rows.map(([ok, name, note, action]) => <li key={name} className={ok ? '' : 'miss'}><i><Icon name={ok ? 'ok' : 'miss'} /></i><div><b>{name}</b><span>{note}</span></div>{action}</li>)}</ul>
  </div>;
}
