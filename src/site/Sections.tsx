import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useLanguage, type Words } from '../i18n.tsx';
import { WhatsApp } from '../parts.tsx';
import { useScene } from '../scene.ts';
import { ACADEMY } from './academy.ts';
import { Object3D } from './CoursePage.tsx';
import { stepPicture } from './stepPictures.ts';

const REASONS: { object: string; look: string; title: Words; text: Words }[] = [
  {
    object: 'climb',
    look: 'ink',
    title: ['مسار واحد من 6 سنين لـ 18', 'One path from age 6 to 18'],
    text: [
      'يبدأ ببلوكات بيركّبها، ويكبر معاه الكورس لحد البكالوريا.',
      'It starts with blocks and grows with the student up to the Baccalaureate.',
    ],
  },
  {
    object: 'live',
    look: 'pale',
    title: ['لايف مع مهندس', 'Live with an instructor'],
    text: [
      'بيسأل ويتناقش في وقتها، أونلاين أو في الأكاديمية.',
      'Students ask and discuss on the spot, online or at the academy.',
    ],
  },
  {
    object: 'see',
    look: 'stone',
    title: ['يشوف الفكرة الأول', 'See the idea first'],
    text: ['كل فكرة برسمة ومثال قبل التعريف.', 'Every idea starts with a picture and an example.'],
  },
  {
    object: 'bac2',
    look: 'olive',
    title: ['85 درس بكالوريا', '85 Baccalaureate lessons'],
    text: [
      'لأولى وتانية ثانوي، درس درس مع الكتاب.',
      'For first and second secondary, lesson by lesson with the book.',
    ],
  },
];

