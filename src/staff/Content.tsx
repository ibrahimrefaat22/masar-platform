import { useCallback, useEffect, useRef, useState } from 'react';
import { post, useLoad } from '../api.ts';
import { useLanguage, useTitle } from '../i18n.tsx';
import { Dialog, Icon } from '../parts.tsx';
import { FilePanel } from './FilePanel.tsx';
import { forgetCovers } from './Home.tsx';
import { loadLibrary, Sign } from './Library.tsx';
import { explain } from './messages.ts';
import { GradeAndTerm, usePicks, useRowName, useUnitName } from './picks.tsx';
import { SortFiles, type Arrived } from './SortFiles.tsx';
import { dropped } from './sorting.ts';
import { useMe, useToast } from './Staff.tsx';
import { FILE_NAMES, KINDS, type LibraryCourse, type Sort } from './types.ts';

type Kind = keyof typeof FILE_NAMES;

function LessonForm({
  course,
  term,
  line,
  taken = [],
  onSaved,
}: {
  course: string;
  term: number;
  taken?: LibraryCourse['lessons'];
  line?: LibraryCourse['lessons'][number];
  onSaved: (made?: { sort: Sort; unit: number; number: number }) => Promise<unknown>;
}) {
  const { t } = useLanguage(),
    toast = useToast(),
    [error, setError] = useState<unknown>(),
    [picked, setSort] = useState<Sort>('lesson'),
    sort = line?.sort ?? picked;
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError(undefined);
    const made = line
      ? undefined
      : { sort, unit: Number(f.get('unit')), number: Number(f.get('number') ?? 1) };
    if (made && taken.some((l) => spotOf(l) === spotOf(made))) return setError(new Error('lesson_exists'));
    try {
      await post('lesson/save', {
        course,
        sort,
        term,
        unit: line?.unit ?? made!.unit,
        number: line?.number ?? made!.number,
        title_ar: f.get('ar'),
        title_en: f.get('en'),
        form: f.get('form') ?? '',
        fresh: !line,
      });
      toast(t('اتحفظ', 'Saved'));
      await onSaved(made);
    } catch (err) {
      setError(err);
    }
  };
  return (
    <form className="form" onSubmit={save}>
      {!line && (
        <label>
          {t('النوع', 'Type')}
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="lesson">{t('درس', 'Lesson')}</option>
            <option value="exam">{t('امتحان على الوحدة كلها', 'Exam for the whole unit')}</option>
            <option value="review">{t('مراجعة', 'Review')}</option>
          </select>
        </label>
      )}
      {!line && (
        <div className="pair">
          <label>
            {t('رقم الوحدة أو الشابتر', 'Unit or chapter number')}
            <input name="unit" type="number" min={1} max={99} required />
          </label>
          {sort !== 'exam' && (
            <label>
              {sort === 'review'
                ? t('رقم أول درس فيها', 'Number of its first lesson')
                : t('رقم الدرس', 'Lesson number')}
              <input
                name="number"
                type="number"
                min={1}
                max={99}
                required
                defaultValue={sort === 'review' ? 1 : undefined}
                key={sort}
              />
            </label>
          )}
        </div>
      )}
      <label>
        {t('العنوان بالعربي (اختياري)', 'Arabic title (optional)')}
        <input name="ar" dir="rtl" maxLength={120} defaultValue={line?.ar} />
      </label>
      <label>
        {t('العنوان بالإنجليزي (اختياري)', 'English title (optional)')}
        <input name="en" dir="ltr" maxLength={120} defaultValue={line?.en} />
      </label>
      {sort !== 'review' && (
        <label>
          {t('لينك الامتحان الأونلاين (اختياري)', 'Online exam link (optional)')}
          <input
            name="form"
            type="url"
            dir="ltr"
            maxLength={300}
            placeholder="https://forms.gle/…"
            defaultValue={line?.form}
          />
        </label>
      )}
      {error !== undefined && (
        <p className="err" role="alert">
          {t(...explain(error))}
        </p>
      )}
      <button className="btn">{line ? t('احفظ', 'Save') : t('ضيفه', 'Add it')}</button>
    </form>
  );
}

