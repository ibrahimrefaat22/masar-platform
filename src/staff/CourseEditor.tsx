import { useCallback, useState } from 'react';
import { get, post, useLoad } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { TYPES } from '../site/types.ts';
import { FilePanel } from './FilePanel.tsx';
import { usePanel } from './panel.ts';
import { explain } from './messages.ts';
import { useToast } from './Staff.tsx';

interface Row { id: string; type: keyof typeof TYPES; name_ar: string; name_en: string; about_ar: string; about_en: string; stops: { ar: string; en: string }[]; age_from: number | null; age_to: number | null; sessions: number | null; price_month: number | null; price_session: number | null; published: boolean; position: number; unit_name: 'unit' | 'chapter' }

const lines = (v: FormDataEntryValue | null) => String(v ?? '').split('\n').map((l) => l.trim()).filter(Boolean);

function Form({ row, taken, position, onSaved }: { row?: Row; taken: string[]; position: number; onSaved: (id: string) => Promise<unknown> }) {
  const { t } = useLanguage(), toast = useToast(), [error, setError] = useState<unknown>(), [uneven, setUneven] = useState(false), [type, setType] = useState(row?.type ?? 'prog');
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), number = (k: string) => (f.get(k) ? Number(f.get(k)) : null), ar = lines(f.get('stops_ar')), en = lines(f.get('stops_en')), id = row?.id ?? String(f.get('id'));
    setError(undefined); setUneven(ar.length !== en.length); if (ar.length !== en.length) return;
    if (!row && taken.includes(id)) return setError(new Error('course_exists'));
    try {
      await post('owner/courses', { id, type, name_ar: f.get('name_ar'), name_en: f.get('name_en'), about_ar: f.get('about_ar'), about_en: f.get('about_en'), stops: ar.map((a, i) => ({ ar: a, en: en[i] })), age_from: number('age_from'), age_to: number('age_to'), sessions: number('sessions'), price_month: number('price_month'), price_session: number('price_session'), published: f.get('published') === 'on', position: number('position') ?? 0, unit_name: f.get('unit_name') ?? 'unit' });
      await onSaved(id); toast(t('الكورس اتحفظ', 'Course saved'));
    } catch (err) { setError(err); }
  };
  const field = (name: keyof Row, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label>{label}<input name={name} defaultValue={(row?.[name] as string | number | null) ?? ''} {...props} /></label>;
  const whole = { type: 'number', min: 1, inputMode: 'numeric' } as const, age = { ...whole, min: 4, max: 25 };
  return <form className="form" onSubmit={save}>
    {!row && <label>{t('كود الكورس بالإنجليزي، زي python', 'Course code, such as python')}<input name="id" dir="ltr" pattern="[a-z][a-z0-9\-]{1,39}" title={t('حروف إنجليزي صغيرة وأرقام', 'Small English letters and digits')} required /></label>}
    <label>{t('النوع', 'Type')}<select value={type} onChange={(e) => setType(e.target.value as Row['type'])}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{t(...v)}</option>)}</select></label>
    {type === 'bac' && <label>{t('المنهج متقسم', 'The book is divided into')}<select name="unit_name" defaultValue={row?.unit_name}><option value="unit">{t('وحدات', 'Units')}</option><option value="chapter">{t('شباتر', 'Chapters')}</option></select></label>}
    <div className="pair">{field('name_ar', t('الاسم بالعربي', 'Arabic name'), { required: true, dir: 'rtl', maxLength: 80 })}{field('name_en', t('الاسم بالإنجليزي', 'English name'), { required: true, dir: 'ltr', maxLength: 80 })}</div>
    <div className="pair"><label>{t('الوصف بالعربي', 'Arabic description')}<textarea name="about_ar" dir="rtl" rows={3} maxLength={400} defaultValue={row?.about_ar} /></label><label>{t('الوصف بالإنجليزي', 'English description')}<textarea name="about_en" dir="ltr" rows={3} maxLength={400} defaultValue={row?.about_en} /></label></div>
    <div className="pair">{field('age_from', t('من سن', 'From age'), age)}{field('age_to', t('لحد سن', 'To age'), age)}</div>
    <div className="pair">{field('price_month', t('سعر الشهر بالجنيه', 'Price per month, EGP'), whole)}{field('price_session', t('سعر السيشن بالجنيه', 'Price per session, EGP'), whole)}</div>
    <div className="pair">{field('sessions', t('عدد السيشنات', 'Number of sessions'), whole)}<label>{t('ترتيبه في الموقع', 'Place on the site')}<input name="position" type="number" min={0} defaultValue={row?.position ?? position} /></label></div>
    <div className="pair"><label>{t('المنهج بالعربي، كل خطوة في سطر', 'Curriculum in Arabic, one step per line')}<textarea name="stops_ar" dir="rtl" rows={5} defaultValue={row?.stops.map((s) => s.ar).join('\n')} /></label><label>{t('نفس الخطوات بالإنجليزي', 'The same steps in English')}<textarea name="stops_en" dir="ltr" rows={5} defaultValue={row?.stops.map((s) => s.en).join('\n')} /></label></div>
    <label className="tick"><input name="published" type="checkbox" defaultChecked={row?.published} />{t('ظاهر في الموقع', 'Visible on the site')}</label>
    {uneven && <p className="err" role="alert">{t('عدد خطوات المنهج لازم يبقى متساوي في اللغتين.', 'The curriculum needs the same number of steps in both languages.')}</p>}
    {error !== undefined && <p className="err" role="alert">{t(...explain(error))}</p>}
    <button className="btn">{t('احفظ الكورس', 'Save the course')}</button>
  </form>;
}

export function CourseEditor() {
  const { t, lang } = useLanguage(), { data, error, again } = useLoad(useCallback(() => get<Row[]>('owner/courses'), [])), [open, setOpen] = useState<string | null>(null), row = data?.find((c) => c.id === open), panel = usePanel<HTMLElement>(open);
  return <div className="wrap">
    <div className="hd"><h1>{t('الكورسات', 'Courses')}</h1><button type="button" className="btn" onClick={() => setOpen('')}><Icon name="plus" />{t('كورس جديد', 'New course')}</button></div>
    {error && <p className="err" role="alert">{t(...explain(error))}</p>}
    {data && <div className="two wide flip">
      <ul className="staff one">{data.map((c) => <li key={c.id} className={c.published ? '' : 'offl'}><b>{lang === 'en' ? c.name_en : c.name_ar}</b><span>{c.published ? t('ظاهر', 'Visible') : t('مخفي', 'Hidden')}</span><button type="button" className="btn line sm" aria-pressed={c.id === open} onClick={() => setOpen(c.id)}>{t('عدّل', 'Edit')}<span className="vh"> {lang === 'en' ? c.name_en : c.name_ar}</span></button></li>)}{!data.length && <li>{t('مفيش كورسات لسه.', 'No courses yet.')}</li>}</ul>
      {open !== null && <section className="side" key={open} ref={panel}><h2 tabIndex={-1}>{row ? (lang === 'en' ? row.name_en : row.name_ar) : t('كورس جديد', 'New course')}</h2><Form row={row} taken={data.map((c) => c.id)} position={data.length} onSaved={async (id) => { await again(); setOpen(id); }} />
        {row && <><h2>{t('المعاينة المجانية', 'Free preview')}</h2><p className="mute">{t('الصور دي بس اللي أي زائر يقدر يشوفها.', 'These pictures are the only ones any visitor can see.')}</p><FilePanel course={row.id} lesson={null} kind="preview" /></>}</section>}
    </div>}
  </div>;
}
