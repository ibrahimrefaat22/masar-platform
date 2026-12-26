import { useEffect, useRef, useState } from 'react';
import { useLanguage, type Words } from '../i18n.tsx';
import { Icon, WhatsApp } from '../parts.tsx';
import { useScene } from '../scene.ts';
import { ACADEMY } from './academy.ts';
import { stepPicture } from './stepPictures.ts';

const REASONS: { object: string; look: string; title: Words; text: Words }[] = [
  { object: 'climb', look: 'ink', title: ['مسار واحد من 6 سنين لـ 18', 'One path from age 6 to 18'], text: ['يبدأ ببلوكات بيركّبها، ويكبر معاه الكورس لحد البكالوريا.', 'It starts with blocks and grows with the student up to the Baccalaureate.'] },
  { object: 'live', look: 'pale', title: ['لايف مع مهندس', 'Live with an instructor'], text: ['بيسأل ويتناقش في وقتها، أونلاين أو في الأكاديمية.', 'Students ask and discuss on the spot, online or at the academy.'] },
  { object: 'see', look: 'stone', title: ['يشوف الفكرة الأول', 'See the idea first'], text: ['كل فكرة برسمة ومثال قبل التعريف.', 'Every idea starts with a picture and an example.'] },
  { object: 'bac2', look: 'olive', title: ['85 درس بكالوريا', '85 Baccalaureate lessons'], text: ['لأولى وتانية ثانوي، درس درس مع الكتاب.', 'For first and second secondary, lesson by lesson with the book.'] },
];

export function Why() {
  const { t } = useLanguage(), [on, setOn] = useState(-1);
  const [host] = useScene(async (el, signal) => { const { mountShelf } = await import('../scenes/objects.js'); signal.throwIfAborted(); mountShelf(el, { signal }); });
  return <section id="why"><div className="wrap">
    <h2>{t('ليه مسار؟', 'Why Masar?')}</h2>
    <div className="reasons" ref={host}><ul>{REASONS.map((r, i) => <li key={r.object} data-object={r.object} className={`${r.look}${i === on ? ' on' : ''}`} onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(-1)}><div className="o" /><div className="why"><h3>{t(...r.title)}</h3><p>{t(...r.text)}</p></div></li>)}</ul></div>
  </div></section>;
}

const STEPS: { title: Words; text: Words }[] = [
  { title: ['المهندس يشرح', 'The instructor explains'], text: ['بسلايدز مرسومة، والأسئلة في أي وقت.', 'With illustrated slides, and questions at any time.'] },
  { title: ['الطالب يجرّب', 'The student tries it'], text: ['يكتب كود أو يركّب روبوت أو يحل أسئلة، حسب الكورس.', 'Writes code, builds a robot or solves questions, depending on the course.'] },
  { title: ['واجب بعد السيشن', 'Homework after the session'], text: ['بيوصل على واتساب، والمهندس يصحّحه.', 'It arrives on WhatsApp, and the instructor marks it.'] },
  { title: ['امتحان يبيّن وصل لفين', 'An exam shows the progress'], text: ['في البكالوريا: امتحان على الدرس وامتحان على الشابتر.', 'In the Baccalaureate: one for the lesson and one for the chapter.'] },
];

/** The robot teaches the four parts of a session on its board. */
export function Session() {
  const { t } = useLanguage(), [step, setStep] = useState(0), wait = useRef(0);
  const [host, board] = useScene(async (el, signal) => { const { mountBoard } = await import('../scenes/objects.js'); signal.throwIfAborted(); const b = mountBoard(el, { signal }); b.show(stepPicture(step)); return b; });
  useEffect(() => board.current?.show(stepPicture(step)), [board, step]);
  useEffect(() => () => clearTimeout(wait.current), []);
  return <section id="session"><div className="wrap session">
    <div className="lead"><h2>{t('السيشن بتمشي إزاي؟', 'How does a session work?')}</h2><p>{t('ساعتين، بنفس الخطوات أونلاين أو في الأكاديمية.', 'Two hours, with the same steps online or at the academy.')}</p></div>
    <div className="scene" ref={host} />
    <ol className="steps" onPointerLeave={() => clearTimeout(wait.current)}>{STEPS.map((s, i) => <li key={i}><button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)} onPointerEnter={(e) => { clearTimeout(wait.current); if (e.pointerType === 'mouse') wait.current = window.setTimeout(() => setStep(i), 160); }}><i aria-hidden="true">{i + 1}</i><span><b>{t(...s.title)}</b><small>{t(...s.text)}</small></span></button></li>)}</ol>
  </div></section>;
}

