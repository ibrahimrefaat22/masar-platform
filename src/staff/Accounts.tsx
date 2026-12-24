import { useCallback, useState } from 'react';
import { get, post, useLoad } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { usePanel } from './panel.ts';
import { explain } from './messages.ts';
import { useMe, useToast } from './Staff.tsx';
import type { Role } from './types.ts';

interface Person { id: string; login: string; name: string; role: Role; active: boolean; edits: string[] }
interface CourseName { id: string; name_ar: string; name_en: string }
const ROLES: [Role, [string, string]][] = [['instructor', ['مهندس', 'Instructor']], ['supervisor', ['سوبرفايزر', 'Supervisor']], ['owner', ['مالك', 'Owner']]];

function Form({ person, courses, self, onSaved }: { person?: Person; courses: CourseName[]; self: boolean; onSaved: () => Promise<unknown> }) {
  const { t, lang } = useLanguage(), toast = useToast(), [error, setError] = useState<unknown>(), [role, setRole] = useState<Role>(person?.role ?? 'instructor'), [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); setError(undefined); setBusy(true);
    try { await post('owner/staff', { id: person?.id, login: f.get('login'), name: f.get('name'), role, active: person?.active ?? true, password: f.get('password'), edits: f.getAll('edits') }); toast(t('الحساب اتحفظ', 'Account saved')); await onSaved(); } catch (err) { setError(err); setBusy(false); }
  };
  return <form className="form" onSubmit={save} autoComplete="off">
    <label>{t('الاسم', 'Name')}<input name="name" required minLength={2} maxLength={80} defaultValue={person?.name} /></label>
    {person ? <p>{t('بيدخل باسم:', 'Signs in as:')} <bdi>{person.login}</bdi></p> : <label>{t('رقم الموبايل أو اسم المستخدم', 'Mobile number or username')}<input name="login" dir="ltr" required autoComplete="off" autoCapitalize="none" spellCheck={false} /></label>}
    <label>{person ? t('باسورد جديد (سيبه فاضي لو مش هتغيّره)', 'New password (leave empty to keep it)') : t('الباسورد، 10 حروف أو أكتر', 'Password, 10 characters or more')}<input name="password" type="password" dir="ltr" minLength={10} maxLength={72} required={!person} autoComplete="new-password" /></label>
    {!self && <label>{t('الدور', 'Role')}<select value={role} onChange={(e) => setRole(e.target.value as Role)}>{ROLES.map(([k, v]) => <option key={k} value={k}>{t(...v)}</option>)}</select></label>}
    {role === 'supervisor' && <fieldset><legend>{t('الكورسات اللي يعدّل محتواها', 'Courses this person may change')}</legend>{courses.map((c) => <label key={c.id} className="tick"><input type="checkbox" name="edits" value={c.id} defaultChecked={person?.edits.includes(c.id)} />{lang === 'en' ? c.name_en : c.name_ar}</label>)}</fieldset>}
    {role === 'owner' && !self && <p className="err">{t('المالك يقدر يعمل كل حاجة، حتى إيقاف الحسابات.', 'An owner can do everything, including stopping accounts.')}</p>}
    {error !== undefined && <p className="err" role="alert">{t(...explain(error))}</p>}
    <button className="btn" disabled={busy}>{person ? t('احفظ', 'Save') : t('ضيف الحساب', 'Add the account')}</button>
  </form>;
}

export function Accounts() {
  const { t } = useLanguage(), me = useMe()!, toast = useToast(), [open, setOpen] = useState<string | null>(null), [failed, setFailed] = useState<unknown>();
  const { data, error, again } = useLoad(useCallback(async () => { const [people, courses] = await Promise.all([get<Person[]>('owner/staff'), get<CourseName[]>('owner/courses')]); return { people, courses }; }, [])), person = data?.people.find((p) => p.id === open), panel = usePanel<HTMLElement>(open);
  const flip = async (p: Person) => { setFailed(undefined); try { await post('owner/staff', { ...p, active: !p.active }); await again(); toast(p.active ? t(`حساب ${p.name} اتوقف`, `${p.name} is stopped`) : t(`حساب ${p.name} رجع شغال`, `${p.name} is active again`)); } catch (e) { setFailed(e); } };
  return <div className="wrap">
    <div className="hd"><h1>{t('الحسابات', 'Accounts')}</h1><button type="button" className="btn" onClick={() => setOpen('')}><Icon name="plus" />{t('حساب جديد', 'New account')}</button></div>
    <p className="mute">{t('التوقيف بيشتغل فورًا، والمحتوى بيتقفل على الحساب.', 'Stopping an account locks the content for it at once.')}</p>
    {(failed ?? error) !== undefined && <p className="err" role="alert">{t(...explain(failed ?? error))}</p>}
    {data && <div className="two wide flip">
      <ul className="staff one">{data.people.map((p) => <li key={p.id} className={p.active ? '' : 'offl'}>
        <div><b>{p.name}</b><small>{t(...ROLES.find(([k]) => k === p.role)![1])}</small></div><span>{p.active ? t('شغال', 'Active') : t('موقوف', 'Stopped')}</span>
        <button type="button" className="btn line sm" aria-pressed={p.id === open} onClick={() => setOpen(p.id)}>{t('عدّل', 'Edit')}<span className="vh"> {p.name}</span></button>
        <button type="button" className="sw" role="switch" aria-checked={p.active} aria-label={t(`حساب ${p.name} شغال`, `${p.name} is active`)} disabled={p.id === me.id} onClick={() => flip(p)}><i /></button>
      </li>)}</ul>
      {open !== null && <section className="side" key={open} ref={panel}><h2 tabIndex={-1}>{person ? person.name : t('حساب جديد', 'New account')}</h2><Form person={person} courses={data.courses} self={person?.id === me.id} onSaved={async () => { await again(); setOpen(null); }} /></section>}
    </div>}
  </div>;
}
