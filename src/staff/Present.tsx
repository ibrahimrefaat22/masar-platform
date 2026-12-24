import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { keepLesson, openKept } from './offline.ts';

/** Slides only. Homework, exams and answers are not loaded or linked here. */
export function Present() {
  const { id = '' } = useParams(), { t, lang } = useLanguage(), navigate = useNavigate();
  const [pictures, setPictures] = useState<string[] | null>(), [at, setAt] = useState(0), [black, setBlack] = useState(false), [quiet, setQuiet] = useState(false), [field, setField] = useState('1');
  const box = useRef<HTMLElement>(null), all = pictures?.length ?? 0;

  useEffect(() => {
    let urls: string[] = [], gone = false;
    (async () => {
      // teach from this device; ask the server only when the lesson is not here
      const kept = (await openKept(id)) ?? (await keepLesson(id, () => {}).then(() => openKept(id), () => null));
      if (gone) return;
      urls = kept?.pictures.map((p) => URL.createObjectURL(p)) ?? [];
      setPictures(urls.length ? urls : null);
    })().catch(() => { if (!gone) setPictures(null); });
    return () => { gone = true; urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, [id]);

  const go = useCallback((n: number) => { setBlack(false); setAt(Math.min(all - 1, Math.max(0, n))); }, [all]);
  useEffect(() => setField(String(at + 1)), [at]);
  const leave = useCallback(() => { if (document.fullscreenElement) void document.exitFullscreen(); navigate(`/lessons/${id}`, { replace: true }); }, [id, navigate]);

  useEffect(() => {
    // presenter remotes send Page Up, Page Down and B or a full stop
    const forward = lang === 'en' ? 'ArrowRight' : 'ArrowLeft', back = lang === 'en' ? 'ArrowLeft' : 'ArrowRight';
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement) return;
      const onButton = e.target instanceof HTMLButtonElement;
      if (e.key === forward || e.key === 'PageDown' || e.key === 'ArrowDown' || (!onButton && (e.key === ' ' || e.key === 'Enter'))) go(at + 1);
      else if (e.key === back || e.key === 'PageUp' || e.key === 'ArrowUp' || e.key === 'Backspace') go(at - 1);
      else if (e.key === 'Home') go(0); else if (e.key === 'End') go(all - 1);
      else if (e.key === 'b' || e.key === 'B' || e.key === '.') setBlack((b) => !b);
      else if (e.key === 'Escape') leave(); else return;
      e.preventDefault();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [all, at, go, lang, leave]);

  useEffect(() => {
    // the controls step aside in full screen, and the screen stays awake
    let timer = 0, lock: WakeLockSentinel | undefined;
    const move = () => { setQuiet(false); clearTimeout(timer); timer = window.setTimeout(() => setQuiet(!!document.fullscreenElement && !box.current?.querySelector(':focus-visible')), 2500); };
    const awake = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {}); };
    move(); awake();
    addEventListener('pointermove', move); document.addEventListener('fullscreenchange', move); document.addEventListener('visibilitychange', awake);
    return () => { clearTimeout(timer); removeEventListener('pointermove', move); document.removeEventListener('fullscreenchange', move); document.removeEventListener('visibilitychange', awake); void lock?.release(); };
  }, []);

  if (pictures === undefined) return <main className="pres"><p className="lone" role="status">{t('بنفتح السلايدز…', 'Opening the slides…')}</p></main>;
  if (!pictures) return <main className="pres"><div className="lone"><h1>{t('السلايدز مش محفوظة على الجهاز ده', 'The slides are not saved on this device')}</h1><p>{t('افتح صفحة الدرس والنت شغال، واستنى علامة "جاهزة".', 'Open the lesson page while online, and wait for "Ready".')}</p><Link className="btn lime" to="/lessons">{t('الدروس', 'Lessons')}</Link></div></main>;
  const previous = <Icon name={lang === 'en' ? 'prev' : 'next'} />, next = <Icon name={lang === 'en' ? 'next' : 'prev'} />;
  return <main className={`pres${quiet ? ' quiet' : ''}`} ref={box}>
    <h1 className="vh">{t('وضع الشرح', 'Presenting')}</h1>
    <div className="stagew" onClick={() => go(at + 1)}>{pictures.map((src, i) => <img key={src} src={src} hidden={i !== at || black} alt={t(`سلايد ${i + 1} من ${all}`, `Slide ${i + 1} of ${all}`)} draggable={false} onContextMenu={(e) => e.preventDefault()} />)}</div>
    <div className="ctl">
      <button type="button" disabled={at === 0} onClick={() => go(at - 1)} aria-label={t('السلايد اللي فات', 'Previous slide')}>{previous}</button>
      <label><input inputMode="numeric" value={field} aria-label={t('رقم السلايد', 'Slide number')} onFocus={(e) => e.target.select()} onChange={(e) => setField(e.target.value)} onBlur={() => setField(String(at + 1))} onKeyDown={(e) => { if (e.key === 'Enter') { const n = parseInt(field, 10); if (n) go(n - 1); e.currentTarget.blur(); } else if (e.key === 'Escape') e.currentTarget.blur(); }} /> {t('من', 'of')} {all}</label>
      <button type="button" disabled={at === all - 1} onClick={() => go(at + 1)} aria-label={t('السلايد الجاي', 'Next slide')}>{next}</button>
      <div className="pg"><i style={{ width: `${((at + 1) / all) * 100}%` }} /></div>
      <button type="button" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})} aria-label={t('شاشة كاملة', 'Full screen')}><Icon name="full" /></button>
      <button type="button" onClick={leave}>{t('خروج', 'Exit')}</button>
    </div>
  </main>;
}
