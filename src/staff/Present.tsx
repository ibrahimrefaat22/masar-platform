import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { keepLesson, openKept } from './offline.ts';
import { remember } from './recent.ts';
import { enlarge } from './sharpen.ts';

const loaded = (picture: HTMLImageElement) => picture.decode().then(() => true, () => false);

/** The color most of the slide's edge has, so the space around the slide belongs to it. */
function edgeColor(picture: HTMLImageElement) {
  const c = document.createElement('canvas'), N = (c.width = 64), paint = c.getContext('2d', { willReadFrequently: true })!, { naturalWidth: w, naturalHeight: h } = picture;
  c.height = 4;
  // the outermost two pixels of each side, one row each
  [[0, 0, w, 2], [0, h - 2, w, 2], [0, 0, 2, h], [w - 2, 0, 2, h]].forEach(([x, y, wide, high], row) => paint.drawImage(picture, x!, y!, wide!, high!, 0, row, N, 1));
  const { data } = paint.getImageData(0, 0, N, 4), seen = new Map<string, [times: number, color: string]>();
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!], key = [r, g, b].map((v) => v >> 4).join();
    seen.set(key, [(seen.get(key)?.[0] ?? 0) + 1, seen.get(key)?.[1] ?? `rgb(${r} ${g} ${b})`]);
  }
  return [...seen.values()].sort((a, b) => b[0] - a[0])[0]![1];
}

/** One slide. The slides beside the current one are made ready too, so that a change never waits. */
function Slide({ src, alt, on, near, onEdge }: { src: string; alt: string; on: boolean; near: boolean; onEdge: (color: string) => void }) {
  const picture = useRef<HTMLImageElement>(null), sharp = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!on) return;
    let gone = false;
    void loaded(picture.current!).then((ok) => { if (ok && !gone) onEdge(edgeColor(picture.current!)); });
    return () => { gone = true; };
  }, [on, onEdge]);
  useEffect(() => {
    const image = picture.current!, canvas = sharp.current!;
    if (!near) { canvas.hidden = true; canvas.width = canvas.height = 0; return; }
    let timer = 0, gone = false;
    const draw = async () => {
      if (!(await loaded(image)) || gone) return;
      const shown = Math.min(image.clientWidth, (image.clientHeight * image.naturalWidth) / image.naturalHeight);
      canvas.hidden = !enlarge(image, canvas, shown * devicePixelRatio);
    };
    // neighbours wait until the change of slides is over
    const plan = (wait: number) => { clearTimeout(timer); timer = window.setTimeout(() => void draw(), wait); };
    plan(on ? 0 : 600);
    let first = true;
    const resized = new ResizeObserver(() => { if (first) first = false; else plan(180); }); resized.observe(image);
    return () => { gone = true; clearTimeout(timer); resized.disconnect(); };
  }, [near, on]);
  return <div className={`sl${on ? ' on' : ''}`}><img ref={picture} src={src} alt={alt} draggable={false} onContextMenu={(e) => e.preventDefault()} /><canvas ref={sharp} aria-hidden="true" hidden /></div>;
}

