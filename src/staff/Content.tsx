import { useCallback, useState } from 'react';
import { post, useLoad } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { FilePanel } from './FilePanel.tsx';
import { usePanel } from './panel.ts';
import { loadLibrary } from './Library.tsx';
import { explain } from './messages.ts';
import { GradeAndTerm, lessonCode, usePicks } from './picks.tsx';
import { useMe, useToast } from './Staff.tsx';
import { FILE_NAMES, type LibraryCourse } from './types.ts';

type Kind = keyof typeof FILE_NAMES;
const KINDS = Object.keys(FILE_NAMES) as Kind[];

function LessonForm({ course, term, line, taken = [], onSaved }: { course: string; term: number; taken?: LibraryCourse['lessons']; line?: LibraryCourse['lessons'][number]; onSaved: () => Promise<unknown> }) {
  const { t } = useLanguage(), toast = useToast(), [error, setError] = useState<unknown>();
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form); setError(undefined);
    if (!line && taken.some((l) => l.unit === Number(f.get('unit')) && l.number === Number(f.get('number')))) return setError(new Error('lesson_exists'));
    try { await post('lesson/save', { course, term, unit: line?.unit ?? Number(f.get('unit')), number: line?.number ?? Number(f.get('number')), title_ar: f.get('ar'), title_en: f.get('en') }); await onSaved(); toast(t('الدرس اتحفظ', 'Lesson saved')); if (!line) form.reset(); } catch (err) { setError(err); }
  };
  return <form className="form" onSubmit={save}>
    {!line && <div className="pair"><label>{t('رقم الوحدة أو الشابتر', 'Unit or chapter number')}<input name="unit" type="number" min={1} max={99} required /></label><label>{t('رقم الدرس', 'Lesson number')}<input name="number" type="number" min={1} max={99} required /></label></div>}
    <label>{t('العنوان بالعربي (اختياري)', 'Arabic title (optional)')}<input name="ar" dir="rtl" maxLength={120} defaultValue={line?.ar} /></label>
    <label>{t('العنوان بالإنجليزي (اختياري)', 'English title (optional)')}<input name="en" dir="ltr" maxLength={120} defaultValue={line?.en} /></label>
    {error !== undefined && <p className="err" role="alert">{t(...explain(error))}</p>}
    <button className="btn">{line ? t('احفظ العنوان', 'Save the title') : t('ضيف الدرس', 'Add the lesson')}</button>
  </form>;
}

function Grid({ courses, again }: { courses: LibraryCourse[]; again: () => Promise<unknown> }) {
  const { t } = useLanguage(), picks = usePicks(courses), [cell, setCell] = useState<{ lesson: string; kind: Kind } | null>(null), [adding, setAdding] = useState(false);
  const line = picks.inTerm.find((l) => l.id === cell?.lesson), panel = usePanel<HTMLElement>(adding ? 'new' : cell && cell.lesson + cell.kind);
  return <>
    <GradeAndTerm courses={courses} picks={picks} />
    <div className="two wide">
      <section>
        <div className="gridw"><table><thead><tr><th scope="col">{t('درس', 'Lesson')}</th>{KINDS.map((k) => <th key={k} scope="col">{t(...FILE_NAMES[k])}</th>)}</tr></thead>
          <tbody>{picks.inTerm.map((l) => <tr key={l.id}><th scope="row"><bdi>{lessonCode(l)}</bdi></th>{KINDS.map((k) => { const has = !!l.files[k]; return <td key={k}><button type="button" className={`cell${has ? ' ok' : ''}`} aria-pressed={cell?.lesson === l.id && cell.kind === k} aria-label={`${t(...FILE_NAMES[k])} ${lessonCode(l)}${t('، ', ', ')}${has ? t('موجود', 'uploaded') : t('ناقص', 'missing')}`} onClick={() => { setCell({ lesson: l.id, kind: k }); setAdding(false); }}>{has && <Icon name="ok" />}</button></td>; })}</tr>)}</tbody></table></div>
        {!picks.inTerm.length && <p>{t('مفيش دروس في الترم ده لسه.', 'No lessons in this term yet.')}</p>}
        <div className="row"><button type="button" className="btn line" aria-expanded={adding} onClick={() => { setAdding(true); setCell(null); }}><Icon name="plus" />{t('درس جديد', 'New lesson')}</button></div>
      </section>
      <section className="side" ref={panel}>
        {adding ? <><h2 tabIndex={-1}>{t(`درس جديد في ترم ${picks.term}`, `New lesson in term ${picks.term}`)}</h2><LessonForm key={picks.course.id + picks.term} course={picks.course.id} term={picks.term} taken={picks.inTerm} onSaved={again} /></>
          : cell && line ? <><h2 tabIndex={-1}>{t(...FILE_NAMES[cell.kind])}{t('، درس ', ', lesson ')}<bdi>{lessonCode(line)}</bdi></h2>
            {!line.files[cell.kind] && <p className="mute">{t('الدرس شغال من غيره، والمهندس شايف إنه لسه بيتجهّز.', 'The lesson works without it. Instructors see that it is in progress.')}</p>}
            <FilePanel key={cell.lesson + cell.kind} course={picks.course.id} lesson={cell.lesson} kind={cell.kind} onChange={again} />
            <details><summary>{t('عنوان الدرس', 'Lesson title')}</summary><LessonForm key={cell.lesson} course={picks.course.id} term={picks.term} line={line} onSaved={again} /></details></>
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
