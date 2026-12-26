import { useCallback, useState } from 'react';
import { post, useLoad } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { FilePanel } from './FilePanel.tsx';
import { usePanel } from './panel.ts';
import { loadLibrary } from './Library.tsx';
import { explain } from './messages.ts';
import { GradeAndTerm, lessonCode, usePicks, useRowName } from './picks.tsx';
import { useMe, useToast } from './Staff.tsx';
import { FILE_NAMES, KINDS, type LibraryCourse, type Sort } from './types.ts';

type Kind = keyof typeof FILE_NAMES;

function LessonForm({ course, term, line, taken = [], onSaved }: { course: string; term: number; taken?: LibraryCourse['lessons']; line?: LibraryCourse['lessons'][number]; onSaved: () => Promise<unknown> }) {
  const { t } = useLanguage(), toast = useToast(), [error, setError] = useState<unknown>(), [picked, setSort] = useState<Sort>('lesson'), sort = line?.sort ?? picked;
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form); setError(undefined);
    if (!line && taken.some((l) => l.sort === sort && l.unit === Number(f.get('unit')) && l.number === Number(f.get('number') ?? 1))) return setError(new Error('lesson_exists'));
    try { await post('lesson/save', { course, sort, term, unit: line?.unit ?? Number(f.get('unit')), number: line?.number ?? Number(f.get('number') ?? 1), title_ar: f.get('ar'), title_en: f.get('en'), form: f.get('form') ?? '' }); await onSaved(); toast(t('اتحفظ', 'Saved')); if (!line) form.reset(); } catch (err) { setError(err); }
  };
  return <form className="form" onSubmit={save}>
    {!line && <label>{t('النوع', 'Type')}<select value={sort} onChange={(e) => setSort(e.target.value as Sort)}><option value="lesson">{t('درس', 'Lesson')}</option><option value="exam">{t('امتحان على الوحدة كلها', 'Exam for the whole unit')}</option><option value="review">{t('مراجعة', 'Review')}</option></select></label>}
    {!line && <div className="pair"><label>{t('رقم الوحدة أو الشابتر', 'Unit or chapter number')}<input name="unit" type="number" min={1} max={99} required /></label>{sort !== 'exam' && <label>{sort === 'review' ? t('رقم أول درس فيها', 'Number of its first lesson') : t('رقم الدرس', 'Lesson number')}<input name="number" type="number" min={1} max={99} required defaultValue={sort === 'review' ? 1 : undefined} key={sort} /></label>}</div>}
    <label>{t('العنوان بالعربي (اختياري)', 'Arabic title (optional)')}<input name="ar" dir="rtl" maxLength={120} defaultValue={line?.ar} /></label>
    <label>{t('العنوان بالإنجليزي (اختياري)', 'English title (optional)')}<input name="en" dir="ltr" maxLength={120} defaultValue={line?.en} /></label>
    {sort !== 'review' && <label>{t('لينك الامتحان الأونلاين (اختياري)', 'Online exam link (optional)')}<input name="form" type="url" dir="ltr" maxLength={300} placeholder="https://forms.gle/…" defaultValue={line?.form} /></label>}
    {error !== undefined && <p className="err" role="alert">{t(...explain(error))}</p>}
    <button className="btn">{line ? t('احفظ', 'Save') : t('ضيفه', 'Add it')}</button>
  </form>;
}

