import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useLanguage } from '../i18n.tsx';
import { Icon, Segments } from '../parts.tsx';
import { useScene } from '../scene.ts';
import { Home as Site } from '../site/Home.tsx';
import { slideToTeach } from './Home.tsx';
import { calm, pause, SignInBar, SignInForm, type Step } from './SignIn.tsx';
import type { Me } from './types.ts';

type Look = { onDone: (me: Me) => void };

/** 1. The form is written on the teaching screen. After signing in the screen turns and shows the lesson. */
function OnScreen({ onDone }: Look) {
  const [step, setStep] = useState<Step>('ask'), panel = useRef<HTMLDivElement>(null);
  const [host, scene] = useScene(async (el, signal) => { const { mountScreen } = await import('../scenes/gate.js'); signal.throwIfAborted(); return mountScreen(el, panel.current!, { signal }); });
  const arrive = async () => {
    if (calm()) return;
    const [slide] = await Promise.all([Promise.race([slideToTeach().catch(() => null), pause(1500).then(() => null)]), pause(350)]);
    await scene.current?.arrive(slide);
  };
  return <main className={`gate screen ${step}`}><div className="slot" ref={host} /><SignInBar /><div className="panel" ref={panel}><SignInForm gate={scene} onStep={setStep} onDone={onDone} arrive={arrive} /></div></main>;
}

/** 2. A quiet page. The robot looks over the form, and hides while the password is typed. */
function Peek({ onDone }: Look) {
  const [step, setStep] = useState<Step>('ask'), panel = useRef<HTMLDivElement>(null);
  const [host, scene] = useScene(async (el, signal) => { const { mountPeek } = await import('../scenes/gate.js'); signal.throwIfAborted(); return mountPeek(el, panel.current!, { signal }); });
  return <main className={`gate peek ${step}`}><div className="slot" ref={host} /><SignInBar /><div className="panel" ref={panel}><SignInForm gate={scene} onStep={setStep} onDone={onDone} arrive={() => { scene.current?.arrive(); return pause(1000); }} /></div></main>;
}

/** 3. No page of its own: the form slides over the public site. */
function OverSite({ onDone }: Look) {
  const { t } = useLanguage(), [step, setStep] = useState<Step>('ask'), navigate = useNavigate();
  const close = () => navigate('/', { viewTransition: true });
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === 'Escape') navigate('/', { viewTransition: true }); }; addEventListener('keydown', key); return () => removeEventListener('keydown', key); }, [navigate]);
  return <main className={`gate over ${step}`}>
    {createPortal(<div className="behind" inert><Site /></div>, document.body)}
    <button type="button" className="shade" tabIndex={-1} aria-hidden="true" onClick={close} />
    <div className="panel"><Link className="shut" viewTransition to="/" aria-label={t('ارجع للموقع', 'Back to the site')}><Icon name="close" /></Link><img className="mark" src="/logo.png" alt="" /><SignInForm onStep={setStep} onDone={onDone} arrive={() => pause(650)} /></div>
  </main>;
}

/** The three ideas for the sign-in page, for the owner to choose from: /sign-in?ideas=1. The ones that are not chosen will be removed. */
export function SignInIdeas({ onDone }: Look) {
  const { t } = useLanguage(), [params, setParams] = useSearchParams(), navigate = useNavigate(), look = Number(params.get('ideas')) || 1;
  const Idea = look === 2 ? Peek : look === 3 ? OverSite : OnScreen;
  return <>
    <Idea key={look} onDone={(me) => { onDone(me); navigate('/home', { replace: true, viewTransition: true }); }} />
    <aside className="compare" aria-label={t('للمقارنة بس', 'For review only')}><span aria-hidden="true">{t('للمقارنة بس', 'For review only')}</span><Segments label={t('نماذج الدخول', 'Sign-in ideas')} value={look} onChange={(n) => setParams({ ideas: String(n) }, { replace: true })} items={[[1, t('1 الشاشة', '1 Screen')], [2, t('2 هادية', '2 Quiet')], [3, t('3 فوق الموقع', '3 Over the site')]]} /></aside>
  </>;
}
