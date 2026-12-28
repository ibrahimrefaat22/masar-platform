import { useCallback, useEffect, useRef, useState } from 'react';
import { api, post, useLoad } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { explain } from './messages.ts';
import { inOrder, shrink } from './pictures.ts';
import { useToast } from './Staff.tsx';
import type { FileKind, StoredFile, Version } from './types.ts';

function Pictures({ version }: { version?: Version }) {
  const { t } = useLanguage();
  return (
    <ol className="thumbs">
      {version?.pages.map((f, i) => (
        <li key={f.id}>
          <img
            src={`/media/${f.id}`}
            alt={t(`سلايد ${i + 1}`, `Slide ${i + 1}`)}
            width={1920}
            height={1080}
            loading="lazy"
          />
          <span>{i + 1}</span>
        </li>
      ))}
    </ol>
  );
}

/** Uploads a file in place of the current one, and brings an earlier version back. */
export function FilePanel({
  course,
  lesson,
  kind,
  onChange,
}: {
  course: string;
  lesson: string | null;
  kind: FileKind;
  onChange?: () => void;
}) {
  const { t, lang } = useLanguage(),
    toast = useToast(),
    pictures = kind === 'slides' || kind === 'preview',
    input = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState<{ files: File[]; urls: string[] }>(),
    [done, setDone] = useState<number>(),
    [look, setLook] = useState<string>(),
    [error, setError] = useState<unknown>();
  const {
      data: versions,
      error: failed,
      again,
    } = useLoad(
      useCallback(() => post<Version[]>('versions', { course, lesson, kind }), [course, lesson, kind]),
    ),
    busy = done !== undefined;
  useEffect(() => () => chosen?.urls.forEach((u) => URL.revokeObjectURL(u)), [chosen]);
  useEffect(() => {
    if (!chosen) return;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', stay);
    return () => removeEventListener('beforeunload', stay);
  }, [chosen]);

  const choose = (list: FileList | File[]) => {
    const all = [...list],
      files = inOrder(
        all.filter((f) => (pictures ? f.type.startsWith('image/') : f.type === 'application/pdf')),
      );
    if (!all.length) return;
    if (files.length !== all.length) return setError(new Error('wrong_type'));
    if (files.length > (pictures ? 80 : 1)) return setError(new Error(pictures ? 'too_many' : 'one_file'));
    if (!pictures && files[0]!.size > 20 * 1024 * 1024) return setError(new Error('too_large'));
    setError(undefined);
    setChosen({ files, urls: files.map((f) => URL.createObjectURL(f)) });
  };
  const publish = async () => {
    if (!chosen) return;
    setError(undefined);
    setDone(0);
    try {
      const stored: StoredFile[] = [];
      for (const file of chosen.files) {
        stored.push(
          await api<StoredFile>(
            'PUT',
            `file?course=${encodeURIComponent(course)}`,
            pictures ? await shrink(file) : file,
          ),
        );
        setDone(stored.length);
      }
      await post('versions/add', { course, lesson, kind, files: stored });
      setChosen(undefined);
      toast(t('الملف اترفع وبقى ظاهر', 'Uploaded and visible now'));
      await again();
      onChange?.();
    } catch (e) {
      setError(e);
    } finally {
      setDone(undefined);
    }
  };
  const restore = async (v: Version) => {
    setError(undefined);
    setDone(0);
    try {
      await post('versions/restore', { version: v.id });
      toast(t(`النسخة ${v.number} رجعت مكان الحالية`, `Version ${v.number} is current again`));
      await again();
      onChange?.();
    } catch (e) {
      setError(e);
    } finally {
      setDone(undefined);
    }
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        hidden
        multiple={pictures}
        accept={pictures ? 'image/png,image/jpeg,image/webp' : 'application/pdf'}
        data-kind={kind}
        onChange={(e) => {
          choose(e.target.files!);
          e.target.value = '';
        }}
      />
      {!chosen ? (
        <button
          type="button"
          className="drop"
          disabled={busy}
          onClick={() => input.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            choose(e.dataTransfer.files);
          }}
        >
          <Icon name="up" />
          <b>
            {versions?.length
              ? t('ارفع نسخة جديدة مكانه', 'Replace with a new version')
              : t('ارفع الملف', 'Upload the file')}
          </b>
          <span>{pictures ? t('صور، مترتبة بأسمائها', 'Pictures, ordered by name') : 'PDF'}</span>
        </button>
      ) : (
        <div className="check">
          <h3>{t('راجع قبل ما ترفع', 'Check before uploading')}</h3>
          {pictures ? (
            <ol className="thumbs">
              {chosen.urls.map((u, i) => (
                <li key={u}>
                  <img src={u} alt={t(`سلايد ${i + 1}`, `Slide ${i + 1}`)} />
                  <span>{i + 1}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p>
              <a href={chosen.urls[0]} target="_blank" rel="noopener">
                {chosen.files[0]!.name}
              </a>
            </p>
          )}
          <div className="row">
            <button type="button" className="btn" disabled={busy} onClick={publish}>
              {busy
                ? t(
                    `بنرفع: ${done} من ${chosen.files.length}`,
                    `Uploading: ${done} of ${chosen.files.length}`,
                  )
                : t('ارفع', 'Upload')}
            </button>
            <button
              type="button"
              className="btn line"
              disabled={busy}
              onClick={() => {
                setChosen(undefined);
                setError(undefined);
              }}
            >
              {t('إلغاء', 'Cancel')}
            </button>
          </div>
        </div>
      )}
      {(error ?? failed) !== undefined && (
        <p className="err" role="alert">
          {t(...explain(error ?? failed))}
        </p>
      )}
      {pictures && !chosen && !!versions?.length && <Pictures version={versions.find((v) => v.current)} />}
      {!!versions?.length && (
        <>
          <h3>{t('النسخ', 'Versions')}</h3>
          <ul className="ver">
            {versions.map((v) => (
              <li key={v.id}>
                <b>
                  {t(`النسخة ${v.number}`, `Version ${v.number}`)}
                  {v.current && t('، الحالية', ', current')}
                </b>
                <span>
                  {v.by && (
                    <>
                      <bdi>{v.by}</bdi>
                      {t('، ', ', ')}
                    </>
                  )}
                  {new Date(v.at).toLocaleDateString(lang === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn', {
                    day: 'numeric',
                    month: 'long',
                  })}
                  {pictures && t(`، ${v.pages.length} صور`, `, ${v.pages.length} pictures`)}
                </span>
                <div className="row">
                  {!pictures ? (
                    <a
                      className="btn line sm"
                      href={`/media/${v.pages[0]!.id}`}
                      target="_blank"
                      rel="noopener"
                    >
                      <Icon name="eye" />
                      {t('شوفها', 'View')}
                    </a>
                  ) : (
                    !v.current && (
                      <button
                        type="button"
                        className="btn line sm"
                        aria-expanded={look === v.id}
                        onClick={() => setLook(look === v.id ? undefined : v.id)}
                      >
                        <Icon name={look === v.id ? 'hide' : 'eye'} />
                        {look === v.id ? t('خبّيها', 'Hide') : t('شوفها', 'View')}
                      </button>
                    )
                  )}
                  {!v.current && (
                    <button type="button" className="btn line sm" disabled={busy} onClick={() => restore(v)}>
                      <Icon name="back" />
                      {t('رجّعها', 'Restore')}
                    </button>
                  )}
                </div>
                {look === v.id && !v.current && <Pictures version={v} />}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