type Line = LibraryCourse['lessons'][number];

/** Takes away a place that was added by mistake. The second press does it. */
function Remove({ line, name, onDone }: { line: Line; name: string; onDone: () => void }) {
  const { t } = useLanguage(),
    toast = useToast(),
    [sure, setSure] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>();
  const go = async () => {
    if (!sure) return setSure(true);
    setBusy(true);
    try {
      await post('lesson/remove', { lesson: line.id });
      toast(t(`${name} اتمسح`, `${name} was deleted`));
      onDone();
    } catch (e) {
      setError(e);
      setBusy(false);
      setSure(false);
    }
  };
  return (
    <>
      {error !== undefined && (
        <p className="err" role="alert">
          {t(...explain(error))}
        </p>
      )}
      <div className="row">
        <button type="button" className={`btn${sure ? '' : ' line'}`} disabled={busy} onClick={go}>
          {sure ? t('أيوه، امسحه', 'Yes, delete it') : t(`امسح ${name}`, `Delete ${name}`)}
        </button>
        {sure && !busy && (
          <button type="button" className="btn line" onClick={() => setSure(false)}>
            {t('لا، سيبه', 'No, keep it')}
          </button>
        )}
      </div>
    </>
  );
}
const missing = (l: Line) => [
  ...KINDS[l.sort].filter((k) => !l.files[k]),
  ...(l.sort !== 'review' && !l.form ? ['form' as const] : []),
];
const spotOf = (l: Pick<Line, 'sort' | 'unit' | 'number'>) => `${l.sort} ${l.unit}-${l.number}`;

/** A lesson as a folder. Its papers stand out of it, and what is missing is an empty outline. */
function Binder({
  line,
  name,
  fresh,
  onOpen,
}: {
  line: Line;
  name: string;
  fresh: number;
  onOpen: () => void;
}) {
  const { t, lang } = useLanguage(),
    all = missing(line),
    title = line.sort === 'lesson' || line.sort === 'exam' ? line[lang] : '';
  // the answers of a paper that is not there yet go without saying
  const base: Partial<Record<Kind, Kind | 'form'>> = {
      homework_answers: 'homework',
      exam_answers: 'exam',
      online_exam_answers: 'form',
      review_answers: 'review',
    },
    gaps = all.filter((g) => g === 'form' || !base[g] || !(all as string[]).includes(base[g]));
  const words = gaps.map((g) =>
    g === 'form'
      ? t('لينك الأونلاين', 'online link')
      : lang === 'en'
        ? FILE_NAMES[g][1].toLowerCase()
        : FILE_NAMES[g][0],
  );
  const leaf = (kind: Kind, answers: Kind, text: string) => (
    <span className={`leaf${line.files[kind] ? '' : ' gap'}`}>
      {line.files[answers] && <i />}
      <b>{text}</b>
    </span>
  );
  return (
    <button type="button" className="binder" onClick={onOpen}>
      <span className="peek" aria-hidden="true">
        {line.sort === 'lesson' &&
          (line.files.slides ? (
            <span className="pics">
              <Sign key={fresh} id={line.id} />
            </span>
          ) : (
            <span className="leaf wide gap">
              <b>{t('السلايدز', 'Slides')}</b>
            </span>
          ))}
        {line.sort === 'lesson' && leaf('homework', 'homework_answers', t('واجب', 'Work'))}
        {line.sort !== 'review' && leaf('exam', 'exam_answers', t('امتحان', 'Exam'))}
        {line.sort !== 'review' && (
          <span className={`leaf tel${line.form ? '' : ' gap'}`}>
            <b>{t('أونلاين', 'Online')}</b>
          </span>
        )}
        {line.sort === 'review' && leaf('review', 'review_answers', t('مراجعة', 'Review'))}
      </span>
      <span className="flap">
        <b>{name}</b>
        {title && <span>{title}</span>}
        {gaps.length ? (
          <small>
            {t('ناقص: ', 'Missing: ')}
            {words.join(t('، ', ', '))}
          </small>
        ) : (
          <small className="full">
            <Icon name="ok" />
            {t('كامل', 'Complete')}
          </small>
        )}
      </span>
    </button>
  );
}

