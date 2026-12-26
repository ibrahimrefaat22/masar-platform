import '@fontsource-variable/alexandria/index.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles/base.css';
import './styles/home.css';
import './styles/app.css';
import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { Broken } from './Broken.tsx';
import { LanguageProvider } from './i18n.tsx';
import { CoursePage } from './site/CoursePage.tsx';
import { Home } from './site/Home.tsx';
import { Privacy } from './site/Privacy.tsx';

// A tab left open across a release asks for files that are gone: load the new page, once
addEventListener('vite:preloadError', (e) => {
  if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem('masar-reloaded')) < 60_000) return;
  sessionStorage.setItem('masar-reloaded', String(Date.now())); e.preventDefault(); location.reload();
});

const Staff = lazy(() => import('./staff/Staff.tsx'));
const router = createBrowserRouter([
  { path: '/', element: <Home />, errorElement: <Broken /> },
  { path: '/courses/:id', element: <CoursePage />, errorElement: <Broken /> },
  { path: '/privacy', element: <Privacy />, errorElement: <Broken /> },
  { path: '*', element: <Suspense><Staff /></Suspense>, errorElement: <Broken /> },
]);

createRoot(document.getElementById('root')!).render(<LanguageProvider><RouterProvider router={router} /></LanguageProvider>);
