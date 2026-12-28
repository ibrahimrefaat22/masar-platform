import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { WHATSAPP } from './config.ts';
import { useLanguage } from './i18n.tsx';

const ICONS = {
  menu: 'M4 7h16M4 12h16M4 17h16',
  person: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4.5 20.5a7.5 7.5 0 0 1 15 0',
  chat: 'M4 5h16v11h-9l-4 4v-4H4z',
  down: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
  hide: 'M4 4l16 16M9.5 5.6A9.6 9.6 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.6M6 7.5A17 17 0 0 0 2 12s4 7 10 7a9.7 9.7 0 0 0 4-.9M10 10a3 3 0 0 0 4 4',
  play: 'M7 4l13 8-13 8z',
  paper: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h5',
  link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  ok: 'M4 13l5 5L20 6',
  miss: 'M12 6v8M12 18.5v.1',
  up: 'M12 20V8M7 12l5-5 5 5M5 4h14',
  next: 'M9 5l7 7-7 7',
  prev: 'M15 5l-7 7 7 7',
  back: 'M4 5v5h5M4.5 10A8 8 0 1 1 4 14',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  point: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
  site: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c3 3 3.5 6 3.5 9s-.5 6-3.5 9c-3-3-3.5-6-3.5-9s.5-6 3.5-9',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  f: 'M12 20V5M5 11l7-7 7 7',
  r: 'M5 20v-6a5 5 0 0 1 5-5h9M14 4l5 5-5 5',
  l: 'M19 20v-6a5 5 0 0 0-5-5H5M10 4L5 9l5 5',
};
export const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d={ICONS[name]} fill={name === 'play' ? 'currentColor' : 'none'} />
  </svg>
);

/** One choice out of a few, with a thumb that slides to it. */
export function Segments<K extends string | number>({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: [K, string][];
  value: K;
  onChange: (key: K) => void;
}) {
  const box = useRef<HTMLDivElement>(null),
    thumb = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const place = () => {
      const on = box.current?.querySelector<HTMLElement>('[aria-pressed=true]');
      if (on && thumb.current) {
        thumb.current.style.left = `${on.offsetLeft}px`;
        thumb.current.style.width = `${on.offsetWidth}px`;
      }
    };
    place();
    const resized = new ResizeObserver(place);
    resized.observe(box.current!);
    return () => resized.disconnect();
  });
  return (
    <div className="seg" role="group" aria-label={label} ref={box}>
      <i ref={thumb} />
      {items.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Dialog({
  onClose,
  children,
  label,
  className = '',
  keep = false,
}: {
  className?: string;
  /** For work in progress: a press beside the dialog does not close it. */
  keep?: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    outside = useRef(false);
  useLayoutEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      className={`dlg ${className}`}
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onPointerDown={(e) => {
        outside.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        // selecting text and letting go outside is not a press beside the dialog
        if (!keep && outside.current && e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      {children}
    </dialog>
  );
}

/** The WhatsApp message, written for the visitor. */
export function useMessage(course?: string) {
  const { t } = useLanguage();
  return course
    ? t(
        `السلام عليكم، ممكن أعرف تفاصيل كورس ${course}؟`,
        `Hello, I would like details about this course: ${course}.`,
      )
    : t('السلام عليكم، ممكن أعرف الكورس المناسب؟', 'Hello, I would like help choosing a course.');
}

/** Opens the academy's chat with the message already written. Nothing about the visitor is stored. */
export function WhatsApp({
  course,
  className = 'btn',
  children,
}: {
  course?: string;
  className?: string;
  children: ReactNode;
}) {
  const { t } = useLanguage(),
    [open, setOpen] = useState(false);
  const message = useMessage(course);
  if (WHATSAPP)
    return (
      <a
        className={className}
        href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        {children}
      </a>
    );
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && (
        <Dialog label={t('رسالة واتساب', 'WhatsApp message')} onClose={() => setOpen(false)}>
          <form method="dialog">
            <h2>{t('الرسالة اللي هتتبعت على واتساب', 'The WhatsApp message')}</h2>
            <p className="bubble">{message}</p>
            <p>
              {t(
                'رقم الأكاديمية لسه ما اتضافش للموقع.',
                'The academy number has not been added to the site yet.',
              )}
            </p>
            <button className="btn">{t('تمام', 'Close')}</button>
          </form>
        </Dialog>
      )}
    </>
  );
}
