import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { get, useLoad } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { explain } from './messages.ts';
import { keptLessons } from './offline.ts';
import { GradeAndTerm, lessonCode, usePicks, useSlideCount, useUnitName } from './picks.tsx';
import type { LibraryCourse, Shown } from './types.ts';

export const loadLibrary = () => get<LibraryCourse[]>('library');

function Kept() {
  const { t } = useLanguage(), [list, setList] = useState<Shown[]>([]), slides = useSlideCount();
  useEffect(() => { keptLessons().then(setList, () => {}); }, []);
  return <div className="wrap"><h1>{t('النت مقطوع', 'You are offline')}</h1>
    {list.length ? <><p className="mute">{t('الدروس دي محفوظة على الجهاز وتقدر تشرحها دلوقتي.', 'These lessons are saved on this device. You can teach them now.')}</p><ol className="road">{list.map((l) => <li key={l.id}><Link className="dot" to={`/teach/${l.id}`}>{lessonCode(l)}</Link><b>{slides(l.slides.length)}</b></li>)}</ol></> : <p>{t('مفيش دروس محفوظة على الجهاز ده.', 'No lessons are saved on this device.')}</p>}
  </div>;
}

function Lessons({ courses }: { courses: LibraryCourse[] }) {
  const { t, lang } = useLanguage(), picks = usePicks(courses), unitName = useUnitName(), slides = useSlideCount(), { course, inTerm, units, unit } = picks;
  return <div className="wrap">
    <div className="hd"><h1>{t('هتشرح إيه النهارده؟', 'What are you teaching today?')}</h1></div>
    <GradeAndTerm courses={courses} picks={picks} />
    <div className="units" role="group" aria-label={unitName(course.unit)}>{units.map((n) => <button key={n} type="button" aria-pressed={n === unit} onClick={() => picks.set({ unit: n })}><small>{unitName(course.unit)}</small>{n}</button>)}</div>
    {!units.length && <p>{t('مفيش دروس في الترم ده لسه.', 'No lessons in this term yet.')}</p>}
    <ol className="road">{inTerm.filter((l) => l.unit === unit).map((l) => <li key={l.id}>
      <Link className="dot" to={`/lessons/${l.id}`} aria-label={t(`درس ${lessonCode(l)}`, `Lesson ${lessonCode(l)}`)}>{lessonCode(l)}</Link>
      <b>{l[lang] || (l.files.slides ? slides(l.files.slides) : t('السلايدز لسه بتتجهّز', 'Slides in progress'))}</b>
      <span>{l.files.homework ? t('معاه واجب', 'Homework ready') : t('الواجب لسه بيتجهّز', 'Homework in progress')}</span>
    </li>)}</ol>
  </div>;
}

export function Library() {
  const { t } = useLanguage(), { data, error, again } = useLoad(useCallback(loadLibrary, []));
  useEffect(() => { addEventListener('online', again); return () => removeEventListener('online', again); }, [again]);
  if (!data && error?.status === 0) return <Kept />;
  if (!data && error) return <div className="wrap"><p className="err" role="alert">{t(...explain(error))}</p><button type="button" className="btn" onClick={again}>{t('جرّب تاني', 'Try again')}</button></div>;
  if (!data) return <p className="wrap" role="status">{t('بنحمّل الدروس…', 'Loading lessons…')}</p>;
  return data.length ? <Lessons courses={data} /> : <div className="wrap"><h1>{t('مفيش دروس لسه', 'No lessons yet')}</h1><p>{t('المالك يضيف كورس البكالوريا، وبعده الدروس من صفحة المحتوى.', 'The owner adds the Baccalaureate course, then lessons on the Content page.')}</p></div>;
}
