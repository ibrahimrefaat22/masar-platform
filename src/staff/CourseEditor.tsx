import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useBlocker, useNavigate, useSearchParams } from 'react-router';
import { western } from '../../shared/digits.ts';
import { get, post, useLoad, type CourseType } from '../api.ts';
import { useLanguage, useTitle } from '../i18n.tsx';
import { Dialog, Icon, Segments } from '../parts.tsx';
import { useScene } from '../scene.ts';
import { Object3D } from '../site/CoursePage.tsx';
import { forgetCourses, lookOf } from '../site/catalog.ts';
import { TYPES } from '../site/types.ts';
import { addressOf, DRAFT, goodAddress, missing, moved, type Row } from './courses.ts';
import { FilePanel } from './FilePanel.tsx';
import { explain } from './messages.ts';
import { useToast } from './Staff.tsx';

/** The courses as a street of shop windows, in the order visitors see them. A hidden course has its shutter down. */
function Street({ rows, again }: { rows: Row[]; again: () => Promise<unknown> }) {
  const { t, lang } = useLanguage(),
    toast = useToast(),
    [list, setList] = useState(rows),
    [error, setError] = useState<unknown>(),
    [busy, setBusy] = useState(false),
    held = useRef<number | null>(null),
    [over, setOver] = useState<number | null>(null);
  useEffect(() => setList(rows), [rows]);
  const objects = list
    .map((c) => `${c.id}:${lookOf(c)[0]}`)
    .sort()
    .join();
  const [street] = useScene(async (el, signal) => {
    const { mountShelf } = await import('../scenes/objects.js');
    signal.throwIfAborted();
    mountShelf(el, { signal });
  }, objects);
  const save = async (next: Row[], send: () => Promise<unknown>, said: string) => {
    setList(next);
    setError(undefined);
    setBusy(true);
    try {
      await send();
      toast(said);
    } catch (e) {
      setError(e);
    }
    forgetCourses();
    await again();
    setBusy(false);
  };
  const nameOf = (c: Row) => (lang === 'en' ? c.name_en : c.name_ar);
  const put = (from: number, to: number) => {
    if (busy || from === to || to < 0 || to >= list.length) return;
    const next = moved(list, from, to).map((c, position) => ({ ...c, position }));
    void save(
      next,
      () => post('owner/courses/order', { ids: next.map((c) => c.id) }),
      t(
        `${nameOf(list[from]!)} بقى رقم ${to + 1} في الموقع`,
        `${nameOf(list[from]!)} is now number ${to + 1} on the site`,
      ),
    );
  };
  const flip = (c: Row) => {
    const now = { ...c, published: !c.published };
    void save(
      list.map((o) => (o === c ? now : o)),
      () => post('owner/courses/show', { id: c.id, published: now.published }),
      now.published
        ? t(`${nameOf(c)} بقى ظاهر في الموقع`, `${nameOf(c)} is on the site now`)
        : t(`${nameOf(c)} اختفى من الموقع`, `${nameOf(c)} is off the site now`),
    );
  };
  const shown = list.filter((c) => c.published).length;
  return (
    <>
      <p className="mute">
        {t(
          `الزائر شايف ${shown} من ${list.length}، بنفس الترتيب ده.`,
          `Visitors see ${shown} of ${list.length}, in this order.`,
        )}
        <span className="hint"> {t('اسحب الكورس عشان تغيّر مكانه.', 'Drag a course to move it.')}</span>
      </p>
      {error !== undefined && (
        <p className="err" role="alert">
          {t(...explain(error))}
        </p>
      )}
      <div className="street" ref={street}>
        <ol>
          {list.map((c, i) => {
            const [object, look] = lookOf(c),
              name = nameOf(c),
              gaps = missing(c);
            return (
              <li
                key={c.id}
                data-object={object}
                className={`shop${c.published ? '' : ' shut'}${over === i ? ' here' : ''}`}
                draggable={!busy}
                onDragStart={(e) => {
                  held.current = i;
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', name);
                }}
                onDragEnd={() => {
                  held.current = null;
                  setOver(null);
                }}
                onDragOver={(e) => {
                  if (held.current === null) return;
                  e.preventDefault();
                  setOver(held.current === i ? null : i);
                }}
                onDrop={(e) => {
                  if (held.current === null) return;
                  e.preventDefault();
                  put(held.current, i);
                  held.current = null;
                  setOver(null);
                }}
                onPointerEnter={(e) => e.currentTarget.classList.add('on')}
                onPointerLeave={(e) => e.currentTarget.classList.remove('on')}
              >
                <Link
                  className="open"
                  draggable={false}
                  to={`?course=${c.id}`}
                  aria-label={t(`عدّل ${name}`, `Edit ${name}`)}
                >
                  <div className={`pane ${look}`}>
                    <div className="o" />
                    <div className="blind">
                      <b data-word={t('مخفي', 'Hidden')} />
                    </div>
                  </div>
                  <h2>{name}</h2>
                </Link>
                <p>
                  {gaps.length ? (
                    <b>
                      {t('ناقص: ', 'Missing: ')}
                      {gaps.map((g) => t(...g)).join(t('، ', ', '))}
                    </b>
                  ) : (
                    <>
                      {t(`من ${c.age_from} لـ ${c.age_to} سنة`, `Ages ${c.age_from} to ${c.age_to}`)}
                      <br />
                      {t(
                        `${c.price_month} جنيه في الشهر، ${c.price_session} للسيشن`,
                        `EGP ${c.price_month} a month, ${c.price_session} a session`,
                      )}
                    </>
                  )}
                </p>
                <div className="sill">
                  <button
                    type="button"
                    className="sw"
                    role="switch"
                    aria-checked={c.published}
                    aria-label={t(`${name} ظاهر في الموقع`, `${name} is on the site`)}
                    disabled={busy || (!c.published && gaps.length > 0)}
                    onClick={() => flip(c)}
                  >
                    <i />
                  </button>
                  <span aria-hidden="true">{c.published ? t('ظاهر', 'Visible') : t('مخفي', 'Hidden')}</span>
                  <button
                    type="button"
                    className="move"
                    disabled={busy || i === 0}
                    aria-label={t(`قدّم ${name}`, `Move ${name} earlier`)}
                    onClick={() => put(i, i - 1)}
                  >
                    <Icon name={lang === 'en' ? 'prev' : 'next'} />
                  </button>
                  <button
                    type="button"
                    className="move"
                    disabled={busy || i === list.length - 1}
                    aria-label={t(`أخّر ${name}`, `Move ${name} later`)}
                    onClick={() => put(i, i + 1)}
                  >
                    <Icon name={lang === 'en' ? 'next' : 'prev'} />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}

const EMPTY: Omit<Row, 'position'> = {
  id: '',
  type: 'prog',
  name_ar: '',
  name_en: '',
  about_ar: '',
  about_en: '',
  stops: [],
  age_from: null,
  age_to: null,
  sessions: null,
  price_month: null,
  price_session: null,
  published: false,
  unit_name: 'unit',
};
/** What was being written when the session ended, once. */
const draftOf = (id: string): Row | null => {
  try {
    const kept = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null') as { id: string; d: Row } | null;
    return kept?.id === id ? kept.d : null;
  } catch {
    return null;
  }
};
/** The field grows with its text, but it holds one line. */
const oneLine = (e: React.KeyboardEvent) => {
  if (e.key === 'Enter') e.preventDefault();
};
type Numbers = 'age_from' | 'age_to' | 'sessions' | 'price_month' | 'price_session';

/** The course page itself, with every word and number on it open for writing. */
function Maker({ row, rows, again }: { row?: Row; rows: Row[]; again: () => Promise<unknown> }) {
  const { t, lang } = useLanguage(),
    toast = useToast(),
    go = useNavigate(),
    form = useRef<HTMLFormElement>(null),
    title = useRef<HTMLHeadingElement>(null);
  const [saved, setSaved] = useState<Row>(
      () => row ?? { ...EMPTY, position: Math.max(-1, ...rows.map((c) => c.position)) + 1 },
    ),
    [d, setD] = useState(() => draftOf(row?.id ?? '') ?? saved),
    [ownAddress, setOwn] = useState(() => !row && !!d.id),
    [typing, setTyping] = useState<{ k: Numbers; text: string }>(),
    [error, setError] = useState<unknown>(),
    [wrong, setWrong] = useState<string>(),
    [busy, setBusy] = useState(false);
  const id = row?.id ?? (ownAddress ? d.id : addressOf(d.name_en)),
    dirty = JSON.stringify(d) !== JSON.stringify(saved),
    gaps = missing(d),
    set = (more: Partial<Row>) => {
      setD((now) => ({ ...now, ...more }));
      setWrong(undefined);
      setError(undefined);
    };
  const free = useRef(false),
    blocker = useBlocker(
      ({ currentLocation: a, nextLocation: b }) =>
        dirty && !free.current && a.pathname + a.search !== b.pathname + b.search,
    );
  const draft = useRef({ id: row?.id ?? '', d, dirty });
  draft.current = { id: row?.id ?? '', d: { ...d, id: ownAddress || row ? d.id : '' }, dirty };
  useEffect(() => {
    sessionStorage.removeItem(DRAFT);
    const keepIt = () => {
      if (draft.current.dirty) sessionStorage.setItem(DRAFT, JSON.stringify(draft.current));
    };
    addEventListener('signed-out', keepIt);
    return () => removeEventListener('signed-out', keepIt);
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', stay);
    return () => removeEventListener('beforeunload', stay);
  }, [dirty]);
  useEffect(() => {
    scrollTo({ top: 0, behavior: 'instant' });
    title.current?.focus({ preventScroll: true });
  }, []);

  /** Says what is wrong in words and goes to that place. */
  const stop = (name: string, words: string) => {
    setWrong(words);
    form.current?.querySelector<HTMLElement>(`[name="${name}"]`)?.focus();
  };
  const save = async () => {
    const stops = d.stops.map((s) => ({ ar: s.ar.trim(), en: s.en.trim() })).filter((s) => s.ar || s.en),
      half = d.stops.findIndex((s) => !s.ar.trim() !== !s.en.trim());
    if (!d.name_ar.trim()) return stop('name_ar', t('اكتب اسم الكورس بالعربي.', 'Write the Arabic name.'));
    if (!d.name_en.trim())
      return stop('name_en', t('اكتب اسم الكورس بالإنجليزي.', 'Write the English name.'));
    if (!row && !goodAddress(id))
      return stop(
        'id',
        t(
          'لينك الصفحة محتاج حرفين إنجليزي على الأقل، حروف صغيرة وأرقام بس.',
          'The page link needs at least two small English letters or digits, starting with a letter.',
        ),
      );
    if (!row && rows.some((c) => c.id === id)) return stop('id', t(...explain(new Error('course_exists'))));
    if (
      [d.age_from, d.age_to].some((n) => n !== null && (n < 4 || n > 25)) ||
      (d.age_from !== null && d.age_to !== null && d.age_from > d.age_to)
    )
      return stop(
        'age_from',
        t('السن من 4 لـ 25، والأصغر الأول.', 'Ages go from 4 to 25, the smaller one first.'),
      );
    const zero = (['sessions', 'price_month', 'price_session'] as const).find((k) => d[k] === 0);
    if (zero)
      return stop(
        zero,
        t('العدد والأسعار لازم تبقى أكبر من صفر.', 'The number and the prices must be more than zero.'),
      );
    if (half >= 0)
      return stop(
        `stop_${half}_${d.stops[half]!.ar.trim() ? 'en' : 'ar'}`,
        t(
          `الخطوة ${half + 1} مكتوبة بلغة واحدة. اكتبها باللغتين.`,
          `Step ${half + 1} is written in one language. Write it in both.`,
        ),
      );
    if (d.published && gaps.length)
      return stop(
        d.age_from === null
          ? 'age_from'
          : d.age_to === null
            ? 'age_to'
            : d.price_month === null
              ? 'price_month'
              : 'price_session',
        t(
          `عشان يظهر في الموقع ناقصه: ${gaps.map((g) => g[0]).join('، ')}.`,
          `To be on the site it still needs ${gaps.map((g) => g[1]).join(', ')}.`,
        ),
      );
    const next: Row = {
      ...d,
      id,
      stops,
      name_ar: d.name_ar.trim(),
      name_en: d.name_en.trim(),
      about_ar: d.about_ar.trim(),
      about_en: d.about_en.trim(),
    };
    setBusy(true);
    setError(undefined);
    try {
      await post('owner/courses', next);
      forgetCourses();
      setSaved(next);
      setD(next);
      toast(t('الكورس اتحفظ', 'Course saved'));
      free.current = !row;
      await again();
      if (!row) await go(`?course=${id}`, { replace: true });
    } catch (e) {
      setError(e);
    }
    free.current = false;
    setBusy(false);
  };

  const [object, look] = lookOf({ id, type: d.type }),
    name = lang === 'en' ? saved.name_en : saved.name_ar;
  const words = (k: 'name_ar' | 'name_en' | 'about_ar' | 'about_en', label: string, max: number) => (
    <label className={k}>
      <span>{label}</span>
      <textarea
        name={k}
        rows={1}
        dir={k.endsWith('ar') ? 'rtl' : 'ltr'}
        lang={k.slice(-2)}
        maxLength={max}
        value={d[k]}
        onKeyDown={oneLine}
        onChange={(e) => set({ [k]: e.target.value.replace(/\n/g, ' ') })}
      />
    </label>
  );
  const number = (k: Numbers, label: string, seen = true) => (
    <label className={seen ? '' : 'bare'}>
      <span className={seen ? '' : 'vh'}>{label}</span>
      <input
        name={k}
        dir="ltr"
        inputMode="numeric"
        autoComplete="off"
        maxLength={8}
        value={typing?.k === k ? typing.text : (d[k] ?? '')}
        onBlur={() => setTyping(undefined)}
        onChange={(e) => {
          // whole numbers only: what follows a decimal point is dropped, not joined to the number
          const text = western(e.target.value).replace(/[^\d.٫]/g, ''),
            n = text.split(/[.٫]/)[0];
          setTyping({ k, text });
          set({ [k]: n ? Number(n) : null });
        }}
      />
    </label>
  );
  const step = (i: number, k: 'ar' | 'en', text: string) =>
    set({ stops: d.stops.map((s, n) => (n === i ? { ...s, [k]: text } : s)) });
  const addStep = () => {
    set({ stops: [...d.stops, { ar: '', en: '' }] });
    requestAnimationFrame(() =>
      form.current?.querySelector<HTMLElement>(`[name="stop_${d.stops.length}_ar"]`)?.focus(),
    );
  };
  return (
    <form
      className="maker"
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="wrap">
        <Link className="crumb" to="/manage-courses">
          {t('كل الكورسات', 'All courses')}
        </Link>
        <h1 tabIndex={-1} ref={title}>
          {row ? name : t('كورس جديد', 'New course')}
        </h1>
        <p className="mute">
          {t(
            'دي صفحة الكورس زي ما الزائر بيشوفها. اكتب في مكان الكلام نفسه.',
            'This is the course page as visitors see it. Write right where the words are.',
          )}
        </p>
        <div className="row">
          <Segments<CourseType>
            label={t('نوع الكورس', 'Course type')}
            value={d.type}
            onChange={(type) => set({ type })}
            items={(Object.keys(TYPES) as CourseType[]).map((k) => [k, t(...TYPES[k])])}
          />
          {d.type === 'bac' && (
            <Segments
              label={t('المنهج متقسم', 'The book is divided into')}
              value={d.unit_name}
              onChange={(unit_name) => set({ unit_name })}
              items={[
                ['unit', t('وحدات', 'Units')],
                ['chapter', t('شباتر', 'Chapters')],
              ]}
            />
          )}
        </div>
      </div>
      <section className={`cv ${look}`} aria-label={t('أول الصفحة', 'Top of the page')}>
        <div className="wrap">
          <div className="words">
            {words('name_ar', t('الاسم بالعربي', 'Arabic name'), 80)}
            {words('name_en', t('الاسم بالإنجليزي', 'English name'), 80)}
            {words('about_ar', t('الوصف بالعربي', 'Arabic description'), 400)}
            {words('about_en', t('الوصف بالإنجليزي', 'English description'), 400)}
            {!row && (
              <label className="link">
                <span>{t('لينك الصفحة', 'Page link')}</span>
                <span className="url" dir="ltr">
                  /courses/
                  <input
                    name="id"
                    value={id}
                    maxLength={40}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(e) => {
                      setOwn(true);
                      set({ id: e.target.value.toLowerCase().trim() });
                    }}
                  />
                </span>
              </label>
            )}
          </div>
          <Object3D object={object} />
        </div>
      </section>
      <div className="wrap">
        <div className="facts">
          <fieldset>
            <legend>{t('السن', 'Age')}</legend>
            <div>
              {t('من', 'From')} {number('age_from', t('من سن', 'From age'), false)} {t('لـ', 'to')}{' '}
              {number('age_to', t('لحد سن', 'To age'), false)}
            </div>
          </fieldset>
          {number('sessions', t('عدد السيشنات', 'Number of sessions'))}
          {number('price_month', t('سعر الشهر بالجنيه', 'Price per month, EGP'))}
          {number('price_session', t('سعر السيشن بالجنيه', 'Price per session, EGP'))}
        </div>
        <h2>{t('هيمشي في إيه؟', 'What it covers')}</h2>
        {d.stops.length > 0 ? (
          <ol className="road five">
            {d.stops.map((s, i) => (
              <li key={i}>
                <span className="dot">{i + 1}</span>
                <textarea
                  rows={1}
                  name={`stop_${i}_ar`}
                  dir="rtl"
                  lang="ar"
                  maxLength={60}
                  aria-label={t(`الخطوة ${i + 1} بالعربي`, `Step ${i + 1} in Arabic`)}
                  placeholder="بالعربي"
                  value={s.ar}
                  onKeyDown={oneLine}
                  onChange={(e) => step(i, 'ar', e.target.value.replace(/\n/g, ' '))}
                />
                <textarea
                  rows={1}
                  name={`stop_${i}_en`}
                  dir="ltr"
                  lang="en"
                  maxLength={60}
                  aria-label={t(`الخطوة ${i + 1} بالإنجليزي`, `Step ${i + 1} in English`)}
                  placeholder="English"
                  value={s.en}
                  onKeyDown={oneLine}
                  onChange={(e) => step(i, 'en', e.target.value.replace(/\n/g, ' '))}
                />
                <button
                  type="button"
                  className="drop1"
                  aria-label={t(`شيل الخطوة ${i + 1}`, `Remove step ${i + 1}`)}
                  onClick={() => set({ stops: d.stops.filter((_, n) => n !== i) })}
                >
                  <Icon name="close" />
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mute">
            {t(
              'لسه مفيش خطوات. الجزء ده مش هيظهر للزائر غير لما تضيف أول خطوة.',
              'No steps yet. Visitors see this part once you add the first step.',
            )}
          </p>
        )}
        <div className="row">
          <button type="button" className="btn line" onClick={addStep}>
            <Icon name="plus" />
            {t('خطوة كمان', 'Add a step')}
          </button>
        </div>
        <h2 id="free">{t('شوف قبل ما تشترك', 'See it before you join')}</h2>
        {row ? (
          <section className="side" aria-labelledby="free">
            <p className="mute">
              {t(
                'الصور دي بس اللي أي زائر يقدر يشوفها من غير حساب. بتتحفظ أول ما ترفعها.',
                'These pictures are the only ones visitors can see without an account. They are saved as soon as you upload them.',
              )}
            </p>
            <FilePanel course={row.id} lesson={null} kind="preview" onChange={forgetCourses} />
          </section>
        ) : (
          <p className="mute">
            {t(
              'احفظ الكورس الأول، وبعدها ترفع سلايدز المعاينة هنا.',
              'Save the course first, then upload the free slides here.',
            )}
          </p>
        )}
      </div>
      <div className="savebar">
        <div className="wrap">
          <label className="tick">
            <input
              name="published"
              type="checkbox"
              checked={d.published}
              onChange={(e) => set({ published: e.target.checked })}
            />
            {t('ظاهر في الموقع', 'Visible on the site')}
          </label>
          {wrong || error !== undefined ? (
            <p role="alert">{wrong ?? t(...explain(error))}</p>
          ) : (
            <p role="status">
              {dirty
                ? t('فيه تعديلات لسه ماتحفظتش', 'Some changes are not saved yet')
                : row
                  ? t('كله محفوظ', 'Everything is saved')
                  : ''}
            </p>
          )}
          {row && saved.published && !dirty && (
            <a className="btn line" href={`/courses/${row.id}`} target="_blank" rel="noopener">
              <Icon name="eye" />
              {t('شوفه', 'See it')}
              <span>{t('في الموقع', 'on the site')}</span>
            </a>
          )}
          <button className="btn" disabled={busy || !dirty}>
            {busy ? t('بنحفظ…', 'Saving…') : t('احفظ الكورس', 'Save the course')}
          </button>
        </div>
      </div>
      {blocker.state === 'blocked' && (
        <Dialog
          className="big slim"
          label={t('تعديلات ماتحفظتش', 'Unsaved changes')}
          onClose={() => blocker.reset?.()}
        >
          <h2>{t('فيه تعديلات لسه ماتحفظتش', 'Some changes are not saved yet')}</h2>
          <p>{t('لو خرجت دلوقتي هتضيع.', 'They are lost if you leave now.')}</p>
          <div className="row">
            <button type="button" className="btn" onClick={() => blocker.reset?.()}>
              {t('كمّل تعديل', 'Keep editing')}
            </button>
            <button type="button" className="btn line" onClick={() => blocker.proceed?.()}>
              {t('اخرج من غير حفظ', 'Leave without saving')}
            </button>
          </div>
        </Dialog>
      )}
    </form>
  );
}

export function CourseEditor() {
  useTitle('الكورسات', 'Courses');
  const { t } = useLanguage(),
    [query] = useSearchParams(),
    { data, error, again } = useLoad(useCallback(() => get<Row[]>('owner/courses'), [])),
    id = query.get('course'),
    fresh = query.has('new'),
    row = data?.find((c) => c.id === id);
  if (data && (fresh || row)) return <Maker key={fresh ? ' new' : id} row={row} rows={data} again={again} />;
  return (
    <div className="wrap">
      <div className="hd">
        <h1>{t('الكورسات', 'Courses')}</h1>
        <Link className="btn" to="?new">
          <Icon name="plus" />
          {t('كورس جديد', 'New course')}
        </Link>
      </div>
      {error && (
        <p className="err" role="alert">
          {t(...explain(error))}
        </p>
      )}
      {data &&
        (data.length ? (
          <Street rows={data} again={again} />
        ) : (
          <p>{t('مفيش كورسات لسه. ضيف أول كورس.', 'No courses yet. Add the first one.')}</p>
        ))}
    </div>
  );
}