function Grid({ courses, again }: { courses: LibraryCourse[]; again: () => Promise<unknown> }) {
  const { t, lang } = useLanguage(), picks = usePicks(courses), [cell, setCell] = useState<{ lesson: string; kind: Kind } | null>(null), [adding, setAdding] = useState(false), rowName = useRowName();
  const line = picks.inTerm.find((l) => l.id === cell?.lesson), panel = usePanel<HTMLElement>(adding ? 'new' : cell && cell.lesson + cell.kind);
  const lessons = picks.inTerm.filter((l) => l.sort === 'lesson'), papers = picks.inTerm.filter((l) => l.sort !== 'lesson'), name = (l: LibraryCourse['lessons'][number]) => rowName(l, picks.course.unit);
  const cellOf = (l: LibraryCourse['lessons'][number], k: Kind) => { const has = !!l.files[k]; return <button type="button" className={`cell${has ? ' ok' : ''}`} aria-pressed={cell?.lesson === l.id && cell.kind === k} aria-label={`${t(...FILE_NAMES[k])}${t('، ', ', ')}${name(l)}${t('، ', ', ')}${has ? t('موجود', 'uploaded') : t('ناقص', 'missing')}`} onClick={() => { setCell({ lesson: l.id, kind: k }); setAdding(false); }}>{has && <Icon name="ok" />}</button>; };
  return <>
    <GradeAndTerm courses={courses} picks={picks} />
    <div className="two wide">
      <section>
        <div className="gridw"><table><thead><tr><th scope="col">{t('درس', 'Lesson')}</th>{KINDS.lesson.map((k) => <th key={k} scope="col">{t(...FILE_NAMES[k])}</th>)}</tr></thead>
          <tbody>{lessons.map((l) => <tr key={l.id}><th scope="row"><bdi>{lessonCode(l)}</bdi></th>{KINDS.lesson.map((k) => <td key={k}>{cellOf(l, k)}</td>)}</tr>)}</tbody></table></div>
        {papers.length > 0 && <><h2>{t('امتحانات ومراجعات على الوحدة كلها', 'Exams and reviews for a whole unit')}</h2><ul className="paperset">{papers.map((l) => <li key={l.id}><b>{name(l)}{l.sort === 'exam' && l[lang] && <small>{l[lang]}</small>}</b><div>{KINDS[l.sort].map((k) => <span key={k}>{cellOf(l, k)}<small aria-hidden="true">{t(...FILE_NAMES[k])}</small></span>)}</div></li>)}</ul></>}
        {!picks.inTerm.length && <p>{t('مفيش دروس في الترم ده لسه.', 'No lessons in this term yet.')}</p>}
        <div className="row"><button type="button" className="btn line" aria-expanded={adding} onClick={() => { setAdding(true); setCell(null); }}><Icon name="plus" />{t('درس أو امتحان جديد', 'New lesson or exam')}</button></div>
      </section>
      <section className="side" ref={panel}>
        {adding ? <><h2 tabIndex={-1}>{t(`إضافة في ترم ${picks.term}`, `Add to term ${picks.term}`)}</h2><LessonForm key={picks.course.id + picks.term} course={picks.course.id} term={picks.term} taken={picks.inTerm} onSaved={again} /></>
          : cell && line ? <><h2 tabIndex={-1}>{t(...FILE_NAMES[cell.kind])}{t('، ', ', ')}{name(line)}</h2>
            {!line.files[cell.kind] && line.sort === 'lesson' && <p className="mute">{t('الدرس شغال من غيره، والمهندس شايف إنه لسه بيتجهّز.', 'The lesson works without it. Instructors see that it is in progress.')}</p>}
            <FilePanel key={cell.lesson + cell.kind} course={picks.course.id} lesson={cell.lesson} kind={cell.kind} onChange={again} />
            <details><summary>{line.sort === 'review' ? t('العنوان', 'Title') : t('العنوان ولينك الامتحان الأونلاين', 'Title and online exam link')}</summary><LessonForm key={cell.lesson} course={picks.course.id} term={picks.term} line={line} onSaved={again} /></details></>
            : <><h2>{t('اختار خانة من الجدول', 'Choose a cell in the table')}</h2><p>{t('العلامة معناها الملف موجود. الخانة الفاضية لسه ناقصة.', 'A tick means the file is there. An empty cell is still missing.')}</p></>}
      </section>
    </div>
  </>;
}

export function Content() {
  const { t } = useLanguage(), me = useMe()!, { data, error, again } = useLoad(useCallback(loadLibrary, [])), mine = data?.filter((c) => me.edits.includes(c.id));
  return <div className="wrap">
    <div className="hd"><h1>{t('المحتوى', 'Content')}</h1>{me.role === 'supervisor' && <p className="mute">{t('الكورسات اللي المالك سلّمها لك.', 'The courses the owner gave you.')}</p>}</div>
    {error && <p className="err" role="alert">{t(...explain(error))}</p>}
    {mine && (mine.length ? <Grid courses={mine} again={again} /> : <p>{me.role === 'owner' ? t('ضيف كورس بكالوريا من صفحة الكورسات، وبعده ضيف دروسه هنا.', 'Add a Baccalaureate course on the Courses page, then its lessons here.') : t('المالك لسه ما سلّمكش كورسات.', 'The owner has not given you any courses yet.')}</p>)}
  </div>;
}
