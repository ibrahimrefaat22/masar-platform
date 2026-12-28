import { useCallback, useState } from 'react';
import { get, post, useLoad } from '../api.ts';
import { useLanguage, useTitle } from '../i18n.tsx';
import { Dialog, Icon } from '../parts.tsx';
import { useScene } from '../scene.ts';
import { Object3D } from '../site/CoursePage.tsx';
import { explain } from './messages.ts';
import { inRank, newPassword, type Person } from './people.ts';
import { useMe, useToast } from './Staff.tsx';
import type { Role } from './types.ts';

interface CourseName {
  id: string;
  name_ar: string;
  name_en: string;
}
type Words = [ar: string, en: string];
const ROLES: Record<Role, { name: Words; can: Words; look: string }> = {
  instructor: {
    name: ['مهندس', 'Instructor'],
    can: ['يفتح كل الدروس ويشرح منها.', 'Opens every lesson and teaches from it.'],
    look: 'olive',
  },
  supervisor: {
    name: ['سوبرفايزر', 'Supervisor'],
    can: [
      'زي المهندس، وكمان يرفع محتوى الكورسات اللي تختارها.',
      'Like an instructor, and also uploads content for the courses you choose.',
    ],
    look: 'pale',
  },
  owner: {
    name: ['مالك', 'Owner'],
    can: [
      'كل حاجة: المحتوى والكورسات والحسابات، حتى إيقافها.',
      'Everything: content, courses and accounts, including stopping them.',
    ],
    look: 'stone',
  },
};

