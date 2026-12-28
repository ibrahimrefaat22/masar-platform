import '@fontsource-variable/alexandria/index.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles/index.css';
import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { Broken } from './Broken.tsx';
import { LanguageProvider, useLanguage } from './i18n.tsx';
import { CoursePage } from './site/CoursePage.tsx';
import { Home } from './site/Home.tsx';
import {
  AboutPage,
  BacPage,
  ContactPage,
  CoursesPage,
  NoPage,
  ParentsPage,
  QuestionsPage,
} from './site/Pages.tsx';
import { Privacy } from './site/Privacy.tsx';
import { Site } from './site/Site.tsx';

// A tab left open across a release asks for files that are gone: load the new page, once
addEventListener('vite:preloadError', (e) => {
  if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem('masar-reloaded')) < 60_000) return;
  sessionStorage.setItem('masar-reloaded', String(Date.now()));
  e.preventDefault();
  location.reload();
});

/** While the staff part downloads. */
function Coming() {
  const { t } = useLanguage();
  return (
    <main className="app">
      <p className="wrap lone" role="status">
        {t('لحظة واحدة…', 'One moment…')}
      </p>
    </main>
  );
}
const Staff = lazy(() => import('./staff/Staff.tsx'));
const STAFF = [
  '/sign-in',
  '/home',
  '/lessons',
  '/lessons/:id',
  '/teach/:id',
  '/content',
  '/manage-courses',
  '/accounts',
];
const router = createBrowserRouter([
  {
    element: <Site />,
    errorElement: <Broken />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/about', element: <AboutPage /> },
      { path: '/courses', element: <CoursesPage /> },
      { path: '/courses/:id', element: <CoursePage /> },
      { path: '/baccalaureate', element: <BacPage /> },
      { path: '/parents', element: <ParentsPage /> },
      { path: '/faq', element: <QuestionsPage /> },
      { path: '/contact', element: <ContactPage /> },
      { path: '/privacy', element: <Privacy /> },
      { path: '*', element: <NoPage /> },
    ],
  },
  {
    element: (
      <Suspense fallback={<Coming />}>
        <Staff />
      </Suspense>
    ),
    errorElement: <Broken />,
    children: STAFF.map((path) => ({ path })),
  },
]);

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <RouterProvider router={router} />
  </LanguageProvider>,
);
