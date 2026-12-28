import { Link } from 'react-router';
import { useLanguage, type Words } from '../i18n.tsx';
import { Icon, WhatsApp } from '../parts.tsx';

type Topic = 'first' | 'courses' | 'join' | 'bac' | 'parents';
interface Question {
  in: Topic[];
  ask: Words;
  answer: Words;
}

// Only answers that are already decided. More are added when the owner sends them.
const QUESTIONS: Question[] = [
  {
    in: ['first', 'courses', 'join'],
    ask: ['الكورسات أونلاين ولا في الأكاديمية؟', 'Are the courses online or at the academy?'],
    answer: [
      'الاتنين. أونلاين لايف مع المهندس، أو حضور في الأكاديمية.',
      'Both: live online with the instructor, or in person at the academy.',
    ],
  },
  {
    in: ['first', 'courses', 'join'],
    ask: ['أعرف الليفل المناسب إزاي؟', 'How do I know the right level?'],
    answer: [
      'اختار السن ونوع الكورس، وابعتلنا على واتساب. الأكاديمية تقولك الليفل المناسب.',
      'Choose the age and the type of course, then message us on WhatsApp. The academy tells you which level fits.',
    ],
  },
  {
    in: ['first', 'courses'],
    ask: ['أقدر أشوف الكورس قبل ما أشترك؟', 'Can I see a course before joining?'],
    answer: [
      'أيوه. صفحة الكورس فيها كام سلايد منه، من غير تسجيل.',
      'Yes. The course page shows a few of its slides, no account needed.',
    ],
  },
  {
    in: ['courses'],
    ask: ['من سن كام لسن كام؟', 'Which ages do you teach?'],
    answer: [
      'من 6 لـ\u00a018 سنة. السن المناسب مكتوب في صفحة كل كورس.',
      'From 6 to 18. The page of each course says which ages it suits.',
    ],
  },
  {
    in: ['courses', 'join'],
    ask: ['السيشن مدتها قد إيه؟', 'How long is a session?'],
    answer: ['ساعتين، أونلاين أو في الأكاديمية.', 'Two hours, online or at the academy.'],
  },
  {
    in: ['bac'],
    ask: ['كورس البكالوريا ماشي مع الكتاب؟', 'Does the Baccalaureate course follow the book?'],
    answer: ['أيوه، درس درس لأولى وتانية ثانوي.', 'Yes, lesson by lesson for first and second secondary.'],
  },
  {
    in: ['bac'],
    ask: ['فيه امتحانات في كورس البكالوريا؟', 'Are there exams in the Baccalaureate course?'],
    answer: [
      'أيوه. امتحان على الدرس، وامتحان على الشابتر أو الوحدة.',
      'Yes. One for the lesson, and one for the chapter or unit.',
    ],
  },
  {
    in: ['parents'],
    ask: ['بدفع بالشهر ولا بالسيشن؟', 'Do I pay by month or by session?'],
    answer: ['السعرين مكتوبين في صفحة كل كورس.', 'Both prices are on the page of each course.'],
  },
  {
    in: ['parents', 'bac', 'join'],
    ask: ['الواجب بيوصل إزاي؟', 'How does homework arrive?'],
    answer: [
      'على واتساب بعد السيشن. والمهندس يصحّحه، ويكتب درجة وتعليق قصير.',
      'On WhatsApp after the session. The instructor marks it, with a grade and a short comment.',
    ],
  },
  {
    in: ['parents'],
    ask: ['محتاج أعمل حساب على الموقع؟', 'Do I need an account on the site?'],
    answer: [
      'لأ. بتتفرج من غير تسجيل، والتواصل كله على واتساب.',
      'No. You browse without an account, and we talk on WhatsApp.',
    ],
  },
];

const TITLES: Record<Topic, Words> = {
  first: ['أسئلة بتتسأل كتير', 'Common questions'],
  courses: ['عن الكورسات', 'About the courses'],
  join: ['قبل ما تشترك', 'Before you join'],
  bac: ['عن البكالوريا', 'About the Baccalaureate'],
  parents: ['لأولياء الأمور', 'For parents'],
};

/** `told` are the topics before this one on the page: a question of theirs is not asked twice. */
function Answers({ topic, told = [] }: { topic: Topic; told?: readonly Topic[] }) {
  const { t } = useLanguage();
  return QUESTIONS.filter((q) => q.in.includes(topic) && !told.some((x) => q.in.includes(x))).map((q) => (
    <details key={q.ask[0]} name={`faq-${topic}`}>
      <summary>
        {t(...q.ask)}
        <Icon name="plus" />
      </summary>
      <p>{t(...q.answer)}</p>
    </details>
  ));
}

/** The questions of one topic, with a way to the rest. */
export function Questions({ topic }: { topic: Topic }) {
  const { t } = useLanguage();
  return (
    <section id="faq">
      <div className="wrap faq">
        <div>
          <h2>{t(...TITLES[topic])}</h2>
          <p>{t('سؤالك مش هنا؟', 'Is yours not here?')}</p>
          <Link className="btn" viewTransition to="/faq">
            {t('شوف كل الأسئلة', 'See all questions')}
          </Link>
        </div>
        <div>
          <Answers topic={topic} />
        </div>
      </div>
    </section>
  );
}

const ORDER = ['courses', 'bac', 'parents'] as const;
/** Every question once, by topic. */
export function AllQuestions() {
  const { t } = useLanguage();
  return (
    <section id="faq">
      <div className="wrap faq">
        <div>
          <h1>{t('الأسئلة الشائعة', 'Common questions')}</h1>
          <p>{t('سؤالك مش هنا؟ ابعته وهنرد عليك.', 'Is yours not here? Send it and we will answer.')}</p>
          <WhatsApp className="btn">{t('اسأل على واتساب', 'Ask on WhatsApp')}</WhatsApp>
        </div>
        <div className="topics">
          {ORDER.map((topic, i) => (
            <div key={topic}>
              <h2>{t(...TITLES[topic])}</h2>
              <Answers topic={topic} told={ORDER.slice(0, i)} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
