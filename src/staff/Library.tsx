import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { get, useLoad } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { explain } from './messages.ts';
import { keptLessons } from './offline.ts';
import { GradeAndTerm, lessonCode, usePicks, useRowName, useSlideCount, useUnitName } from './picks.tsx';
import type { LessonLine, LibraryCourse, Shown } from './types.ts';

export const loadLibrary = () => get<LibraryCourse[]>('library');

export function Kept() {
  const { t } = useLanguage(), [list, setList] = useState<Shown[]>([]), slides = useSlideCount();
  useEffect(() => { keptLessons().then(setList, () => {}); }, []);
  return <div className="wrap"><h1>{t('النت مقطوع', 'You are offline')}</h1>
    {list.length ? <><p className="mute">{t('الدروس دي محفوظة على الجهاز وتقدر تشرحها دلوقتي.', 'These lessons are saved on this device. You can teach them now.')}</p><ol className="road">{list.map((l) => <li key={l.id}><Link className="dot" to={`/teach/${l.id}`}>{lessonCode(l)}</Link><b>{slides(l.slides.length)}</b></li>)}</ol></> : <p>{t('مفيش دروس محفوظة على الجهاز ده.', 'No lessons are saved on this device.')}</p>}
  </div>;
}

function Lessons({ courses }: { courses: LibraryCourse[] }) {
  const { t, lang } = useLanguage(), picks = usePicks(courses), unitName = useUnitName(), slides = useSlideCount(), rowName = useRowName(), { course, inTerm, units, unit } = picks, here = inTerm.filter((l) => l.unit === unit), papers = here.filter((l) => l.sort !== 'lesson');
  const ready = (l: LessonLine) => l.files.homework && l.files.exam ? t('الواجب والامتحان جاهزين', 'Homework and exam ready') : l.files.homework ? t('الواجب جاهز، والامتحان لسه', 'Homework ready, exam in progress') : l.files.exam ? t('الامتحان جاهز، والواجب لسه', 'Exam ready, homework in progress') : t('الواجب والامتحان لسه بيتجهّزوا', 'Homework and exam in progress');
  return <div className="wrap">
    <div className="hd"><h1>{t('هتشرح إيه النهارده؟', 'What are you teaching today?')}</h1></div>
    <GradeAndTerm courses={courses} picks={picks} />
    <div className="units" role="group" aria-label={unitName(course.unit)}>{units.map((n) => <button key={n} type="button" aria-pressed={n === unit} onClick={() => picks.set({ unit: n })}><small>{unitName(course.unit)}</small>{n}</button>)}</div>
    {!units.length && <p>{t('مفيش دروس في الترم ده لسه.', 'No lessons in this term yet.')}</p>}
    <ol className="road" key={`${course.id} ${picks.term} ${unit}`}>{here.filter((l) => l.sort === 'lesson').map((l) => <li key={l.id}>
      <Link className="dot" viewTransition to={`/lessons/${l.id}`} aria-label={t(`درس ${lessonCode(l)}`, `Lesson ${lessonCode(l)}`)}>{lessonCode(l)}</Link>
      <b>{l[lang] || (l.files.slides ? slides(l.files.slides) : t('السلايدز لسه بتتجهّز', 'Slides in progress'))}</b>
      <span>{ready(l)}</span>
    </li>)}</ol>
    {papers.length > 0 && <ul className="papers" key={`p ${course.id} ${picks.term} ${unit}`}>{papers.map((l) => <li key={l.id}><Link viewTransition to={`/lessons/${l.id}`}><Icon name="paper" /><span><b>{rowName(l, course.unit)}</b>{l.sort === 'exam' && l[lang] && <small>{l[lang]}</small>}</span></Link></li>)}</ul>}
  </div>;
}

export function Library() {
  const { t } = useLanguage(), { data, error, again } = useLoad(useCallback(loadLibrary, []), 'library');
  useEffect(() => { addEventListener('online', again); return () => removeEventListener('online', again); }, [again]);
  if (error?.status === 0) return <Kept />;
  if (!data && error) return <div className="wrap"><p className="err" role="alert">{t(...explain(error))}</p><button type="button" className="btn" onClick={again}>{t('جرّب تاني', 'Try again')}</button></div>;
  if (!data) return <p className="wrap" role="status">{t('بنحمّل الدروس…', 'Loading lessons…')}</p>;
  return data.length ? <Lessons courses={data} /> : <div className="wrap"><h1>{t('مفيش دروس لسه', 'No lessons yet')}</h1><p>{t('المالك يضيف كورس البكالوريا، وبعده الدروس من صفحة المحتوى.', 'The owner adds the Baccalaureate course, then lessons on the Content page.')}</p></div>;
}