/** The sign-in details, shown once after a password is set, ready to send to the person. */
function Handover({ name, login, password }: { name: string; login: string; password: string }) {
  const { t } = useLanguage(),
    [copied, setCopied] = useState(false),
    address = `${location.origin}/sign-in`;
  const text = t(
    `أهلًا ${name}، ده حسابك على منصة مسار.\nاللينك: ${address}\nالاسم: ${login}\nالباسورد: ${password}`,
    `Hello ${name}, this is your account on the Masar platform.\nLink: ${address}\nName: ${login}\nPassword: ${password}`,
  );
  return (
    <div className="handover">
      <p>
        {t(
          'ابعت البيانات دي للشخص نفسه. الباسورد مش هيظهر تاني بعد ما تقفل.',
          'Send these details to that person only. The password is not shown again after you close this.',
        )}
      </p>
      <dl>
        <div>
          <dt>{t('اللينك', 'Link')}</dt>
          <dd dir="ltr">{address}</dd>
        </div>
        <div>
          <dt>{t('الاسم', 'Name')}</dt>
          <dd dir="ltr">{login}</dd>
        </div>
        <div>
          <dt>{t('الباسورد', 'Password')}</dt>
          <dd dir="ltr">{password}</dd>
        </div>
      </dl>
      <div className="row">
        <button
          type="button"
          className="btn"
          onClick={() =>
            navigator.clipboard.writeText(text).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
        >
          <Icon name={copied ? 'ok' : 'paper'} />
          {copied ? t('اتنسخت', 'Copied') : t('انسخ البيانات', 'Copy the details')}
        </button>
        <button className="btn line" formMethod="dialog" formNoValidate>
          {t('تمام', 'Done')}
        </button>
      </div>
    </div>
  );
}

/** The badge being filled in, and the form beside it. */
function Editor({
  person,
  courses,
  self,
  again,
  onClose,
}: {
  person?: Person;
  courses: CourseName[];
  self: boolean;
  again: () => Promise<unknown>;
  onClose: () => void;
}) {
  const { t, lang } = useLanguage(),
    toast = useToast(),
    [d, setD] = useState({
      name: person?.name ?? '',
      login: person?.login ?? '',
      password: '',
      role: person?.role ?? ('instructor' as Role),
      edits: person?.edits ?? [],
    });
  const [error, setError] = useState<unknown>(),
    [busy, setBusy] = useState(false),
    [seen, setSeen] = useState(false),
    [sent, setSent] = useState<{ login: string; password: string }>(),
    role = ROLES[d.role],
    title = person ? person.name : t('حساب جديد', 'New account');
  const set = (more: Partial<typeof d>) => {
    setD((now) => ({ ...now, ...more }));
    setError(undefined);
  };
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    if (sent) return; // the "Done" button closes the dialog
    e.preventDefault();
    setError(undefined);
    setBusy(true);
    try {
      await post('owner/staff', {
        id: person?.id,
        login: d.login,
        name: d.name.trim(),
        role: d.role,
        active: person?.active ?? true,
        password: d.password,
        edits: d.role === 'supervisor' ? d.edits : [],
      });
      await again();
      toast(t('الحساب اتحفظ', 'Account saved'));
      if (d.password && !self) setSent({ login: d.login.trim(), password: d.password });
      else onClose();
    } catch (err) {
      setError(err);
    }
    setBusy(false);
  };
  return (
    <Dialog keep className="big issue" label={title} onClose={onClose}>
      <header>
        <h2>{sent ? t(`حساب ${d.name.trim()} جاهز`, `${d.name.trim()}'s account is ready`) : title}</h2>
        <button
          type="button"
          className="move"
          aria-label={t('اقفل', 'Close')}
          onClick={(e) => e.currentTarget.closest('dialog')!.close()}
        >
          <Icon name="close" />
        </button>
      </header>
      <div className="inside">
        <div className="badge" aria-hidden="true">
          <div className={`mug ${role.look}`}>
            <Object3D object={d.role} />
          </div>
          <b>{d.name.trim() || t('الاسم هنا', 'Name here')}</b>
          <span>{t(...role.name)}</span>
        </div>
        <form method="dialog" onSubmit={save} autoComplete="off">
          {sent ? (
            <Handover name={d.name.trim()} {...sent} />
          ) : (
            <>
              <label>
                {t('الاسم', 'Name')}
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  value={d.name}
                  onChange={(e) => set({ name: e.target.value })}
                />
              </label>
              {person ? (
                <p>
                  {t('بيدخل باسم:', 'Signs in as:')} <bdi>{person.login}</bdi>
                </p>
              ) : (
                <label>
                  {t('رقم الموبايل أو اسم المستخدم', 'Mobile number or username')}
                  <input
                    name="login"
                    dir="ltr"
                    required
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={d.login}
                    onChange={(e) => set({ login: e.target.value })}
                  />
                </label>
              )}
              {!self && (
                <fieldset>
                  <legend>{t('الدور', 'Role')}</legend>
                  <div className="ranks">
                    {(Object.keys(ROLES) as Role[]).map((k) => (
                      <label key={k}>
                        <input
                          type="radio"
                          name="role"
                          value={k}
                          checked={d.role === k}
                          onChange={() => set({ role: k })}
                        />
                        <b>{t(...ROLES[k].name)}</b>
                        <span>{t(...ROLES[k].can)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              {d.role === 'supervisor' && (
                <fieldset>
                  <legend>{t('الكورسات اللي يعدّل محتواها', 'Courses this person may change')}</legend>
                  <div className="ticks">
                    {courses.map((c) => (
                      <label key={c.id} className="tick">
                        <input
                          type="checkbox"
                          checked={d.edits.includes(c.id)}
                          onChange={(e) =>
                            set({
                              edits: e.target.checked
                                ? [...d.edits, c.id]
                                : d.edits.filter((id) => id !== c.id),
                            })
                          }
                        />
                        {lang === 'en' ? c.name_en : c.name_ar}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <div className="passrow">
                <label>
                  {person
                    ? t('باسورد جديد (سيبه فاضي لو مش هتغيّره)', 'New password (leave empty to keep it)')
                    : t('الباسورد، 10 حروف أو أكتر', 'Password, 10 characters or more')}
                  <input
                    name="password"
                    type={seen ? 'text' : 'password'}
                    dir="ltr"
                    minLength={10}
                    maxLength={72}
                    required={!person}
                    autoComplete="new-password"
                    value={d.password}
                    onChange={(e) => set({ password: e.target.value })}
                  />
                </label>
                <button
                  type="button"
                  className="move"
                  aria-pressed={seen}
                  aria-label={t('اظهر الكلمة', 'Show the password')}
                  onClick={() => setSeen(!seen)}
                >
                  <Icon name={seen ? 'hide' : 'eye'} />
                </button>
                <button
                  type="button"
                  className="btn line"
                  onClick={() => {
                    set({ password: newPassword() });
                    setSeen(true);
                  }}
                >
                  {t('اقترح واحد', 'Suggest one')}
                </button>
              </div>
              {person && d.password && (
                <p className="mute">
                  {t(
                    'الباسورد الجديد بيخرّج الحساب من كل الأجهزة.',
                    'A new password signs this account out of every device.',
                  )}
                </p>
              )}
              {error !== undefined && (
                <p className="err" role="alert">
                  {t(...explain(error))}
                </p>
              )}
              <button className="btn" disabled={busy}>
                {busy
                  ? t('بنحفظ…', 'Saving…')
                  : person
                    ? t('احفظ', 'Save')
                    : t('ضيف الحساب', 'Add the account')}
              </button>
            </>
          )}
        </form>
      </div>
    </Dialog>
  );
}

export function Accounts() {
  useTitle('الحسابات', 'Accounts');
  const { t, lang } = useLanguage(),
    me = useMe()!,
    toast = useToast(),
    [open, setOpen] = useState<string | null>(null),
    [failed, setFailed] = useState<unknown>(),
    [busy, setBusy] = useState('');
  const { data, error, again } = useLoad(
    useCallback(async () => {
      const [people, courses] = await Promise.all([
        get<Person[]>('owner/staff'),
        get<CourseName[]>('owner/courses'),
      ]);
      return { people: inRank(people), courses };
    }, []),
  );
  const person = data?.people.find((p) => p.id === open),
    working = data?.people.filter((p) => p.active).length ?? 0;
  const [rack] = useScene(
    async (el, signal) => {
      const { mountShelf } = await import('../scenes/objects.js');
      signal.throwIfAborted();
      mountShelf(el, { signal });
    },
    data?.people.map((p) => p.id + p.role).join(),
  );
  const flip = async (p: Person) => {
    setFailed(undefined);
    setBusy(p.id);
    try {
      await post('owner/staff/active', { id: p.id, active: !p.active });
      await again();
      toast(
        p.active
          ? t(`حساب ${p.name} اتوقف`, `${p.name} is stopped`)
          : t(`حساب ${p.name} رجع شغال`, `${p.name} is active again`),
      );
    } catch (e) {
      setFailed(e);
    }
    setBusy('');
  };
  const nameOf = (id: string) => {
    const c = data!.courses.find((o) => o.id === id);
    return c ? (lang === 'en' ? c.name_en : c.name_ar) : '';
  };
  return (
    <div className="wrap">
      <div className="hd">
        <h1>{t('الحسابات', 'Accounts')}</h1>
        <button type="button" className="btn" onClick={() => setOpen('')}>
          <Icon name="plus" />
          {t('حساب جديد', 'New account')}
        </button>
      </div>
      {data && (
        <p className="mute">
          {t(
            `${working} شغالين من ${data.people.length}. لما توقف حساب، المحتوى بيتقفل عليه فورًا.`,
            `${working} of ${data.people.length} are active. Stopping an account locks the content for it at once.`,
          )}
        </p>
      )}
      {(failed ?? error) !== undefined && (
        <p className="err" role="alert">
          {t(...explain(failed ?? error))}
        </p>
      )}
      <div className="rack" ref={rack}>
        {data && (
          <ul>
            {data.people.map((p) => {
              const role = ROLES[p.role],
                mine = p.id === me.id;
              return (
                <li
                  key={p.id}
                  data-object={p.role}
                  className={p.active ? '' : 'asleep'}
                  onPointerEnter={(e) => e.currentTarget.classList.add('on')}
                  onPointerLeave={(e) => e.currentTarget.classList.remove('on')}
                >
                  <div className="badge">
                    <button
                      type="button"
                      className="open"
                      aria-label={t(`عدّل ${p.name}`, `Edit ${p.name}`)}
                      onClick={() => setOpen(p.id)}
                    >
                      <div className={`mug ${p.active ? role.look : 'stone'}`}>
                        <div className="o" />
                        {!p.active && <em data-word={t('موقوف', 'Stopped')} />}
                      </div>
                      <b>{p.name}</b>
                    </button>
                    <span>
                      {t(...role.name)}
                      {mine && t('، حسابك', ', you')}
                    </span>
                    <bdi>{p.login}</bdi>
                    {p.role === 'supervisor' && (
                      <p>
                        {p.edits.length ? (
                          <>
                            {t('يعدّل: ', 'May change: ')}
                            {p.edits.map(nameOf).filter(Boolean).join(t('، ', ', '))}
                          </>
                        ) : (
                          t('لسه مالوش كورسات يعدّلها.', 'No courses to change yet.')
                        )}
                      </p>
                    )}
                    {!mine && (
                      <div className="sill">
                        <button
                          type="button"
                          className="sw"
                          role="switch"
                          aria-checked={p.active}
                          aria-label={t(`حساب ${p.name} شغال`, `${p.name} is active`)}
                          disabled={busy === p.id}
                          onClick={() => flip(p)}
                        >
                          <i />
                        </button>
                        <span aria-hidden="true">
                          {p.active ? t('شغال', 'Active') : t('موقوف', 'Stopped')}
                        </span>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {data && open !== null && (
        <Editor
          key={open}
          person={person}
          courses={data.courses}
          self={person?.id === me.id}
          again={again}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
