import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router';
import { DRAFT } from './courses.ts';
import { ApiError, forgetSeen, get, post } from '../api.ts';
import { setHere } from '../here.ts';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { Accounts } from './Accounts.tsx';
import { Content } from './Content.tsx';
import { CourseEditor } from './CourseEditor.tsx';
import { forgetCovers, Home } from './Home.tsx';
import { LessonPage } from './LessonPage.tsx';
import { Library } from './Library.tsx';
import { forgetLessons, startServiceWorker } from './offline.ts';
import { Present } from './Present.tsx';
import { forgetRecent } from './recent.ts';
import { SignIn } from './SignIn.tsx';
import type { Me } from './types.ts';

const MeContext = createContext<Me | null>(null),
  ToastContext = createContext<(text: string) => void>(() => {});
/** The signed-in person, or null while the internet is off. */
export const useMe = () => use(MeContext);
export const useToast = () => use(ToastContext);

// Only the server can remove the session cookies. A sign-out without internet is remembered here and finished first.
const LEAVING = 'masar-leaving';
const finishSignOut = () =>
  post('sign-out').then(
    () => localStorage.removeItem(LEAVING),
    () => {},
  );

/** Nothing of one person stays for the next one. */
const forgetAll = () => {
  forgetSeen();
  forgetCovers();
  forgetRecent();
  return forgetLessons();
};

const ROLES = {
  owner: ['مالك', 'Owner'],
  supervisor: ['سوبرفايزر', 'Supervisor'],
  instructor: ['مهندس', 'Instructor'],
} as const;

function Bar({ onSignOut }: { onSignOut: () => void }) {
  const { lang, t, toggle } = useLanguage(),
    me = useMe();
  const links: [string, string][] = [
    ['/home', t('الرئيسية', 'Home')],
    ['/lessons', t('الدروس', 'Lessons')],
    ...(me && me.role !== 'instructor' ? [['/content', t('المحتوى', 'Content')] as [string, string]] : []),
    ...(me?.role === 'owner'
      ? ([
          ['/manage-courses', t('الكورسات', 'Courses')],
          ['/accounts', t('الحسابات', 'Accounts')],
        ] as [string, string][])
      : []),
  ];
  return (
    <header className="abar">
      <Link viewTransition to="/home">
        <img src="/logo.png" alt={t('مسار', 'Masar')} />
      </Link>
      <nav>
        {links.map(([to, label]) => (
          <NavLink key={to} to={to} viewTransition>
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="who">
        {me ? (
          <>
            {me.name}
            <small>{t(...(ROLES[me.role] as unknown as [string, string]))}</small>
          </>
        ) : (
          t('من غير نت', 'Offline')
        )}
      </div>
      <Link className="site" viewTransition to="/">
        <Icon name="site" />
        <span>{t('موقع مسار', 'Masar site')}</span>
      </Link>
      <button type="button" lang={lang === 'en' ? 'ar' : 'en'} onClick={toggle}>
        {lang === 'en' ? 'عربي' : 'English'}
      </button>
      {me && (
        <button type="button" onClick={onSignOut}>
          {t('خروج', 'Sign out')}
        </button>
      )}
    </header>
  );
}

export default function Staff() {
  const { t } = useLanguage();
  // undefined: not known yet. null: signed out. 'offline': cannot ask now
  const [me, setMe] = useState<Me | null | 'offline' | undefined>(),
    [toast, setToast] = useState(''),
    note = useRef<HTMLDivElement>(null),
    // signed out by the server while working: says so, and comes back to the same page
    [ended, setEnded] = useState(false),
    who = useRef<string>(null),
    // signed out by choice: the next person starts from the home page
    left = useRef(false),
    { pathname, search, state } = useLocation(),
    from = (state as { from?: string } | null)?.from;
  const ask = useCallback(async () => {
    if (localStorage.getItem(LEAVING)) {
      setMe(null);
      return finishSignOut();
    }
    return get<Me>('me').then(
      (person) => {
        // someone else signed in from another tab
        if (who.current && who.current !== person.id) void forgetAll();
        who.current = person.id;
        setHere(true);
        setMe(person);
      },
      (e: ApiError) => {
        if (e.status !== 401) setMe((now) => (now && now !== 'offline' ? now : 'offline'));
      },
    );
  }, []);
  useEffect(() => {
    startServiceWorker();
    const out = () => {
      setHere(false);
      setMe(null);
      setEnded(!!who.current);
      who.current = null;
      void forgetAll();
    };
    // a new role or a new course shows when the person comes back to the tab
    const back = () => {
      if (document.visibilityState === 'visible' && who.current) void ask();
    };
    addEventListener('signed-out', out);
    addEventListener('online', ask);
    document.addEventListener('visibilitychange', back);
    void ask();
    return () => {
      removeEventListener('signed-out', out);
      removeEventListener('online', ask);
      document.removeEventListener('visibilitychange', back);
    };
  }, [ask]);
  // shown above an open dialog too
  useEffect(() => {
    const box = note.current;
    if (box && toast) {
      if (box.matches(':popover-open')) box.hidePopover();
      box.showPopover();
    }
  }, [toast]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(id);
  }, [toast]);
  const signOut = async () => {
    localStorage.setItem(LEAVING, '1');
    sessionStorage.removeItem(DRAFT);
    who.current = null;
    setHere(false);
    left.current = true;
    setMe(null);
    await forgetAll().catch(() => {});
    await finishSignOut();
  };
  const signedInAs = (person: Me) => {
    localStorage.removeItem(LEAVING);
    who.current = person.id;
    left.current = false;
    setEnded(false);
    setHere(true);
    setMe(person);
  };

  if (me === undefined)
    return (
      <main className="app">
        <p className="wrap lone" role="status">
          {t('لحظة واحدة…', 'One moment…')}
        </p>
      </main>
    );
  const signedIn = me !== null,
    person = me === 'offline' ? null : me;
  const signInFirst = (
    <Navigate to="/sign-in" replace state={left.current ? null : { from: pathname + search }} />
  );
  const page = (content: ReactNode, allowed = true) =>
    !signedIn ? (
      signInFirst
    ) : allowed ? (
      <>
        <Bar onSignOut={signOut} />
        <main className="scr">{content}</main>
      </>
    ) : (
      <Navigate to="/lessons" replace />
    );
  return (
    <MeContext value={person}>
      <ToastContext value={setToast}>
        <div className="app">
          <Routes>
            <Route
              path="/sign-in"
              element={
                signedIn && person ? (
                  <Navigate to={from ?? '/home'} replace />
                ) : (
                  <SignIn ended={ended} onDone={signedInAs} />
                )
              }
            />
            <Route path="/home" element={page(<Home />)} />
            <Route path="/lessons" element={page(<Library />)} />
            <Route path="/lessons/:id" element={page(<LessonPage />)} />
            <Route path="/teach/:id" element={signedIn ? <Present /> : signInFirst} />
            <Route path="/content" element={page(<Content />, !!person && person.role !== 'instructor')} />
            <Route path="/manage-courses" element={page(<CourseEditor />, person?.role === 'owner')} />
            <Route path="/accounts" element={page(<Accounts />, person?.role === 'owner')} />
          </Routes>
          <div id="toast" ref={note} popover="manual" role="status" className={toast ? 'on' : ''}>
            {toast}
          </div>
        </div>
      </ToastContext>
    </MeContext>
  );
}