/** The folder opened: every paper of the lesson, with its versions. */
function Opened({
  course,
  line,
  name,
  start,
  onChange,
  onRemoved,
  onClose,
}: {
  course: LibraryCourse;
  line: Line;
  name: string;
  start: Kind | 'about';
  onChange: (kind: Kind | 'about') => Promise<unknown>;
  onRemoved: () => void;
  onClose: () => void;
}) {
  const { t, lang } = useLanguage(),
    [at, setAt] = useState(start),
    [opened, setOpened] = useState([start]),
    panel = useRef<HTMLElement>(null);
  const pick = (k: Kind | 'about') => {
    setAt(k);
    setOpened((now) => (now.includes(k) ? now : [...now, k]));
    if (matchMedia('(max-width: 860px)').matches)
      requestAnimationFrame(() =>
        panel.current?.scrollIntoView({
          block: 'start',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        }),
      );
  };
  const state = (has: boolean) => (has ? t('موجود', 'uploaded') : t('ناقص', 'missing')),
    about =
      line.sort === 'review' ? t('العنوان', 'Title') : t('العنوان ولينك الأونلاين', 'Title and online link'),
    linked = line.sort === 'review' ? !!line[lang] : !!line.form;
  return (
    <Dialog keep className="big" label={name} onClose={onClose}>
      <header>
        <h2>
          {name}
          {line.sort === 'lesson' && line[lang] && <small>{line[lang]}</small>}
        </h2>
        <button type="button" className="btn line" onClick={onClose}>
          <Icon name="close" />
          {t('اقفل', 'Close')}
        </button>
      </header>
      <div className="inside">
        <ul className="leaves">
          {KINDS[line.sort].map((k) => (
            <li key={k}>
              <button
                type="button"
                aria-pressed={at === k}
                className={line.files[k] ? 'has' : ''}
                aria-label={`${t(...FILE_NAMES[k])}${t('، ', ', ')}${state(!!line.files[k])}`}
                onClick={() => pick(k)}
              >
                <b>{t(...FILE_NAMES[k])}</b>
                <Icon name={line.files[k] ? 'ok' : 'up'} />
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              aria-pressed={at === 'about'}
              className={linked ? 'has' : ''}
              onClick={() => pick('about')}
            >
              <b>{about}</b>
              <Icon name={linked ? 'ok' : 'link'} />
            </button>
          </li>
        </ul>
        <section className="side" ref={panel}>
          {opened.map((k) => (
            <div key={k} hidden={k !== at}>
              {k === 'about' ? (
                <>
                  <h3>{about}</h3>
                  <LessonForm
                    course={course.id}
                    term={line.term}
                    line={line}
                    onSaved={() => onChange('about')}
                  />
                  {!Object.keys(line.files).length && <Remove line={line} name={name} onDone={onRemoved} />}
                </>
              ) : (
                <>
                  <h3>{t(...FILE_NAMES[k])}</h3>
                  {!line.files[k] && line.sort === 'lesson' && (
                    <p>
                      {k === 'slides'
                        ? t(
                            'من غير السلايدز المهندس مش هيقدر يشرح الدرس.',
                            'Without slides the lesson cannot be taught.',
                          )
                        : t(
                            'الدرس شغال من غيره، والمهندس شايف إنه لسه بيتجهّز.',
                            'The lesson works without it. Instructors see that it is in progress.',
                          )}
                    </p>
                  )}
                  <FilePanel course={course.id} lesson={line.id} kind={k} onChange={() => void onChange(k)} />
                </>
              )}
            </div>
          ))}
        </section>
      </div>
    </Dialog>
  );
}

/** The Google Form links of one unit, written together. */
function Links({
  course,
  lines,
  onSaved,
  onClose,
}: {
  course: LibraryCourse;
  lines: Line[];
  onSaved: () => Promise<unknown>;
  onClose: () => void;
}) {
  const { t, lang } = useLanguage(),
    toast = useToast(),
    rowName = useRowName(),
    [failed, setFailed] = useState<{ id: string; error: unknown }>(),
    [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      changed = lines.filter((l) => String(f.get(l.id) ?? '').trim() !== l.form);
    setFailed(undefined);
    setBusy(true);
    let error: { id: string; error: unknown } | undefined;
    for (const l of changed) {
      try {
        await post('lesson/save', {
          course: course.id,
          sort: l.sort,
          term: l.term,
          unit: l.unit,
          number: l.number,
          title_ar: l.ar,
          title_en: l.en,
          form: String(f.get(l.id)).trim(),
        });
      } catch (err) {
        error = { id: l.id, error: err };
        break;
      }
    }
    await onSaved();
    setBusy(false);
    if (error) return setFailed(error);
    if (changed.length) toast(t('اللينكات اتحفظت', 'The links were saved'));
    onClose();
  };
  return (
    <Dialog
      keep
      className="big"
      label={t('لينكات الامتحانات الأونلاين', 'Online exam links')}
      onClose={onClose}
    >
      <header>
        <h2>{t('لينكات الامتحانات الأونلاين', 'Online exam links')}</h2>
        <button type="button" className="btn line" onClick={onClose}>
          <Icon name="close" />
          {t('اقفل', 'Close')}
        </button>
      </header>
      <form className="form" onSubmit={save}>
        {lines.map((l) => (
          <label key={l.id}>
            {rowName(l, course.unit)}
            {l.sort === 'lesson' && l[lang] && (
              <span className="mute">
                {t('، ', ', ')}
                {l[lang]}
              </span>
            )}
            <input
              name={l.id}
              type="url"
              dir="ltr"
              maxLength={300}
              placeholder="https://forms.gle/…"
              defaultValue={l.form}
              aria-invalid={failed?.id === l.id || undefined}
            />
            {failed?.id === l.id && (
              <span className="err" role="alert">
                {t(...explain(failed.error))}
              </span>
            )}
          </label>
        ))}
        <button className="btn" disabled={busy}>
          {busy ? t('بنحفظ…', 'Saving…') : t('احفظ اللينكات', 'Save the links')}
        </button>
      </form>
    </Dialog>
  );
}

function Desk({ courses, again }: { courses: LibraryCourse[]; again: () => Promise<unknown> }) {
  const { t } = useLanguage(),
    picks = usePicks(courses),
    { course, term, inTerm, units, unit, set } = picks,
    rowName = useRowName(),
    unitWord = useUnitName()(course.unit);
  const [open, setOpen] = useState<{ spot: string; kind: Kind | 'about' }>(),
    [dialog, setDialog] = useState<'new' | 'links'>(),
    [arrived, setArrived] = useState<Arrived[]>(),
    [over, setOver] = useState(false),
    [fresh, setFresh] = useState(0),
    files = useRef<HTMLInputElement>(null),
    folder = useRef<HTMLInputElement>(null);
  const here = inTerm
      .filter((l) => l.unit === unit)
      .sort((a, b) => Number(a.sort !== 'lesson') - Number(b.sort !== 'lesson') || a.number - b.number),
    line = open && inTerm.find((l) => spotOf(l) === open.spot);
  const count = (k: Kind | 'form') => inTerm.filter((l) => (missing(l) as string[]).includes(k)).length;
  const need = (
    [
      ['slides', t('سلايدز', 'slides')],
      ['homework', t('واجب', 'homework')],
      ['exam', t('امتحان', 'exams')],
      ['form', t('لينك أونلاين', 'online links')],
    ] as const
  )
    .map(([k, word]) => [count(k), word] as const)
    .filter(([n]) => n);

  // files can be dropped anywhere on the page. Inside an open dialog they belong to the dialog
  useEffect(() => {
    const busy = () => !!document.querySelector('dialog[open]'),
      carries = (e: DragEvent) => e.dataTransfer?.types.includes('Files');
    const move = (e: DragEvent) => {
      if (!carries(e)) return;
      e.preventDefault();
      if (!busy()) setOver(true);
    };
    const leave = (e: DragEvent) => {
      if (!e.relatedTarget) setOver(false);
    };
    const drop = (e: DragEvent) => {
      if (!carries(e)) return;
      e.preventDefault();
      setOver(false);
      if (!busy())
        void dropped(e.dataTransfer!).then((all) => {
          if (all.length) setArrived(all);
        });
    };
    addEventListener('dragover', move);
    addEventListener('dragleave', leave);
    addEventListener('drop', drop);
    return () => {
      removeEventListener('dragover', move);
      removeEventListener('dragleave', leave);
      removeEventListener('drop', drop);
    };
  }, []);
  const take = (e: React.ChangeEvent<HTMLInputElement>) => {
    const all = [...e.target.files!]
      .filter((f) => !f.name.startsWith('.'))
      .map((file) => ({ file, path: file.webkitRelativePath || file.name }));
    e.target.value = '';
    if (all.length) setArrived(all);
  };
  const changed = async (kind?: Kind | 'about') => {
    if (kind === 'slides') {
      forgetCovers();
      setFresh((n) => n + 1);
    }
    await again();
  };

  return (
    <>
      <section className={`tray${over ? ' over' : ''}`}>
        <img src="/robot.webp" alt="" width={364} height={533} />
        <div>
          <h2>
            {t('ارمي الملفات هنا، وكل ملف هيروح مكانه', 'Drop the files here. Each one finds its place')}
          </h2>
          <p>
            {t(
              'الواجبات والامتحانات والمراجعات وإجاباتهم، كلهم مرة واحدة. هتراجعهم قبل الرفع.',
              'Homework, exams, reviews and their answers, all together. You check them before they go up.',
            )}
          </p>
        </div>
        <div className="row">
          <button type="button" className="btn" onClick={() => files.current?.click()}>
            <Icon name="up" />
            {t('اختار ملفات', 'Choose files')}
          </button>
          <button type="button" className="btn line folder" onClick={() => folder.current?.click()}>
            {t('اختار فولدر', 'Choose a folder')}
          </button>
        </div>
        <input ref={files} type="file" hidden multiple accept="application/pdf" data-many onChange={take} />
        <input ref={folder} type="file" hidden webkitdirectory="" onChange={take} />
      </section>
      <GradeAndTerm courses={courses} picks={picks} />
      {units.length > 0 && (
        <div className="chaps" role="group" aria-label={unitWord}>
          <span aria-hidden="true">{unitWord}</span>
          {units.map((n) => {
            const gap = inTerm.some((l) => l.unit === n && missing(l).some((k) => k !== 'form'));
            return (
              <button
                key={n}
                type="button"
                aria-label={`${unitWord} ${n}${gap ? t('، ناقصها ملفات', ', files missing') : ''}`}
                aria-pressed={n === unit}
                className={gap ? 'lacks' : ''}
                onClick={() => set({ unit: n })}
              >
                {n}
              </button>
            );
          })}
        </div>
      )}
      {inTerm.length ? (
        <p className="need">
          {need.length ? (
            <>
              {t(`ناقص في ترم ${term}: `, `Missing in term ${term}: `)}
              {need.map(([n, word], i) => (
                <span key={word}>
                  {i > 0 && t('، ', ', ')}
                  <b>{n}</b> {word}
                </span>
              ))}
            </>
          ) : (
            t(`ترم ${term} كامل.`, `Term ${term} is complete.`)
          )}
        </p>
      ) : (
        <p>{t('مفيش دروس في الترم ده لسه.', 'No lessons in this term yet.')}</p>
      )}
      <ul className="cabinet" key={`${course.id} ${term} ${unit}`}>
        {here.map((l) => (
          <li key={l.id}>
            <Binder
              line={l}
              name={rowName(l, course.unit)}
              fresh={fresh}
              onOpen={() =>
                setOpen({
                  spot: spotOf(l),
                  kind: KINDS[l.sort].find((k) => !l.files[k]) ?? KINDS[l.sort][0]!,
                })
              }
            />
          </li>
        ))}
      </ul>
      <div className="row">
        <button type="button" className="btn line" onClick={() => setDialog('new')}>
          <Icon name="plus" />
          {t('درس أو امتحان جديد', 'New lesson or exam')}
        </button>
        {here.some((l) => l.sort !== 'review') && (
          <button type="button" className="btn line" onClick={() => setDialog('links')}>
            <Icon name="link" />
            {t(`لينكات ${unitWord} ${unit}`, `Links of ${unitWord.toLowerCase()} ${unit}`)}
          </button>
        )}
      </div>
      {open && line && (
        <Opened
          key={line.id}
          course={course}
          line={line}
          name={rowName(line, course.unit)}
          start={open.kind}
          onChange={changed}
          onRemoved={() => {
            setOpen(undefined);
            void again();
          }}
          onClose={() => setOpen(undefined)}
        />
      )}
      {dialog === 'links' && (
        <Links
          course={course}
          lines={here.filter((l) => l.sort !== 'review')}
          onSaved={again}
          onClose={() => setDialog(undefined)}
        />
      )}
      {dialog === 'new' && (
        <Dialog
          keep
          className="big slim"
          label={t('درس أو امتحان جديد', 'New lesson or exam')}
          onClose={() => setDialog(undefined)}
        >
          <header>
            <h2>{t(`إضافة في ترم ${term}`, `Add to term ${term}`)}</h2>
            <button type="button" className="btn line" onClick={() => setDialog(undefined)}>
              <Icon name="close" />
              {t('اقفل', 'Close')}
            </button>
          </header>
          <LessonForm
            course={course.id}
            term={term}
            taken={inTerm}
            onSaved={async (made) => {
              await again();
              if (!made) return;
              set({ unit: made.unit });
              setDialog(undefined);
              setOpen({ spot: spotOf(made), kind: KINDS[made.sort][0]! });
            }}
          />
        </Dialog>
      )}
      {arrived && (
        <SortFiles
          arrived={arrived}
          courses={courses}
          open={{ course, term }}
          onChange={again}
          onClose={() => setArrived(undefined)}
        />
      )}
    </>
  );
}

export function Content() {
  useTitle('المحتوى', 'Content');
  const { t } = useLanguage(),
    me = useMe()!,
    { data, error, again } = useLoad(useCallback(loadLibrary, [])),
    mine = data?.filter((c) => me.edits.includes(c.id));
  return (
    <div className="wrap wide">
      <div className="hd">
        <h1>{t('المحتوى', 'Content')}</h1>
        {me.role === 'supervisor' && (
          <p className="mute">{t('الكورسات اللي المالك سلّمها لك.', 'The courses the owner gave you.')}</p>
        )}
      </div>
      {error && (
        <p className="err" role="alert">
          {t(...explain(error))}
        </p>
      )}
      {mine &&
        (mine.length ? (
          <Desk courses={mine} again={again} />
        ) : (
          <p>
            {me.role === 'owner'
              ? t(
                  'ضيف كورس بكالوريا من صفحة الكورسات، وبعده ضيف دروسه هنا.',
                  'Add a Baccalaureate course on the Courses page, then its lessons here.',
                )
              : t('المالك لسه ما سلّمكش كورسات.', 'The owner has not given you any courses yet.')}
          </p>
        ))}
    </div>
  );
}
