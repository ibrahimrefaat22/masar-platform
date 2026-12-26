import { useState } from 'react';
import { Link } from 'react-router';
import { post } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { useScene } from '../scene.ts';
import { explain } from './messages.ts';
import type { Me } from './types.ts';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function SignIn({ onDone }: { onDone: (me: Me) => void }) {
  const { t, lang, toggle } = useLanguage(), [error, setError] = useState<unknown>(), [step, setStep] = useState<'ask' | 'busy' | 'in'>('ask'), [seen, setSeen] = useState(false), [caps, setCaps] = useState(false);
  const [host, scene] = useScene(async (el, signal) => { const { mountDrive } = await import('../scenes/objects.js'); signal.throwIfAborted(); return mountDrive(el, { signal }); });
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    setStep('busy'); setError(undefined);
    try {
      const me = await post<Me>('sign-in', { login: form.get('login'), password: form.get('password') });
      // the lights come on, then the home page opens
      setStep('in'); scene.current?.setShy(false); scene.current?.arrive();
      setTimeout(() => onDone(me), calm() ? 0 : 700);
    } catch (err) { setError(err); setStep('ask'); }
  };
  return <main className={`login ${step}`}>
    <section className="door">
      <header><Link to="/"><img src="/logo.png" alt={t('مسار، الصفحة الرئيسية', 'Masar, home page')} /></Link><button type="button" lang={lang === 'en' ? 'ar' : 'en'} onClick={toggle}>{lang === 'en' ? 'عربي' : 'English'}</button></header>
      <form onSubmit={submit}>
        <h1>{t('سجّل دخولك', 'Sign in')}</h1>
        <p className="mute">{t('للمهندسين وإدارة الأكاديمية.', 'For instructors and academy staff.')}</p>
        <label htmlFor="login">{t('رقم الموبايل أو اسم المستخدم', 'Mobile number or username')}</label>
        <input id="login" name="login" autoComplete="username" autoCapitalize="none" spellCheck={false} dir="ltr" required aria-invalid={error !== undefined} />
        <label htmlFor="password">{t('الباسورد', 'Password')}</label>
        <div className="secret">
          <input id="password" name="password" type={seen ? 'text' : 'password'} autoComplete="current-password" dir="ltr" required aria-invalid={error !== undefined} onFocus={() => scene.current?.setShy(true)} onBlur={() => { scene.current?.setShy(false); setCaps(false); }} onKeyUp={(e) => setCaps(e.getModifierState('CapsLock'))} />
          <button type="button" aria-pressed={seen} aria-label={t('إظهار كلمة السر', 'Show what I type')} onClick={() => setSeen(!seen)}><Icon name={seen ? 'hide' : 'eye'} /></button>
        </div>
        {caps && <p className="hint" role="status">{t('زرار Caps Lock شغال', 'Caps Lock is on')}</p>}
        {error !== undefined && <p className="err" role="alert">{t(...explain(error))}</p>}
        <button className="btn" disabled={step !== 'ask'}>{step === 'busy' ? <><i className="spin" />{t('بندخّلك…', 'Signing in…')}</> : step === 'in' ? <><Icon name="ok" />{t('أهلًا بيك', 'Welcome')}</> : t('ادخل', 'Sign in')}</button>
        <p className="mute small">{t('نسيت الباسورد؟ كلّم المالك وهيغيّره لك.', 'Forgot it? The owner can set a new one for you.')}</p>
      </form>
    </section>
    <aside><div className="slot" ref={host} /><p>{t('كل دروسك في مكان واحد، وبتشتغل حتى لو النت قطع.', 'All your lessons in one place, even when the internet drops.')}</p></aside>
  </main>;
}
