import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { useLoad } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { WhatsApp } from '../parts.tsx';
import { useScene } from '../scene.ts';
import { loadCourses, lookOf } from './catalog.ts';

export function Object3D({ object, far }: { object: string; far?: number }) {
  const [host] = useScene(async (el, signal) => {
    const { mountObject } = await import('../scenes/objects.js');
    signal.throwIfAborted();
    mountObject(el, { object, far, signal });
  }, object);
  return <div className="slot" ref={host} />;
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
  const facts: [string, React.ReactNode][] = [
    [t('السن', 'Age'), t(`${course.from} لـ ${course.to}`, `${course.from} to ${course.to}`)],
    ...(course.sessions ? [[t('عدد السيشنات', 'Sessions'), course.sessions] as [string, number]] : []),
    [t('سعر الشهر', 'Per month'), money(course.month)],
    [t('سعر السيشن', 'Per session'), money(course.session)],
  ];
  return (
    <div className="app s-course" key={course.id}>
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
        </div>
      </section>
      <div className="wrap">
        <dl className="facts">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {course.stops.length > 0 && (
          <>
            <h2>{t('هيمشي في إيه؟', 'What it covers')}</h2>
            <ol className="road five">
              {course.stops.map((s, i) => (
                <li key={i}>
                  <span className="dot">{i + 1}</span>
                  <b>{s[lang]}</b>
                </li>
              ))}
            </ol>
          </>
        )}
        {course.preview.length > 0 && (
          <>
            <h2>{t('شوف قبل ما تشترك', 'See it before you join')}</h2>
            <p className="mute">
              {t('كام سلايد من الكورس، من غير تسجيل.', 'A few slides from the course, no account needed.')}
            </p>
            <div
              className="strip"
              role="region"
              tabIndex={0}
              aria-label={t('سلايدز المعاينة', 'Preview slides')}
            >
              {course.preview.map((p, i) => (
                <img
                  key={p}
                  src={`/media/${p}`}
                  alt={t(`سلايد ${i + 1} من كورس ${name}`, `Slide ${i + 1} of the ${name} course`)}
                  width={1920}
                  height={1080}
                  loading="lazy"
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
