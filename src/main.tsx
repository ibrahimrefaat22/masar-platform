import '@fontsource-variable/alexandria/index.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles/base.css';
import './styles/home.css';
import './styles/app.css';
import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { LanguageProvider } from './i18n.tsx';
import { CoursePage } from './site/CoursePage.tsx';
import { Home } from './site/Home.tsx';

const Staff = lazy(() => import('./staff/Staff.tsx'));
const router = createBrowserRouter([
  { path: '/', element: <Home /> },
  { path: '/courses/:id', element: <CoursePage /> },
  { path: '*', element: <Suspense><Staff /></Suspense> },
]);

createRoot(document.getElementById('root')!).render(<LanguageProvider><RouterProvider router={router} /></LanguageProvider>);