/** Slides only. Homework, exams and answers are not loaded or linked here. */
export function Present() {
  const { id = '' } = useParams(), [params] = useSearchParams(), { t, lang } = useLanguage(), navigate = useNavigate();
  const [pictures, setPictures] = useState<string[] | null>(), [at, setAt] = useState(0), [black, setBlack] = useState(false), [quiet, setQuiet] = useState(false), [field, setField] = useState('1'), [edge, setEdge] = useState<string>();
  const bar = useRef<HTMLDivElement>(null), from = useRef(Number(params.get('slide')) || 1), all = pictures?.length ?? 0;

  useEffect(() => {
    let urls: string[] = [], gone = false;
    (async () => {
      // teach from this device; ask the server only when the lesson is not here
      const kept = (await openKept(id)) ?? (await keepLesson(id, () => {}).then(() => openKept(id), () => null));
      if (gone) return;
      urls = kept?.pictures.map((p) => URL.createObjectURL(p)) ?? [];
      setAt(Math.max(0, Math.min(urls.length, from.current) - 1));
      setPictures(urls.length ? urls : null);
    })().catch(() => { if (!gone) setPictures(null); });
    return () => { gone = true; urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, [id]);
  useEffect(() => { if (all) remember({ id, slide: at + 1, all }); }, [all, at, id]);

  const go = useCallback((n: number) => { setBlack(false); setAt(Math.max(0, Math.min(all - 1, n))); }, [all]);
  useEffect(() => setField(String(at + 1)), [at]);
  const leave = useCallback(() => { if (document.fullscreenElement) void document.exitFullscreen(); navigate(`/lessons/${id}`, { replace: true, viewTransition: true }); }, [id, navigate]);

  // before the slide is painted, so that a press at that moment counts from the slide on the screen
  useLayoutEffect(() => {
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
    // the controls step aside when the mouse rests, and the screen stays awake
    let timer = 0, lock: WakeLockSentinel | undefined;
    const move = () => { setQuiet(false); clearTimeout(timer); timer = window.setTimeout(() => { if (bar.current?.matches(':hover')) move(); else setQuiet(true); }, 2200); };
    const awake = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {}); };
    move(); awake();
    addEventListener('pointermove', move); addEventListener('pointerdown', move); document.addEventListener('fullscreenchange', move); document.addEventListener('visibilitychange', awake);
    return () => { clearTimeout(timer); removeEventListener('pointermove', move); removeEventListener('pointerdown', move); document.removeEventListener('fullscreenchange', move); document.removeEventListener('visibilitychange', awake); void lock?.release(); };
  }, []);

  if (pictures === undefined) return <main className="pres"><p className="lone" role="status">{t('بنفتح السلايدز…', 'Opening the slides…')}</p></main>;
  if (!pictures) return <main className="pres"><div className="lone"><h1>{t('السلايدز مش محفوظة على الجهاز ده', 'The slides are not saved on this device')}</h1><p>{t('افتح صفحة الدرس والنت شغال، واستنى علامة "جاهزة".', 'Open the lesson page while online, and wait for "Ready".')}</p><Link className="btn" to="/lessons">{t('الدروس', 'Lessons')}</Link></div></main>;
  const previous = <Icon name={lang === 'en' ? 'prev' : 'next'} />, next = <Icon name={lang === 'en' ? 'next' : 'prev'} />;
  return <main className={`pres${quiet ? ' quiet' : ''}${black ? ' black' : ''}`} style={{ '--edge': edge } as React.CSSProperties}>
    <h1 className="vh">{t('وضع الشرح', 'Presenting')}</h1>
    <div className="stagew" onClick={() => go(at + 1)}>{pictures.map((src, i) => <Slide key={src} src={src} on={i === at && !black} near={Math.abs(i - at) < 2} onEdge={setEdge} alt={t(`سلايد ${i + 1} من ${all}`, `Slide ${i + 1} of ${all}`)} />)}</div>
    <div className="ctl" ref={bar}>
      <button type="button" disabled={at === 0} onClick={() => go(at - 1)} aria-label={t('السلايد اللي فات', 'Previous slide')}>{previous}</button>
      <label><input inputMode="numeric" value={field} aria-label={t('رقم السلايد', 'Slide number')} onFocus={(e) => e.target.select()} onChange={(e) => setField(e.target.value)} onBlur={() => setField(String(at + 1))} onKeyDown={(e) => { if (e.key === 'Enter') { const n = parseInt(field, 10); if (n) go(n - 1); e.currentTarget.blur(); } else if (e.key === 'Escape') e.currentTarget.blur(); }} /> {t('من', 'of')} {all}</label>
      <button type="button" disabled={at === all - 1} onClick={() => go(at + 1)} aria-label={t('السلايد الجاي', 'Next slide')}>{next}</button>
      <i className="cut" />
      <button type="button" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})} aria-label={t('شاشة كاملة', 'Full screen')}><Icon name="full" /></button>
      <button type="button" onClick={leave}>{t('خروج', 'Exit')}</button>
    </div>
    <div className="pg"><i style={{ scale: `${(at + 1) / all} 1` }} /></div>
  </main>;
}
