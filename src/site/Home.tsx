import { useEffect } from 'react';
import { useLoad } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { loadCourses } from './catalog.ts';
import { Game } from './Game.tsx';
import { Hero } from './Hero.tsx';
import { Inside } from './Inside.tsx';
import { Opening } from './Opening.tsx';
import { Parents } from './Parents.tsx';
import { Questions } from './Questions.tsx';
import { Start, Who } from './Sections.tsx';

export function Home() {
  const { t } = useLanguage(),
    { data: courses = [] } = useLoad(loadCourses, 'courses');
  useEffect(() => {
    document.title = t(
      'أكاديمية مسار: برمجة وروبوتكس وبكالوريا',
      'Masar Academy: programming, robotics and Baccalaureate',
    );
  }, [t]);
  return (
    <>
      <Opening />
      <Who />
      <Hero courses={courses} />
      <Inside courses={courses} />
      <Game />
      <Parents />
      <Questions topic="first" />
      <Start />
    </>
  );
}
