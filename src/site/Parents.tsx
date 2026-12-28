import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useLanguage, type Words } from '../i18n.tsx';
import { WhatsApp } from '../parts.tsx';
import { useScene } from '../scene.ts';
import type { Phone } from '../scenes/phone.js';

// What a parent asks, and what already happens today: everything is on WhatsApp
const ASKS: [Words, Words][] = [
  [
    ['عمل الواجب ولا لأ؟', 'Did they do the homework?'],
    [
      'الواجب بيوصل على واتساب. والمهندس يصحّحه، ويكتب درجة وتعليق قصير.',
      'Homework arrives on WhatsApp. The instructor marks it, with a grade and a short comment.',
    ],
  ],
  [
    ['مستواه وصل لفين؟', 'How far have they come?'],
    [
      'في البكالوريا امتحان على كل درس وعلى كل شابتر، والدرجة تبيّن وصل لفين.',
      'The Baccalaureate has an exam for every lesson and every chapter, and the grade shows the progress.',
    ],
  ],
  [
    ['ولو عندي سؤال؟', 'What if I have a question?'],
    [
      'ابعته للأكاديمية على واتساب. ولو السؤال للمهندس، بيوصله.',
      'Send it to the academy on WhatsApp. If it is for the instructor, it is passed on.',
    ],
  ],
];

/** The parent asks, and the phone beside the robot shows how the answer arrives. */
export function Parents({ page = false }: { page?: boolean }) {
  const { lang, t } = useLanguage(),
    [on, setOn] = useState(0),
    Title = page ? 'h1' : 'h2';
  const [host, phone] = useScene<Phone>(async (el, signal) => {
    const { mountPhone } = await import('../scenes/phone.js');
    signal.throwIfAborted();
    const p = mountPhone(el, { signal });
    p.show(on, lang);
    return p;
  });
  useEffect(() => phone.current?.show(on, lang), [phone, on, lang]);
  return (
    <section id="parents">
      <div className="wrap parents">
        <div className="scene" ref={host} />
        <div>
          <Title>{t('إنت كولي أمر هتتابع إزاي؟', 'How do you follow your child’s progress?')}</Title>
          <p>{t('كله على واتساب، من غير ما تنزّل حاجة.', 'All on WhatsApp, with nothing to install.')}</p>
          <ul className="asks">
            {ASKS.map(([q, a], i) => (
              <li key={i} className={i === on ? 'on' : ''}>
                <button type="button" aria-expanded={i === on} onClick={() => setOn(i)}>
                  {t(...q)}
                </button>
                <div>
                  <p>{t(...a)}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="row">
            <WhatsApp className="btn">{t('اسأل الأكاديمية', 'Ask the academy')}</WhatsApp>
            {!page && (
              <Link className="btn line" viewTransition to="/parents">
                {t('أسئلة أولياء الأمور', 'Questions parents ask')}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
