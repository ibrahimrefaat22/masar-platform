import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useLoad, type Course } from '../api.ts';
import { useLanguage, useTitle } from '../i18n.tsx';
import { useMessage, WhatsApp } from '../parts.tsx';
import { useScene } from '../scene.ts';
import type { Phone } from '../scenes/phone.js';
import { loadCourses, lookOf, shortName } from './catalog.ts';
import { Courses } from './Courses.tsx';
import { Details } from './Header.tsx';
import { Inside } from './Inside.tsx';
import { Parents } from './Parents.tsx';
import { AllQuestions, Questions } from './Questions.tsx';
import { About, Proof, Session, Start, Team, Why } from './Sections.tsx';

/** What a page shows while the courses load, when they do not load, and when there are none. */
function WithCourses({ title, children }: { title: string; children: (courses: Course[]) => ReactNode }) {
  const { t } = useLanguage(),
    { data, error, again } = useLoad(loadCourses, 'courses');
  if (data?.length) return children(data);
  return (
    <section>
      <div className="wrap lone" role="status">
        <h1>{title}</h1>
        {data ? (
          <>
            <p>
              {t(
                'مفيش كورسات منشورة دلوقتي. اسألنا على واتساب.',
                'No courses are listed at the moment. Ask us on WhatsApp.',
              )}
            </p>
            <WhatsApp>{t('اسأل على واتساب', 'Ask on WhatsApp')}</WhatsApp>
          </>
        ) : error ? (
          <>
            <p>
              {t(
                'الكورسات ما اتحمّلتش. راجع النت وجرّب تاني.',
                'The courses did not load. Check your connection and try again.',
              )}
            </p>
            <button type="button" className="btn" onClick={again}>
              {t('جرّب تاني', 'Try again')}
            </button>
          </>
        ) : (
          <p>{t('بنحمّل…', 'Loading…')}</p>
        )}
      </div>
    </section>
  );
}

export function AboutPage() {
  useTitle('عن مسار', 'About');
  return (
    <>
      <About />
      <Why />
      <Session />
      <Team />
      <Proof />
      <Start />
    </>
  );
}

export function CoursesPage() {
  const { t } = useLanguage();
  useTitle('الكورسات', 'Courses');
  return (
    <WithCourses title={t('الكورسات', 'Courses')}>
      {(courses) => (
        <>
          <Courses courses={courses} />
          <Start />
        </>
      )}
    </WithCourses>
  );
}

/** The two grades side by side, each with its own object. */
function Grades({ courses }: { courses: Course[] }) {
  const { t, pick } = useLanguage(),
    [on, setOn] = useState(-1);
  const [host] = useScene(async (el, signal) => {
    const { mountShelf } = await import('../scenes/objects.js');
    signal.throwIfAborted();
    mountShelf(el, { signal });
  });
  return (
    <section id="grades">
      <div className="wrap">
        <div className="phead">
          <h1>{t('البكالوريا', 'Baccalaureate')}</h1>
          <p>
            {t(
              'منهج البرمجة والذكاء الاصطناعي لأولى وتانية ثانوي، درس درس مع الكتاب.',
              'The programming and AI curriculum for first and second secondary, lesson by lesson with the book.',
            )}
          </p>
        </div>
        <div className="years" ref={host}>
          <ul>
            {courses.map((c, i) => {
              const [object, look] = lookOf(c),
                [name] = pick(c);
              return (
                <li
                  key={c.id}
                  data-object={object}
                  className={`${look}${i === on ? ' on' : ''}`}
                  onPointerEnter={() => setOn(i)}
                  onPointerLeave={() => setOn(-1)}
                >
                  <div className="o" />
                  <div className="year">
                    <h2>{shortName(name)}</h2>
                    <p>
                      {c.sessions
                        ? t(
                            `${c.sessions} سيشن على الترمين، ${c.month} جنيه في الشهر`,
                            `${c.sessions} sessions over two terms, ${c.month} EGP a month`,
                          )
                        : t(`${c.month} جنيه في الشهر`, `${c.month} EGP a month`)}
                    </p>
                    <div className="acts">
                      <Link className="more" viewTransition to={`/courses/${c.id}`}>
                        {t('صفحة الكورس', 'Course page')}
                      </Link>
                      <WhatsApp className="ask" course={name}>
                        {t('واتساب', 'WhatsApp')}
                      </WhatsApp>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function BacPage() {
  const { t } = useLanguage();
  useTitle('البكالوريا', 'Baccalaureate');
  return (
    <WithCourses title={t('البكالوريا', 'Baccalaureate')}>
      {(courses) => (
        <>
          <Grades courses={courses.filter((c) => c.type === 'bac')} />
          <Inside courses={courses} />
          <Questions topic="bac" />
          <Start />
        </>
      )}
    </WithCourses>
  );
}

export function ParentsPage() {
  useTitle('أولياء الأمور', 'Parents');
  return (
    <>
      <Parents page />
      <Questions topic="parents" />
      <Start />
    </>
  );
}

export function QuestionsPage() {
  useTitle('الأسئلة الشائعة', 'Common questions');
  return (
    <>
      <AllQuestions />
      <Start />
    </>
  );
}

/** The visitor picks a course, and the message is written for them. */
function Contact() {
  const { lang, t, pick } = useLanguage(),
    { data: courses = [] } = useLoad(loadCourses, 'courses'),
    [id, setId] = useState('');
  const course = courses.find((c) => c.id === id),
    name = course && pick(course)[0],
    message = useMessage(name);
  const [host, phone] = useScene<Phone>(async (el, signal) => {
    const { mountPhone } = await import('../scenes/phone.js');
    signal.throwIfAborted();
    const p = mountPhone(el, { signal });
    p.show(2, lang);
    return p;
  });
  useEffect(() => phone.current?.show(2, lang), [phone, lang]);
  return (
    <section id="contact">
      <div className="wrap parents">
        <div className="scene" ref={host} />
        <div>
          <h1>{t('تواصل معنا', 'Contact us')}</h1>
          <p>
            {t(
              'اختار الكورس، والرسالة هتتكتب لوحدها.',
              'Choose a course, and the message is written for you.',
            )}
          </p>
          <div className="write">
            <div className="wishes" role="group" aria-label={t('الكورس', 'Course')}>
              {courses.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={c.id === id}
                  onClick={() => setId(c.id === id ? '' : c.id)}
                >
                  {pick(c)[0]}
                </button>
              ))}
            </div>
            <p className="bubble" role="status">
              {message}
            </p>
            <WhatsApp className="btn" course={name}>
              {t('ابعتها على واتساب', 'Send it on WhatsApp')}
            </WhatsApp>
            <div className="reach">
              <Details />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** An address that leads nowhere. */
export function NoPage() {
  const { t } = useLanguage();
  useTitle('الصفحة دي مش موجودة', 'This page does not exist');
  return (
    <div className="app">
      <div className="wrap lone">
        <h1>{t('الصفحة دي مش موجودة', 'This page does not exist')}</h1>
        <p>{t('يمكن اللينك قديم أو ناقص حرف.', 'The link may be old, or missing a letter.')}</p>
        <div className="row">
          <Link className="btn" to="/">
            {t('الصفحة الرئيسية', 'Home page')}
          </Link>
          <Link className="btn line" to="/courses">
            {t('شوف الكورسات', 'See the courses')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  useTitle('تواصل معنا', 'Contact');
  return (
    <>
      <Contact />
      <Start plain />
    </>
  );
}
