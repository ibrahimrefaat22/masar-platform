import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, NavLink, Route, Routes } from 'react-router';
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
    note = useRef<HTMLDivElement>(null);
  const ask = useCallback(async () => {
    if (localStorage.getItem(LEAVING)) {
      setMe(null);
      return finishSignOut();
    }
    return get<Me>('me').then(
      (person) => {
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
      void forgetAll();
    };
    addEventListener('signed-out', out);
    addEventListener('online', ask);
    void ask();
    return () => {
      removeEventListener('signed-out', out);
      removeEventListener('online', ask);
    };
  }, [ask]);
  // again after signing in, because the sign-in page and the site behind it have titles of their own
  const isIn = !!me;
  useEffect(() => {
    document.title = t('مسار للمهندسين', 'Masar for instructors');
  }, [isIn, t]);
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
    setHere(false);
    setMe(null);
    await forgetAll().catch(() => {});
    await finishSignOut();
  };
  const signedInAs = (person: Me) => {
    localStorage.removeItem(LEAVING);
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
  const page = (content: ReactNode, allowed = true) =>
    !signedIn ? (
      <Navigate to="/sign-in" replace />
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
              element={signedIn && person ? <Navigate to="/home" replace /> : <SignIn onDone={signedInAs} />}
            />
            <Route path="/home" element={page(<Home />)} />
            <Route path="/lessons" element={page(<Library />)} />
            <Route path="/lessons/:id" element={page(<LessonPage />)} />
            <Route path="/teach/:id" element={signedIn ? <Present /> : <Navigate to="/sign-in" replace />} />
            <Route path="/content" element={page(<Content />, !!person && person.role !== 'instructor')} />
            <Route path="/manage-courses" element={page(<CourseEditor />, person?.role === 'owner')} />
            <Route path="/accounts" element={page(<Accounts />, person?.role === 'owner')} />
            <Route
              path="*"
              element={
                <main className="wrap lone">
                  <h1>{t('الصفحة دي مش موجودة', 'This page does not exist')}</h1>
                  <Link className="btn" to="/">
                    {t('الصفحة الرئيسية', 'Home page')}
                  </Link>
                </main>
              }
            />
          </Routes>
          <div id="toast" ref={note} popover="manual" role="status" className={toast ? 'on' : ''}>
            {toast}
          </div>
        </div>
      </ToastContext>
    </MeContext>
  );
}
