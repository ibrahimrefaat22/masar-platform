import { useEffect, useMemo, useRef, useState } from 'react';
import { api, get, post } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { Dialog, Icon } from '../parts.tsx';
import { explain } from './messages.ts';
import { useRowName } from './picks.tsx';
import { lineOf, sortFile, spotKey, type Sorted, type Why } from './sorting.ts';
import { useToast } from './Staff.tsx';
import { FILE_NAMES, KINDS, type LibraryCourse, type StoredFile } from './types.ts';

export type Arrived = { file: File; path: string };
type Row = Sorted & { key: number; file: File; state?: 'done' | 'failed'; error?: unknown };

const WHY: Record<Why, [ar: string, en: string]> = {
  picture: [
    'دي صورة. السلايدز بتترفع من جوه الدرس نفسه',
    'A picture. Slides are uploaded inside their lesson',
  ],
  type: ['مش PDF', 'Not a PDF'],
  large: ['أكبر من 20 MB', 'Larger than 20 MB'],
  name: ['الاسم مش معروف. اختار مكانه', 'The name is not known. Choose its place'],
  grade: ['الصف ده مش من كورساتك', 'This grade is not one of your courses'],
  lesson: [
    'الدرس ده لسه ما اتضافش. ضيفه الأول أو اختار مكانه',
    'This lesson has not been added. Add it first or choose a place',
  ],
  twice: ['ملفين لنفس المكان. شيل واحد منهم', 'Two files for one place. Remove one of them'],
};

