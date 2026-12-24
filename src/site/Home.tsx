import { useEffect } from 'react';
import { useLoad } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { WhatsApp } from '../parts.tsx';
import { Courses } from './Courses.tsx';
import { loadCourses } from './catalog.ts';
import { Game } from './Game.tsx';
import { Footer, Header } from './Header.tsx';
import { Hero } from './Hero.tsx';

export function Home() {
  const { t } = useLanguage(), { data: courses = [] } = useLoad(loadCourses), ready = courses.length > 0;
  useEffect(() => { document.title = t('أكاديمية مسار: برمجة وروبوتكس وبكالوريا', 'Masar Academy: programming, robotics and Baccalaureate'); }, [t]);
  // the courses arrive after the page, so a link to them is followed here
  useEffect(() => { if (ready && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }); }, [ready]);
  const steps = [
    [t('اختار الكورس', 'Choose a course'), t('بالسن والنوع.', 'By age and type.')],
    [t('ابعتلنا واتساب', 'Message us on WhatsApp'), t('الرسالة مكتوبة وجاهزة.', 'The message is already written.')],
    [t('نتفق على الليفل والميعاد', 'We agree on level and time'), t('الأكاديمية تقولك الليفل المناسب.', 'The academy tells you which level fits.')],
  ];
  return <>
    <Header sections={[['play', t('جرّب', 'Try it')], ...(ready ? [['courses', t('الكورسات', 'Courses')] as [string, string]] : []), ['start', t('إزاي تبدأ', 'How to join')]]} />
    <main>
      <Hero hasCourses={ready} />
      <Game />
      {ready && <Courses courses={courses} />}
      <section id="start"><div className="wrap"><h2>{t('3 خطوات وتبدأ', 'Three steps to start')}</h2><ol>{steps.map(([title, text]) => <li key={title}><b>{title}</b><span>{text}</span></li>)}</ol><WhatsApp className="go">{t('اسأل على واتساب', 'Ask on WhatsApp')}</WhatsApp></div></section>
    </main>
    <Footer />
  </>;
}
