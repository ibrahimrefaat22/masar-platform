import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ApiError, post, useLoad } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { explain } from './messages.ts';
import { keepLesson, openKept } from './offline.ts';
import { lessonCode, useSlideCount, useUnitName } from './picks.tsx';
import type { FileKind, Lesson } from './types.ts';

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

export function LessonPage() {
  const { id = '' } = useParams(), { t, lang } = useLanguage(), navigate = useNavigate(), unitName = useUnitName(), slides = useSlideCount();
  const { data: lesson, error, again } = useLoad(useCallback(async () => { const l = await post<Lesson | null>('lesson', { lesson: id }); if (!l) throw new ApiError(404, 'no_lesson'); return l; }, [id]));
  const count = lesson?.files.slides?.length ?? 0, ready = useReady(id, count > 0);
  const [saved, setSaved] = useState(false), offline = error?.status === 0;
  useEffect(() => { if (offline) void openKept(id).then((k) => setSaved(!!k), () => {}); }, [offline, id]);
  if (!lesson) return <div className="wrap">{error ? <><p className="err" role="alert">{error.status === 404 || error.status === 400 ? t('الدرس ده مش موجود.', 'This lesson does not exist.') : t(...explain(error))}</p>{offline && saved && <p>{t('السلايدز محفوظة على الجهاز، وتقدر تشرح دلوقتي.', 'The slides are saved on this device. You can teach now.')}</p>}<div className="row">{offline && saved && <Link className="btn" to={`/teach/${id}`}><Icon name="play" />{t('ابدأ الشرح', 'Start teaching')}</Link>}<button type="button" className="btn line" onClick={again}>{t('جرّب تاني', 'Try again')}</button><Link className="btn line" to="/lessons">{t('الدروس', 'Lessons')}</Link></div></> : <p role="status">{t('بنفتح الدرس…', 'Opening the lesson…')}</p>}</div>;

  const start = () => { document.documentElement.requestFullscreen?.().catch(() => {}); navigate(`/teach/${id}`); };
  const file = (kind: FileKind) => lesson.files[kind]?.[0], soon = t('لسه بيتجهّز، والشرح شغال عادي', 'In progress. You can still teach');
  const rows: [ok: boolean, name: string, note: string, action?: React.ReactNode][] = [
    [count > 0, t('السلايدز', 'Slides'), count ? slides(count) : t('لسه بتتجهّز', 'In progress'), count > 0 && <em>{t('عرض بس، من غير تنزيل', 'View only')}</em>],
    ...([['homework', 'واجب الطالب', 'Student homework'], ['exam', 'الامتحان', 'Exam']] as const).flatMap(([kind, ar, en]): typeof rows => {
      const paper = file(kind), answers = file(`${kind}_answers`), open = (f: { id: string }) => <a className="btn line" href={`/media/${f.id}`} target="_blank" rel="noopener"><Icon name="eye" />{t('افتحه', 'Open')}</a>;
      return [
        [!!paper, t(ar, en), paper ? t('PDF جاهز', 'PDF ready') : soon, paper && (kind === 'homework' ? <a className="btn line" href={`/media/${paper.id}?download`} download={`homework-${lessonCode(lesson)}.pdf`}><Icon name="down" />{t('نزّله', 'Download')}</a> : open(paper))],
        [!!answers, kind === 'homework' ? t('إجابة الواجب', 'Homework answers') : t('إجابة الامتحان', 'Exam answers'), answers ? t('ليك إنت بس، ومش بتظهر على شاشة العرض', 'For you only. Never appears while presenting') : t('لسه بتتجهّز', 'In progress'), answers && open(answers)],
      ];
    }),
  ];
  return <div className="wrap">
    <Link className="crumb" to={`/lessons?course=${lesson.course}&term=${lesson.term}&unit=${lesson.unit}`}>{lang === 'en' ? lesson.courseEn : lesson.courseAr}{t('، ترم ', ', term ')}{lesson.term}{t('، ', ', ')}{unitName(lesson.unitName)} {lesson.unit}</Link>
    <div className="les">
      {count > 0 && <img className="cover" src={`/media/${lesson.files.slides![0]!.id}`} alt={t('أول سلايد', 'First slide')} width={1920} height={1080} />}
      <div>
        <h1>{t('درس', 'Lesson')} <bdi>{lessonCode(lesson)}</bdi></h1>
        {lesson[lang] && <p className="title">{lesson[lang]}</p>}
        {count > 0 ? <>
          <div className={`load${ready.ready ? ' ok' : ''}`}><b role="status">{ready.error !== undefined ? t(...explain(ready.error)) : ready.ready ? t('جاهزة. اشرح حتى لو النت قطع', 'Ready. Teach even if the internet drops') : t(`بنحمّل السلايدز: ${ready.done} من ${ready.all || count}`, `Loading slides: ${ready.done} of ${ready.all || count}`)}</b><span><i style={{ width: `${ready.ready ? 100 : (ready.done / (ready.all || count)) * 100}%` }} /></span></div>
          <div className="row"><button type="button" className="btn big" disabled={!ready.ready} onClick={start}><Icon name="play" />{t('ابدأ الشرح', 'Start teaching')}</button>{ready.error !== undefined && <button type="button" className="btn line" onClick={ready.again}>{t('حمّل تاني', 'Load again')}</button>}</div>
        </> : <p>{t('سلايدز الدرس ده لسه ما اترفعتش.', 'The slides of this lesson are not uploaded yet.')}</p>}
      </div>
    </div>
    <ul className="files">{rows.map(([ok, name, note, action]) => <li key={name} className={ok ? '' : 'miss'}><i><Icon name={ok ? 'ok' : 'miss'} /></i><div><b>{name}</b><span>{note}</span></div>{action}</li>)}</ul>
  </div>;
}
