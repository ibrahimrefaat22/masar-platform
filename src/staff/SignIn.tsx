import { useState, type ReactNode, type RefObject } from 'react';
import { Link } from 'react-router';
import { post } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { useScene } from '../scene.ts';
import { explain } from './messages.ts';
import type { Me } from './types.ts';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, calm() ? 0 : ms));

/** What a scene beside the form can do. Every part is optional: the form works without a scene. */
export interface Gate { setShy?(on: boolean): void; setSeen?(on: boolean): void; watch?(on: boolean): void; no?(): void }
export type Step = 'ask' | 'busy' | 'in';

/** The sign-in form. `arrive` plays the welcome, then `onDone` opens the home page. */
export function SignInForm({ gate, arrive, onDone, onStep, intro }: { gate?: RefObject<Gate | null>; arrive: () => Promise<void>; onDone: (me: Me) => void; onStep: (step: Step) => void; intro?: ReactNode }) {
  const { t } = useLanguage(), [error, setError] = useState<unknown>(), [step, setOwn] = useState<Step>('ask'), [seen, setSeen] = useState(false), [caps, setCaps] = useState(false), wrong = error !== undefined;
  const setStep = (s: Step) => { setOwn(s); onStep(s); };
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    setStep('busy'); setError(undefined);
    try {
      const me = await post<Me>('sign-in', { login: form.get('login'), password: form.get('password') });
      gate?.current?.setShy?.(false); setStep('in');
      await arrive().catch(() => {}); onDone(me);
    } catch (err) { setError(err); setStep('ask'); gate?.current?.no?.(); }
  };
  return <form onSubmit={submit}>
    <div className="intro"><h1>{t('سجّل دخولك', 'Sign in')}</h1><p className="mute">{t('للمهندسين وإدارة الأكاديمية.', 'For instructors and academy staff.')}</p>{intro}</div>
    <div className="fields">
      <label htmlFor="login">{t('رقم الموبايل أو اسم المستخدم', 'Mobile number or username')}</label>
      <input id="login" name="login" autoComplete="username" autoCapitalize="none" spellCheck={false} dir="ltr" required aria-invalid={wrong} onFocus={() => gate?.current?.watch?.(true)} onBlur={() => gate?.current?.watch?.(false)} />
      <label htmlFor="password">{t('الباسورد', 'Password')}</label>
      <div className="secret">
        <input id="password" name="password" type={seen ? 'text' : 'password'} autoComplete="current-password" dir="ltr" required aria-invalid={wrong} onFocus={() => gate?.current?.setShy?.(true)} onBlur={() => { gate?.current?.setShy?.(false); setCaps(false); }} onKeyUp={(e) => setCaps(e.getModifierState('CapsLock'))} />
        <button type="button" aria-pressed={seen} aria-label={t('إظهار كلمة السر', 'Show what I type')} onClick={() => { setSeen(!seen); gate?.current?.setSeen?.(!seen); }}><Icon name={seen ? 'hide' : 'eye'} /></button>
      </div>
      {caps && <p className="hint" role="status">{t('زرار Caps Lock شغال', 'Caps Lock is on')}</p>}
      {wrong && <p className="err" role="alert">{t(...explain(error))}</p>}
      <button className="btn" disabled={step !== 'ask'}>{step === 'busy' ? <><i className="spin" />{t('بندخّلك…', 'Signing in…')}</> : step === 'in' ? <><Icon name="ok" />{t('أهلًا بيك', 'Welcome')}</> : t('ادخل', 'Sign in')}</button>
      <p className="mute small">{t('نسيت الباسورد؟ كلّم المالك وهيغيّره لك.', 'Forgot it? The owner can set a new one for you.')}</p>
    </div>
  </form>;
}

export function SignInBar() {
  const { t, lang, toggle } = useLanguage();
  return <header><Link to="/"><img src="/logo.png" alt={t('مسار، الصفحة الرئيسية', 'Masar, home page')} /></Link><button type="button" lang={lang === 'en' ? 'ar' : 'en'} onClick={toggle}>{lang === 'en' ? 'عربي' : 'English'}</button></header>;
}

export function SignIn({ onDone }: { onDone: (me: Me) => void }) {
  const { t } = useLanguage(), [step, setStep] = useState<Step>('ask');
  const [host, scene] = useScene(async (el, signal) => { const { mountDrive } = await import('../scenes/objects.js'); signal.throwIfAborted(); return mountDrive(el, { signal }); });
  return <main className={`login ${step}`}>
    <section className="door"><SignInBar /><SignInForm gate={scene} onStep={setStep} onDone={onDone} arrive={() => { scene.current?.arrive(); return pause(700); }} /></section>
    <aside><div className="slot" ref={host} /><p>{t('كل دروسك في مكان واحد، وبتشتغل حتى لو النت قطع.', 'All your lessons in one place, even when the internet drops.')}</p></aside>
  </main>;
}
