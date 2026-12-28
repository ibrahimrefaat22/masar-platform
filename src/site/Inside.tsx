import { useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Course } from '../api.ts';
import { useLanguage } from '../i18n.tsx';
import { Dialog, Icon, Segments } from '../parts.tsx';
import { shortName } from './catalog.ts';

/** The free slides of one course, as a stack that the visitor turns by hand. */
export function Slides({ course, children }: { course: Course; children?: ReactNode }) {
  const { t, pick } = useLanguage(),
    [at, setAt] = useState(0),
    [turn, setTurn] = useState<'' | 'next' | 'prev'>(''),
    [big, setBig] = useState(false),
    from = useRef<number | null>(null);
  const all = course.preview.length,
    go = (by: 1 | -1) => {
      setTurn(by > 0 ? 'next' : 'prev');
      setAt((n) => (n + by + all) % all);
    };
  const name = pick(course)[0],
    label = t(`سلايد ${at + 1} من ${all}`, `Slide ${at + 1} of ${all}`);
  return (
    <>
      <div
        className={`deck ${turn}`}
        role="group"
        aria-label={t(`سلايدز ${name}`, `Slides of ${name}`)}
        onPointerDown={(e) => {
          from.current = e.button ? null : e.clientX;
        }}
        onPointerUp={(e) => {
          if (from.current === null) return;
          const moved = e.clientX - from.current;
          from.current = null;
          if (Math.abs(moved) > 40) go(moved > 0 === (document.dir === 'rtl') ? 1 : -1);
          else setBig(true);
        }}
        onPointerCancel={() => {
          from.current = null;
        }}
      >
        {course.preview.map((p, i) => {
          const place = (i - at + all) % all;
          return (
            <img
              key={p}
              className={`p${Math.min(place, 3)}${place === all - 1 ? ' last' : ''}`}
              src={`/media/${p}`}
              alt={place ? '' : t(`سلايد ${i + 1} من كورس ${name}`, `Slide ${i + 1} of the ${name} course`)}
              width={1920}
              height={1080}
              loading="lazy"
              draggable={false}
            />
          );
        })}
      </div>
      <div className="turner">
        <button type="button" aria-label={t('السلايد اللي قبله', 'Previous slide')} onClick={() => go(-1)}>
          <Icon name={t('next', 'prev') as 'next' | 'prev'} />
        </button>
        <span aria-live="polite">{label}</span>
        <button type="button" aria-label={t('السلايد اللي بعده', 'Next slide')} onClick={() => go(1)}>
          <Icon name={t('prev', 'next') as 'next' | 'prev'} />
        </button>
        <button type="button" className="big" onClick={() => setBig(true)}>
          <Icon name="full" />
          {t('كبّرها', 'Enlarge')}
        </button>
        {children}
      </div>
      {big && (
        <Dialog className="zoom" label={label} onClose={() => setBig(false)}>
          <form method="dialog">
            <span>{label}</span>
            <button aria-label={t('اقفل', 'Close')}>
              <Icon name="close" />
            </button>
          </form>
          <div
            dir="ltr"
            tabIndex={0}
            role="region"
            aria-label={label}
            // a phone shows a part of the slide: the side where reading starts
            ref={(e) => {
              if (e && document.dir === 'rtl') e.scrollLeft = e.scrollWidth;
            }}
          >
            <img
              src={`/media/${course.preview[at]}`}
              alt={t(`سلايد ${at + 1} من كورس ${name}`, `Slide ${at + 1} of the ${name} course`)}
              width={1920}
              height={1080}
            />
          </div>
        </Dialog>
      )}
    </>
  );
}

/** A Baccalaureate lesson from inside. Only the pictures that the owner chose as a free preview. */
export function Inside({ courses }: { courses: Course[] }) {
  const { t, pick } = useLanguage(),
    shown = courses.filter((c) => c.type === 'bac' && c.preview.length > 1),
    [id, setId] = useState('');
  const course = shown.find((c) => c.id === id) ?? shown[0];
  if (!course) return null;
  return (
    <section id="inside">
      <div className="wrap">
        <div className="ihead">
          <div>
            <h2>{t('شوف درس من جوه', 'Look inside a lesson')}</h2>
            <p>
              {t(
                'سلايدز من كورس البكالوريا. قلّبها بنفسك.',
                'Slides from the Baccalaureate course. Turn them yourself.',
              )}
            </p>
          </div>
          {shown.length > 1 && (
            <Segments
              label={t('الصف', 'Grade')}
              value={course.id}
              onChange={setId}
              items={shown.map((c) => [c.id, shortName(pick(c)[0])])}
            />
          )}
        </div>
        <Slides course={course} key={course.id}>
          <Link viewTransition to={`/courses/${course.id}`}>
            {t('صفحة الكورس', 'Course page')}
          </Link>
        </Slides>
      </div>
    </section>
  );
}
