import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router';
import { post } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { useScene } from '../scene.ts';
import { Home } from '../site/Home.tsx';
import { Frame } from '../site/Site.tsx';
import { explain } from './messages.ts';
import type { Me } from './types.ts';

const pause = (ms: number) =>
  new Promise<void>((done) =>
    setTimeout(done, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms),
  );

/** The form opens over the public site. A robot looks over it, and hides while the password is typed. */
export function SignIn({ ended, onDone }: { ended: boolean; onDone: (me: Me) => void }) {
  const { t, lang, toggle } = useLanguage(),
    navigate = useNavigate(),
    card = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<unknown>(),
    [step, setStep] = useState<'ask' | 'busy' | 'in'>('ask'),
    [seen, setSeen] = useState(false),
    [caps, setCaps] = useState(false),
    wrong = error !== undefined;
  // the form works without the robot, so every use of it is optional
  const [host, robot] = useScene(async (el, signal) => {
    const { mountPeek } = await import('../scenes/peek.js');
    signal.throwIfAborted();
    return mountPeek(el, card.current!, { signal });
  });
  useEffect(() => {
    document.title = t('سجّل دخولك في مسار', 'Sign in to Masar');
  }, [t]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') navigate('/', { viewTransition: true });
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [navigate]);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setStep('busy');
    setError(undefined);
    try {
      const me = await post<Me>('sign-in', { login: form.get('login'), password: form.get('password') });
      setStep('in');
      robot.current?.arrive();
      await pause(900);
      onDone(me);
    } catch (err) {
      setError(err);
      setStep('ask');
      robot.current?.no();
    }
  };
  return (
    <main className={`gate ${step}`}>
      {createPortal(
        <div className="behind" inert>
          <Frame>
            <Home />
          </Frame>
        </div>,
        document.body,
      )}
      <button
        type="button"
        className="shade"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => navigate('/', { viewTransition: true })}
      />
      <div className="sheet">
        <div className="perch" ref={host} />
        <div className="card" ref={card}>
          <div className="tools">
            <button type="button" lang={lang === 'en' ? 'ar' : 'en'} onClick={toggle}>
              {lang === 'en' ? 'عربي' : 'English'}
            </button>
            <Link viewTransition to="/" aria-label={t('ارجع للموقع', 'Back to the site')}>
              <Icon name="close" />
            </Link>
          </div>
          <h1>{t('سجّل دخولك', 'Sign in')}</h1>
          <p className="mute" role={ended ? 'status' : undefined}>
            {ended
              ? t(
                  'الجلسة انتهت. ادخل تاني وهترجع لنفس الصفحة.',
                  'Your session ended. Sign in again to return to the same page.',
                )
              : t('للمهندسين وإدارة الأكاديمية.', 'For instructors and academy staff.')}
          </p>
          <form onSubmit={submit}>
            <label htmlFor="login">{t('رقم الموبايل أو اسم المستخدم', 'Mobile number or username')}</label>
            <input
              id="login"
              name="login"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              dir="ltr"
              required
              aria-invalid={wrong}
              onFocus={() => robot.current?.watch(true)}
              onBlur={() => robot.current?.watch(false)}
            />
            <label htmlFor="password">{t('الباسورد', 'Password')}</label>
            <div className="secret">
              <input
                id="password"
                name="password"
                type={seen ? 'text' : 'password'}
                autoComplete="current-password"
                dir="ltr"
                required
                aria-invalid={wrong}
                onFocus={() => robot.current?.setShy(true)}
                onBlur={() => {
                  robot.current?.setShy(false);
                  setCaps(false);
                }}
                onKeyUp={(e) => setCaps(e.getModifierState('CapsLock'))}
              />
              <button
                type="button"
                aria-pressed={seen}
                aria-label={t('إظهار كلمة السر', 'Show what I type')}
                onClick={() => {
                  setSeen(!seen);
                  robot.current?.setSeen(!seen);
                }}
              >
                <Icon name={seen ? 'hide' : 'eye'} />
              </button>
            </div>
            {caps && (
              <p className="hint" role="status">
                {t('زرار Caps Lock شغال', 'Caps Lock is on')}
              </p>
            )}
            {wrong && (
              <p className="err" role="alert">
                {t(...explain(error))}
              </p>
            )}
            <button className="btn" disabled={step !== 'ask'}>
              {step === 'busy' ? (
                <>
                  <i className="spin" />
                  {t('بندخّلك…', 'Signing in…')}
                </>
              ) : step === 'in' ? (
                <>
                  <Icon name="ok" />
                  {t('أهلًا بيك', 'Welcome')}
                </>
              ) : (
                t('ادخل', 'Sign in')
              )}
            </button>
          </form>
          <p className="mute small">
            {t('نسيت الباسورد؟ كلّم المالك وهيغيّره لك.', 'Forgot it? The owner can set a new one for you.')}
          </p>
        </div>
      </div>
    </main>
  );
}
