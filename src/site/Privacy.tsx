import { useEffect } from 'react';
import { useLanguage, type Words } from '../i18n.tsx';

const PARTS: [Words, Words][] = [
  [
    ['بتتفرج من غير تسجيل', 'You browse without an account'],
    [
      'الموقع مش بيطلب من الزائر اسم ولا رقم ولا إيميل.',
      'The site does not ask a visitor for a name, number or email.',
    ],
  ],
  [
    ['اللي بيتحفظ على جهازك', 'What stays on your device'],
    [
      'اللغة اللي اخترتها. مفيش إعلانات ولا تتبّع. حسابات المهندسين بس بتستخدم ملفات تسجيل الدخول.',
      'The language you chose. There are no ads and no tracking. Only instructor accounts use sign-in cookies.',
    ],
  ],
  [
    ['لما تكلمنا على واتساب', 'When you message us on WhatsApp'],
    [
      'الرسالة بتتبعت من حسابك إنت، فرقمك بيوصل للأكاديمية عشان ترد عليك. واتساب ليه سياسة خصوصية خاصة بيه.',
      'The message is sent from your own account, so the academy sees your number in order to reply. WhatsApp has its own privacy policy.',
    ],
  ],
  [
    ['شركة الاستضافة', 'The hosting company'],
    [
      'زي أي موقع، ممكن تسجّل بيانات تقنية زي عنوان الإنترنت لحماية الموقع.',
      'As with any website, it may record technical data such as the internet address, to protect the site.',
    ],
  ],
  [
    ['صور وأعمال الطلبة', 'Photos and work of students'],
    [
      'مش بننشر اسم طالب أو صورته أو شغله غير بموافقة ولي الأمر.',
      "We publish a student's name, photo or work only with the parent's consent.",
    ],
  ],
];

export function Privacy() {
  const { t } = useLanguage();
  useEffect(() => {
    document.title = t('الخصوصية | أكاديمية مسار', 'Privacy | Masar Academy');
  }, [t]);
  return (
    <div className="app">
      <div className="wrap privacy">
        <h1>{t('الخصوصية', 'Privacy')}</h1>
        {PARTS.map(([title, text]) => (
          <section key={title[0]}>
            <h2>{t(...title)}</h2>
            <p>{t(...text)}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
