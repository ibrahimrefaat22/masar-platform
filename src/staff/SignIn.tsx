import { useState } from 'react';
import { Link } from 'react-router';
import { post } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { useScene } from '../scene.ts';
import { explain } from './messages.ts';
import type { Me } from './types.ts';

export function SignIn({ onDone }: { onDone: (me: Me) => void }) {
  const { t } = useLanguage(), [error, setError] = useState<unknown>(), [busy, setBusy] = useState(false);
  const [host, robot] = useScene<{ setShy(on: boolean): void }>(async (el, signal) => { const { mountDoorman } = await import('../scenes/objects.js'); signal.throwIfAborted(); return mountDoorman(el, { signal }); });
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    setBusy(true); setError(undefined);
    try { onDone(await post<Me>('sign-in', { login: form.get('login'), password: form.get('password') })); } catch (err) { setError(err); setBusy(false); }
  };
  return <main className="login">
    <div className="olive"><div className="slot" ref={host} /></div>
    <form onSubmit={submit}>
      <Link to="/"><img src="/logo.png" alt={t('مسار، الصفحة الرئيسية', 'Masar, home page')} /></Link>
      <h1>{t('أهلًا بيك', 'Welcome')}</h1>
      <label htmlFor="login">{t('رقم الموبايل أو اسم المستخدم', 'Mobile number or username')}</label>
      <input id="login" name="login" autoComplete="username" autoCapitalize="none" spellCheck={false} dir="ltr" required />
      <label htmlFor="password">{t('الباسورد', 'Password')}</label>
      <input id="password" name="password" type="password" autoComplete="current-password" dir="ltr" required onFocus={() => robot.current?.setShy(true)} onBlur={() => robot.current?.setShy(false)} />
      {error !== undefined && <p className="err" role="alert">{t(...explain(error))}</p>}
      <button className="btn" disabled={busy}>{busy ? t('بندخّلك…', 'Signing in…') : t('ادخل', 'Sign in')}</button>
      <p className="mute">{t('نسيت الباسورد؟ كلّم المالك وهيغيّره لك.', 'Forgot it? The owner can set a new one for you.')}</p>
    </form>
  </main>;
}