export function Team() {
  const { t } = useLanguage();
  if (!ACADEMY.team.length) return null;
  return <section id="team"><div className="wrap"><h2>{t('مين هيعلّمه؟', 'Who teaches?')}</h2><ul className="people">{ACADEMY.team.map((p) => <li key={p.photo}><img src={p.photo} alt="" loading="lazy" /><h3>{t(...p.name)}</h3><p>{t(...p.about)}</p></li>)}</ul></div></section>;
}

export function Proof() {
  const { t } = useLanguage(), { projects, reviews } = ACADEMY;
  if (!projects.length && !reviews.length) return null;
  return <section id="proof"><div className="wrap">
    {projects.length > 0 && <><h2>{t('الطلبة عملوا إيه؟', 'What students made')}</h2><ul className="works">{projects.map((p) => <li key={p.picture}><img src={p.picture} alt="" loading="lazy" /><h3>{t(...p.title)}</h3><p>{t(...p.by)}</p></li>)}</ul></>}
    {reviews.length > 0 && <><h2>{t('الأهالي قالوا إيه؟', 'What parents say')}</h2><ul className="words">{reviews.map((r) => <li key={r.text[0]}><blockquote>{t(...r.text)}</blockquote><p>{t(...r.by)}</p></li>)}</ul></>}
  </div></section>;
}

// Only answers that are already decided. More are added when the owner sends them.
const QUESTIONS: [Words, Words][] = [
  [['الكورسات أونلاين ولا في الأكاديمية؟', 'Are the courses online or at the academy?'], ['الاتنين. أونلاين لايف مع المهندس، أو حضور في الأكاديمية.', 'Both: live online with the instructor, or in person at the academy.']],
  [['أعرف الليفل المناسب إزاي؟', 'How do I know the right level?'], ['اختار السن ونوع الكورس، وابعتلنا على واتساب. الأكاديمية تقولك الليفل المناسب.', 'Choose the age and the type of course, then message us on WhatsApp. The academy tells you which level fits.']],
  [['أقدر أشوف الكورس قبل ما أشترك؟', 'Can I see a course before joining?'], ['أيوه. صفحة الكورس فيها كام سلايد منه، من غير تسجيل.', 'Yes. The course page shows a few of its slides, no account needed.']],
  [['بدفع بالشهر ولا بالسيشن؟', 'Do I pay by month or by session?'], ['السعرين مكتوبين في صفحة كل كورس.', 'Both prices are on the page of each course.']],
  [['كورس البكالوريا ماشي مع الكتاب؟', 'Does the Baccalaureate course follow the book?'], ['أيوه، درس درس لأولى وتانية ثانوي.', 'Yes, lesson by lesson for first and second secondary.']],
];

export function Questions() {
  const { t } = useLanguage();
  return <section id="faq"><div className="wrap faq">
    <div><h2>{t('أسئلة بتتسأل كتير', 'Common questions')}</h2><p>{t('سؤالك مش هنا؟', 'Is yours not here?')}</p><WhatsApp className="btn">{t('اسأل على واتساب', 'Ask on WhatsApp')}</WhatsApp></div>
    <div>{QUESTIONS.map(([q, a]) => <details key={q[0]} name="faq"><summary>{t(...q)}<Icon name="plus" /></summary><p>{t(...a)}</p></details>)}</div>
  </div></section>;
}