/** Shows where each file is going before anything is sent, then sends them one after the other. */
export function SortFiles({
  arrived,
  courses,
  open,
  onChange,
  onClose,
}: {
  arrived: Arrived[];
  courses: LibraryCourse[];
  open: { course: LibraryCourse; term: number };
  onChange: () => Promise<unknown>;
  onClose: () => void;
}) {
  const { t, lang } = useLanguage(),
    toast = useToast(),
    rowName = useRowName(),
    gone = useRef(false),
    [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<Row[]>(() =>
    arrived.map(({ file, path }, key) => ({ key, file, ...sortFile(file, path, courses, open) })),
  );
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
    };
  }, []);
  const shown = useMemo(() => {
    const count = new Map<string, number>();
    for (const r of rows)
      if (r.spot && r.state !== 'done') count.set(spotKey(r.spot), (count.get(spotKey(r.spot)) ?? 0) + 1);
    return rows
      .map((r) =>
        r.spot && r.state !== 'done' && count.get(spotKey(r.spot))! > 1 ? { ...r, why: 'twice' as Why } : r,
      )
      .sort(
        (a, b) =>
          Number(!a.why) - Number(!b.why) || a.file.name.localeCompare(b.file.name, 'en', { numeric: true }),
      );
  }, [rows]);
  const ready = shown.filter((r) => r.spot && !r.why && r.state !== 'done'),
    done = rows.filter((r) => r.state === 'done').length,
    inTerm = open.course.lessons.filter((l) => l.term === open.term);
  const change = (key: number, next: Partial<Row>) =>
    setRows((all) => all.map((r) => (r.key === key ? { ...r, ...next } : r)));

  const send = async () => {
    setBusy(true);
    let sent = 0,
      fresh = courses;
    for (const r of ready) {
      if (gone.current) break;
      const { course, at } = r.spot!;
      try {
        let line =
          r.spot!.line ??
          lineOf(
            fresh.find((c) => c.id === course.id)!,
            at,
          );
        // the exam or review of a whole unit gets its own row with its first file
        if (!line) {
          await post('lesson/save', {
            course: course.id,
            sort: at.sort,
            term: at.term,
            unit: at.unit,
            number: at.number,
            title_ar: at.ar,
            title_en: at.en,
            form: '',
          });
          fresh = await get<LibraryCourse[]>('library');
          line = lineOf(
            fresh.find((c) => c.id === course.id)!,
            at,
          )!;
        }
        const stored = await api<StoredFile>(
          'PUT',
          `file?course=${encodeURIComponent(course.id)}`,
          r.file.type ? r.file : new Blob([r.file], { type: 'application/pdf' }),
        );
        await post('versions/add', { course: course.id, lesson: line.id, kind: at.kind, files: [stored] });
        sent++;
        change(r.key, { state: 'done', error: undefined });
      } catch (error) {
        change(r.key, { state: 'failed', error });
        if (error instanceof Error && error.message === 'offline') break;
      }
    }
    setBusy(false);
    await onChange();
    if (sent)
      toast(
        gone.current && sent < ready.length
          ? t(`وقفنا. اترفع ${sent} من ${ready.length}`, `Stopped. ${sent} of ${ready.length} uploaded`)
          : t(`اترفع ${sent} من ${ready.length}`, `${sent} of ${ready.length} uploaded`),
      );
    if (!gone.current && sent === ready.length && sent + done === rows.length) onClose();
  };

  return (
    <Dialog keep className="big" label={t('كل ملف رايح فين', 'Where each file goes')} onClose={onClose}>
      <header>
        <h2>{t('كل ملف رايح فين', 'Where each file goes')}</h2>
        <button type="button" className="btn line" onClick={onClose}>
          <Icon name="close" />
          {busy ? t('وقّف', 'Stop') : t('اقفل', 'Close')}
        </button>
      </header>
      <p className="mute">
        {t(
          'راجعهم، وبعدين ارفعهم مرة واحدة. الملف الجديد بيحل محل القديم، والقديم بيفضل في النسخ.',
          'Check them, then upload them together. A new file takes the place of the old one, which stays in its versions.',
        )}
      </p>
      <ul className="sorted">
        {shown.map((r) => (
          <li key={r.key} className={r.state === 'done' ? 'done' : r.why ? 'odd' : ''}>
            <span className="where">
              {r.spot && !(r.why && r.why !== 'twice') ? (
                <>
                  <b>
                    {t(...FILE_NAMES[r.spot.at.kind as keyof typeof FILE_NAMES])}
                    {t('، ', ', ')}
                    {rowName(r.spot.line ?? r.spot.at, r.spot.course.unit)}
                  </b>
                  {r.spot.at.sort === 'lesson' && <span>{r.spot.line?.[lang]}</span>}
                  {(r.spot.course.id !== open.course.id || r.spot.at.term !== open.term) && (
                    <span>
                      {r.spot.course[lang]}
                      {t(`، ترم ${r.spot.at.term}`, `, term ${r.spot.at.term}`)}
                    </span>
                  )}
                </>
              ) : null}
              <bdi dir="ltr">{r.file.name}</bdi>
              {r.why && <em>{t(...WHY[r.why])}</em>}
              {!r.why && r.odd && (
                <em>
                  {t(
                    'عنوان الملف مختلف عن عنوان الدرس. راجع الصف',
                    'Its title differs from the lesson. Check the grade',
                  )}
                </em>
              )}
              {r.state === 'failed' && <em role="alert">{t(...explain(r.error))}</em>}
              {(r.why === 'name' || r.why === 'lesson') && (
                <Choose
                  lessons={inTerm}
                  course={open.course}
                  file={r.file.name}
                  onChosen={(spot) => change(r.key, { spot, why: undefined, odd: false })}
                />
              )}
            </span>
            {r.state === 'done' ? (
              <span className="tag ok">
                <Icon name="ok" />
                {t('اترفع', 'Uploaded')}
              </span>
            ) : (
              <>
                {!r.why && (
                  <span className="tag">
                    {r.spot!.line?.files[r.spot!.at.kind] ? t('بدل الموجود', 'Replaces') : t('جديد', 'New')}
                  </span>
                )}
                <button
                  type="button"
                  className="x"
                  disabled={busy}
                  aria-label={t(`شيل ${r.file.name}`, `Remove ${r.file.name}`)}
                  onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))}
                >
                  <Icon name="close" />
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      <footer>
        {busy && (
          <i className="far">
            <u style={{ scale: `${rows.length ? done / (done + ready.length || 1) : 0} 1` }} />
          </i>
        )}
        <button type="button" className="btn big" disabled={busy || !ready.length} onClick={send}>
          <Icon name="up" />
          {busy
            ? t(`بنرفع: ${done} من ${done + ready.length}`, `Uploading: ${done} of ${done + ready.length}`)
            : t(
                ready.length === 1
                  ? 'ارفع ملف واحد'
                  : ready.length > 2 && ready.length < 11
                    ? `ارفع ${ready.length} ملفات`
                    : `ارفع ${ready.length} ملف`,
                `Upload ${ready.length} file${ready.length === 1 ? '' : 's'}`,
              )}
        </button>
        {!busy && shown.some((r) => r.why) && (
          <p className="mute">
            {t('اللي عليه ملاحظة مش هيترفع.', 'Files with a note will not be uploaded.')}
          </p>
        )}
      </footer>
    </Dialog>
  );
}

function Choose({
  lessons,
  course,
  file,
  onChosen,
}: {
  lessons: LibraryCourse['lessons'];
  course: LibraryCourse;
  file: string;
  onChosen: (spot: NonNullable<Sorted['spot']>) => void;
}) {
  const { t } = useLanguage(),
    rowName = useRowName(),
    [id, setId] = useState(''),
    line = lessons.find((l) => l.id === id);
  return (
    <span className="pair">
      <select
        aria-label={t(`درس ${file}`, `Lesson of ${file}`)}
        value={id}
        onChange={(e) => setId(e.target.value)}
      >
        <option value="">{t('أنهي درس؟', 'Which lesson?')}</option>
        {lessons.map((l) => (
          <option key={l.id} value={l.id}>
            {rowName(l, course.unit)}
          </option>
        ))}
      </select>
      <select
        aria-label={t(`نوع ${file}`, `Type of ${file}`)}
        disabled={!line}
        value=""
        onChange={(e) => {
          if (line)
            onChosen({ course, line, at: { ...line, kind: e.target.value as keyof typeof FILE_NAMES } });
        }}
      >
        <option value="">{t('أنهي ورقة؟', 'Which paper?')}</option>
        {line &&
          KINDS[line.sort]
            .filter((k) => k !== 'slides')
            .map((k) => (
              <option key={k} value={k}>
                {t(...FILE_NAMES[k])}
              </option>
            ))}
      </select>
    </span>
  );
}
