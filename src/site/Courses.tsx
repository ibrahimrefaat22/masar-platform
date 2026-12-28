import { useEffect, useRef, useState } from 'react';
import { Link, useNavigationType } from 'react-router';
import type { Course, CourseType } from '../api.ts';
import { AGE_SCENE } from '../config.ts';
import { useLanguage } from '../i18n.tsx';
import { Icon, Segments, WhatsApp } from '../parts.tsx';
import { useScene } from '../scene.ts';
import type { AgeIdea, AgeScene } from '../scenes/age.js';
import { lookOf, suits } from './catalog.ts';
import { TYPES } from './types.ts';

const IDEAS: [AgeIdea, [string, string]][] = [
  ['balloons', ['بالونات الرقم', 'Number balloons']],
  ['cake', ['تورتة وشمع', 'Cake and candles']],
  ['grow', ['الروبوت بيكبر', 'The robot grows']],
];
const COMPARE = new URLSearchParams(location.search).has('ideas');

function AgePicker({
  courses,
  age,
  onAge,
}: {
  courses: Course[];
  age: number;
  onAge: (age: number) => void;
}) {
  const { t, pick } = useLanguage(),
    [idea, setIdea] = useState<AgeIdea>(AGE_SCENE);
  const [host, scene] = useScene<AgeScene>(async (el, signal) => {
    const { mountAge } = await import('../scenes/age.js');
    signal.throwIfAborted();
    return mountAge(el, { age, idea, signal });
  });
  useEffect(() => scene.current?.setAge(age), [age, scene]);
  useEffect(() => scene.current?.setIdea(idea), [idea, scene]);
  const fit = courses.filter((c) => suits(c, age, 'all')).map((c) => pick(c)[0]);
  return (
    <div className="agebox">
      <div className="ask">
        <h2 id="age-title">{t('الطالب عنده كام سنة؟', 'How old is the student?')}</h2>
        <div className="dial">
          <output id="agen" htmlFor="ager">
            {age}
          </output>
          <div className="slide">
            <input
              id="ager"
              type="range"
              min={6}
              max={18}
              value={age}
              style={{ '--v': `${((age - 6) / 12) * 100}%` } as React.CSSProperties}
              aria-labelledby="age-title"
              aria-valuetext={t(`${age} سنة`, `${age} years`)}
              onChange={(e) => onAge(+e.target.value)}
            />
            <div className="ends" aria-hidden="true">
              <span>6</span>
              <span>18</span>
            </div>
          </div>
        </div>
        <p id="fitn" role="status">
          {fit.length
            ? `${t('المناسب:', 'Suitable:')} ${fit.join(t('، ', ', '))}`
            : t(
                'مفيش كورس منشور للسن ده دلوقتي. اسألنا على واتساب.',
                'No course is listed for this age yet. Ask us on WhatsApp.',
              )}
        </p>
        {COMPARE && (
          <div className="review">
            <span>{t('للمقارنة بس، بدّل بين الأفكار:', 'For review only, compare the ideas:')}</span>
            <div id="ideas">
              {IDEAS.map(([k, name]) => (
                <button key={k} type="button" aria-pressed={k === idea} onClick={() => setIdea(k)}>
                  {t(...name)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="scene" ref={host} />
    </div>
  );
}

/** The last choice, so that Back from a course finds it again. */
let choice = { type: 'all' as CourseType | 'all', age: 10, byAge: false, open: '' };

export function Courses({ courses }: { courses: Course[] }) {
  const { t, pick } = useLanguage(),
    returned = useNavigationType() === 'POP',
    [start] = useState(() => (returned ? choice : { type: 'all' as const, age: 10, byAge: false, open: '' })),
    [type, setType] = useState<CourseType | 'all'>(start.type);
  const [age, setAge] = useState(start.age),
    [byAge, setByAge] = useState(start.byAge),
    [open, setOpen] = useState(start.open || courses[0]!.id);
  useEffect(() => {
    choice = { type, age, byAge, open };
  }, [type, age, byAge, open]);
  const shown = courses.filter((c) => suits(c, byAge ? age : null, type)),
    on = shown.find((c) => c.id === open) ?? shown[0];
  const wait = useRef(0);
  const [shelf] = useScene(async (el, signal) => {
    const { mountShelf } = await import('../scenes/objects.js');
    signal.throwIfAborted();
    mountShelf(el, { signal });
  });
  return (
    <section id="courses">
      <div className="wrap">
        <div className="phead">
          <h1>{t('الكورسات', 'Courses')}</h1>
          <p>
            {t(
              'حرّك السن، والكورسات المناسبة هتظهر تحت.',
              'Move the age, and the courses that fit appear below.',
            )}
          </p>
        </div>
        <AgePicker
          courses={courses}
          age={age}
          onAge={(n) => {
            setAge(n);
            setByAge(true);
          }}
        />
        <div className="chead">
          <h2>{t('اختار الكورس', 'Choose a course')}</h2>
          {byAge && (
            <button
              type="button"
              className="chip"
              onClick={() => {
                setByAge(false);
                document.getElementById('ager')?.focus({ preventScroll: true });
              }}
            >
              {t(`سن ${age}`, `Age ${age}`)}
              <Icon name="close" />
              <span className="vh">{t('اعرض كل الأعمار', 'Show all ages')}</span>
            </button>
          )}
          <div id="types">
            <Segments
              label={t('نوع الكورس', 'Course type')}
              value={type}
              onChange={setType}
              items={[
                ['all', t('الكل', 'All')],
                ...(Object.keys(TYPES) as CourseType[])
                  .filter((k) => courses.some((c) => c.type === k))
                  .map((k): [CourseType, string] => [k, t(...TYPES[k])]),
              ]}
            />
          </div>
        </div>
        <div
          className={`shelf${shown.length < 4 ? ' few' : ''}${shown.length ? '' : ' bare'}`}
          style={{ '--n': shown.length } as React.CSSProperties}
          ref={shelf}
          onPointerLeave={() => clearTimeout(wait.current)}
        >
          <ul>
            {courses.map((c) => {
              const [object, look] = lookOf(c),
                [name, about] = pick(c),
                active = c === on;
              return (
                <li
                  key={c.id}
                  data-object={object}
                  className={`sh ${look}${active ? ' on' : ''}${shown.includes(c) ? '' : ' off'}`}
                  onPointerOver={(e) => {
                    clearTimeout(wait.current);
                    if (e.pointerType === 'mouse' && innerWidth > 860)
                      wait.current = window.setTimeout(() => setOpen(c.id), 140);
                  }}
                >
                  <div className="o" />
                  <button
                    type="button"
                    className="tab"
                    aria-expanded={active}
                    onClick={(e) => {
                      // this button leaves when its course opens, so the keyboard goes on inside it
                      const card = e.currentTarget.parentElement!;
                      setOpen(c.id);
                      requestAnimationFrame(() =>
                        card.querySelector<HTMLElement>('.more')?.focus({ preventScroll: true }),
                      );
                    }}
                  >
                    <span>{name}</span>
                  </button>
                  <div className="info" inert={!active}>
                    <h3>{name}</h3>
                    <p className="ages">{t(`من ${c.from} لـ ${c.to} سنة`, `Ages ${c.from} to ${c.to}`)}</p>
                    <p className="desc">{about}</p>
                    <div className="acts">
                      <Link className="more" to={`/courses/${c.id}`} viewTransition>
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
        {!shown.length && (
          <p className="none">
            {t(
              'مفيش كورس بالاختيار ده. غيّر السن أو النوع، أو اسألنا على واتساب.',
              'No course matches. Change the age or type, or ask us on WhatsApp.',
            )}
          </p>
        )}
      </div>
    </section>
  );
}