export function Why() {
  const { t } = useLanguage(),
    [on, setOn] = useState(-1);
  const [host] = useScene(async (el, signal) => {
    const { mountShelf } = await import('../scenes/objects.js');
    signal.throwIfAborted();
    mountShelf(el, { signal });
  });
  return (
    <section id="why">
      <div className="wrap">
        <h2>{t('ليه مسار؟', 'Why Masar?')}</h2>
        <div className="reasons" ref={host}>
          <ul>
            {REASONS.map((r, i) => (
              <li
                key={r.object}
                data-object={r.object}
                className={`${r.look}${i === on ? ' on' : ''}`}
                onPointerEnter={() => setOn(i)}
                onPointerLeave={() => setOn(-1)}
              >
                <div className="o" />
                <div className="why">
                  <h3>{t(...r.title)}</h3>
                  <p>{t(...r.text)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const STEPS: { title: Words; text: Words }[] = [
  {
    title: ['المهندس يشرح', 'The instructor explains'],
    text: ['بسلايدز مرسومة، والأسئلة في أي وقت.', 'With illustrated slides, and questions at any time.'],
  },
  {
    title: ['الطالب يجرّب', 'The student tries it'],
    text: [
      'يكتب كود أو يركّب روبوت أو يحل أسئلة، حسب الكورس.',
      'Writes code, builds a robot or solves questions, depending on the course.',
    ],
  },
  {
    title: ['واجب بعد السيشن', 'Homework after the session'],
    text: ['بيوصل على واتساب، والمهندس يصحّحه.', 'It arrives on WhatsApp, and the instructor marks it.'],
  },
  {
    title: ['امتحان يبيّن وصل لفين', 'An exam shows the progress'],
    text: [
      'في البكالوريا: امتحان على الدرس وامتحان على الشابتر.',
      'In the Baccalaureate: one for the lesson and one for the chapter.',
    ],
  },
];

/** The robot teaches the four parts of a session on its board. */
export function Session() {
  const { t } = useLanguage(),
    [step, setStep] = useState(0),
    wait = useRef(0);
  const [host, board] = useScene(async (el, signal) => {
    const { mountBoard } = await import('../scenes/objects.js');
    signal.throwIfAborted();
    const b = mountBoard(el, { signal });
    b.show(stepPicture(step));
    return b;
  });
  useEffect(() => board.current?.show(stepPicture(step)), [board, step]);
  useEffect(() => () => clearTimeout(wait.current), []);
  return (
    <section id="session">
      <div className="wrap session">
        <div className="lead">
          <h2>{t('السيشن بتمشي إزاي؟', 'How does a session work?')}</h2>
          <p>
            {t(
              'ساعتين، بنفس الخطوات أونلاين أو في الأكاديمية.',
              'Two hours, with the same steps online or at the academy.',
            )}
          </p>
        </div>
        <div className="scene" ref={host} />
        <ol className="steps" onPointerLeave={() => clearTimeout(wait.current)}>
          {STEPS.map((s, i) => (
            <li key={i}>
              <button
                type="button"
                aria-current={i === step ? 'step' : undefined}
                onClick={() => setStep(i)}
                onPointerEnter={(e) => {
                  clearTimeout(wait.current);
                  if (e.pointerType === 'mouse') wait.current = window.setTimeout(() => setStep(i), 160);
                }}
              >
                <i aria-hidden="true">{i + 1}</i>
                <span>
                  <b>{t(...s.title)}</b>
                  <small>{t(...s.text)}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Team() {
  const { t } = useLanguage();
  if (!ACADEMY.team.length) return null;
  return (
    <section id="team">
      <div className="wrap">
        <h2>{t('مين هيعلّمه؟', 'Who teaches?')}</h2>
        <ul className="people">
          {ACADEMY.team.map((p) => (
            <li key={p.photo}>
              <img src={p.photo} alt="" loading="lazy" />
              <h3>{t(...p.name)}</h3>
              <p>{t(...p.about)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Proof() {
  const { t } = useLanguage(),
    { projects, reviews } = ACADEMY;
  if (!projects.length && !reviews.length) return null;
  return (
    <section id="proof">
      <div className="wrap">
        {projects.length > 0 && (
          <>
            <h2>{t('الطلبة عملوا إيه؟', 'What students made')}</h2>
            <ul className="works">
              {projects.map((p) => (
                <li key={p.picture}>
                  <img src={p.picture} alt="" loading="lazy" />
                  <h3>{t(...p.title)}</h3>
                  <p>{t(...p.by)}</p>
                </li>
              ))}
            </ul>
          </>
        )}
        {reviews.length > 0 && (
          <>
            <h2>{t('الأهالي قالوا إيه؟', 'What parents say')}</h2>
            <ul className="words">
              {reviews.map((r) => (
                <li key={r.text[0]}>
                  <blockquote>{t(...r.text)}</blockquote>
                  <p>{t(...r.by)}</p>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

/** Who we are, in one look. The rest is on its own page. */
export function Who() {
  const { t } = useLanguage();
  return (
    <section id="who">
      <div className="wrap whois">
        <div>
          <h2>{t('مسار: يبدأ صغير ويوصل للبكالوريا', 'Masar: start small, reach the Baccalaureate')}</h2>
          <p>
            {t(
              'أكاديمية برمجة وروبوتكس ومنهج البكالوريا. لايف مع مهندس، والطالب يجرّب بإيده في كل سيشن.',
              'An academy for programming, robotics and the Baccalaureate curriculum. Live with an instructor, and students try things themselves in every session.',
            )}
          </p>
          <Link className="btn" viewTransition to="/about">
            {t('اعرف أكتر عن مسار', 'More about Masar')}
          </Link>
        </div>
        <Object3D object="climb" far={1.3} />
      </div>
    </section>
  );
}

/** The top of the page about the academy. */
export function About() {
  const { t } = useLanguage();
  return (
    <section id="who">
      <div className="wrap whois">
        <div>
          <h1>{t('عن مسار', 'About Masar')}</h1>
          <p>
            {t(
              'أكاديمية لتعليم البرمجة والروبوتكس ومنهج البكالوريا، من سن 6 لـ\u00a018. الطالب يشوف الفكرة قبل تعريفها، ويجرّبها بإيده، ويكمّل من كورس للي بعده.',
              'An academy for programming, robotics and the Baccalaureate curriculum, ages 6 to 18. Students see an idea before its definition, try it themselves, and go on from one course to the next.',
            )}
          </p>
        </div>
        <Object3D object="instructor" far={1.25} />
      </div>
    </section>
  );
}

const BEGIN: { title: Words; text: Words }[] = [
  { title: ['اختار الكورس', 'Choose a course'], text: ['بالسن والنوع.', 'By age and type.'] },
  {
    title: ['ابعتلنا واتساب', 'Message us on WhatsApp'],
    text: ['الرسالة مكتوبة وجاهزة.', 'The message is already written.'],
  },
  {
    title: ['نتفق على الليفل والميعاد', 'We agree on level and time'],
    text: ['الأكاديمية تقولك الليفل المناسب.', 'The academy tells you which level fits.'],
  },
];

/** The last part of every page. `plain` leaves out the button, where the page has its own. */
export function Start({ plain = false, course }: { plain?: boolean; course?: string }) {
  const { t } = useLanguage();
  return (
    <section id="start">
      <div className="wrap">
        <h2>{t('3 خطوات وتبدأ', 'Three steps to start')}</h2>
        <ol>
          {BEGIN.map((s) => (
            <li key={s.title[0]}>
              <b>{t(...s.title)}</b>
              <span>{t(...s.text)}</span>
            </li>
          ))}
        </ol>
        {!plain && (
          <WhatsApp className="go" course={course}>
            {t('اسأل على واتساب', 'Ask on WhatsApp')}
          </WhatsApp>
        )}
      </div>
    </section>
  );
}
