import { lazy, Suspense, useEffect, useState } from 'react';
import { useLoad, type CourseType } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { WhatsApp } from '../parts.tsx';
import { Courses } from './Courses.tsx';
import { loadCourses } from './catalog.ts';
import { Game } from './Game.tsx';
import { Footer, Header } from './Header.tsx';
import { Hero } from './Hero.tsx';
import { Proof, Questions, Session, Team, Why } from './Sections.tsx';

// for review only: /?opening shows three ideas for the first screen
const Opening = new URLSearchParams(location.search).has('opening') ? lazy(() => import('./Opening.tsx').then((m) => ({ default: m.Opening }))) : null;

export function Home() {
  const { t } = useLanguage(), { data: courses = [] } = useLoad(loadCourses), ready = courses.length > 0, [type, setType] = useState<CourseType | 'all'>('all');
  useEffect(() => { document.title = t('أكاديمية مسار: برمجة وروبوتكس وبكالوريا', 'Masar Academy: programming, robotics and Baccalaureate'); }, [t]);
  // the courses arrive after the page, so a link to them is followed here
  useEffect(() => { if (ready && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }); }, [ready]);
  const steps = [
    [t('اختار الكورس', 'Choose a course'), t('بالسن والنوع.', 'By age and type.')],
    [t('ابعتلنا واتساب', 'Message us on WhatsApp'), t('الرسالة مكتوبة وجاهزة.', 'The message is already written.')],
    [t('نتفق على الليفل والميعاد', 'We agree on level and time'), t('الأكاديمية تقولك الليفل المناسب.', 'The academy tells you which level fits.')],
  ];
  return <>
    <Header />
    <main>
      {Opening && <Suspense fallback={<section id="open" />}><Opening hasCourses={ready} /></Suspense>}
      <Hero courses={courses} onBac={() => setType('bac')} />
      {ready && <Courses courses={courses} type={type} onType={setType} />}
      <Why />
      <Session />
      <Game />
      <Team />
      <Proof />
      <Questions />
      <section id="start"><div className="wrap"><h2>{t('3 خطوات وتبدأ', 'Three steps to start')}</h2><ol>{steps.map(([title, text]) => <li key={title}><b>{title}</b><span>{text}</span></li>)}</ol><WhatsApp className="go">{t('اسأل على واتساب', 'Ask on WhatsApp')}</WhatsApp></div></section>
    </main>
    <Footer />
  </>;
}
