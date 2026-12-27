import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { useLoad, type Course } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { WhatsApp } from '../parts.tsx';
import { useScene } from '../scene.ts';
import { loadCourses, lookOf, near } from './catalog.ts';
import { Game } from './Game.tsx';
import { Slides } from './Inside.tsx';
import { Questions } from './Questions.tsx';
import { Start } from './Sections.tsx';

export function Object3D({ object, far }: { object: string; far?: number }) {
  const [host] = useScene(async (el, signal) => {
    const { mountObject } = await import('../scenes/objects.js');
    signal.throwIfAborted();
    mountObject(el, { object, far, signal });
  }, object);
  return <div className="slot" ref={host} />;
}

/** The way on to the nearest courses, each with its own object. */
function Others({ courses }: { courses: Course[] }) {
  const { t, pick } = useLanguage(),
    [on, setOn] = useState('');
  const [host] = useScene(async (el, signal) => {
    const { mountShelf } = await import('../scenes/objects.js');
    signal.throwIfAborted();
    mountShelf(el, { signal });
  });
  if (!courses.length) return null;
  return (
    <section id="others">
      <div className="wrap">
        <div className="ohead">
          <h2>{t('كورسات تانية', 'Other courses')}</h2>
          <Link className="btn" viewTransition to="/courses">
            {t('كل الكورسات', 'All courses')}
          </Link>
        </div>
        <div className="others" ref={host}>
          <ul>
            {courses.map((c) => {
              const [object, look] = lookOf(c);
              return (
                <li key={c.id} data-object={object} className={`${look}${c.id === on ? ' on' : ''}`}>
                  <Link
                    viewTransition
                    to={`/courses/${c.id}`}
                    onPointerEnter={() => setOn(c.id)}
                    onPointerLeave={() => setOn('')}
                    onFocus={() => setOn(c.id)}
                    onBlur={() => setOn('')}
                  >
                    <div className="o" />
                    <h3>{pick(c)[0]}</h3>
                    <p>{t(`من ${c.from} لـ\u00a0${c.to} سنة`, `Ages ${c.from} to ${c.to}`)}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function CoursePage() {
  const { id } = useParams(),
    { t, pick, lang } = useLanguage(),
    { data, error, again } = useLoad(loadCourses, 'courses'),
    course = data?.find((c) => c.id === id);
  useEffect(() => {
    document.title = course
      ? `${pick(course)[0]} | ${t('أكاديمية مسار', 'Masar Academy')}`
      : t('أكاديمية مسار', 'Masar Academy');
  }, [course, pick, t]);
  if (!course)
    return (
      <div className="app">
        <div className="wrap lone" role="status">
          {error ? (
            <>
              <h1>{t('الصفحة ما اتحمّلتش', 'The page did not load')}</h1>
              <p>{t('راجع النت وجرّب تاني.', 'Check your connection and try again.')}</p>
              <button type="button" className="btn" onClick={again}>
                {t('جرّب تاني', 'Try again')}
              </button>
            </>
          ) : data ? (
            <>
              <h1>{t('الكورس ده مش موجود', 'This course does not exist')}</h1>
              <Link className="btn" to="/courses">
                {t('شوف الكورسات', 'See the courses')}
              </Link>
            </>
          ) : (
            t('بنحمّل…', 'Loading…')
          )}
        </div>
      </div>
    );
  const [object, look] = lookOf(course),
    [name, about] = pick(course),
    money = (n: number) => (
      <>
        {n.toLocaleString('en')} <small>{t('جنيه', 'EGP')}</small>
      </>
    );
  const facts: [string, ReactNode][] = [
    [t('سعر الشهر', 'Per month'), money(course.month)],
    [t('سعر السيشن', 'Per session'), money(course.session)],
    ...(course.sessions ? [[t('عدد السيشنات', 'Sessions'), course.sessions] as [string, number]] : []),
    [t('السن', 'Age'), t(`${course.from} لـ ${course.to}`, `${course.from} to ${course.to}`)],
  ];
  return (
    <Fragment key={course.id}>
      <section className={`cv ${look}`}>
        <div className="wrap">
          <div>
            <h1>{name}</h1>
            <p>{about}</p>
            <WhatsApp className="btn lime" course={name}>
              {t('اسأل على واتساب', 'Ask on WhatsApp')}
            </WhatsApp>
          </div>
          <Object3D object={object} />
          <dl className="facts">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      {course.stops.length > 0 && (
        <section id="covers">
          <div className="wrap">
            <h2>{t('هيمشي في إيه؟', 'What it covers')}</h2>
            <ol className="road">
              {course.stops.map((s, i) => (
                <li key={i}>
                  <span className="dot">{i + 1}</span>
                  <b>{s[lang]}</b>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
      {course.preview.length > 1 && (
        <section id="inside">
          <div className="wrap">
            <div className="ihead">
              <div>
                <h2>{t('شوف قبل ما تشترك', 'See it before you join')}</h2>
                <p>
                  {t(
                    'كام سلايد من الكورس، من غير تسجيل.',
                    'A few slides from the course, no account needed.',
                  )}
                </p>
              </div>
            </div>
            <Slides course={course} />
          </div>
        </section>
      )}
      {course.from < 10 && <Game />}
      <Questions topic={course.type === 'bac' ? 'bac' : 'join'} />
      <Others courses={near(data!, course)} />
      <Start course={name} />
    </Fragment>
  );
}
