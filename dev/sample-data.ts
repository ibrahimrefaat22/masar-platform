/** Sample accounts, courses and lessons for local work. Prices, texts and people are invented. */
import { randomUUID } from 'node:crypto';
import { callAs } from './local-db.ts';
import type { localWorker } from './local-worker.ts';
import type { Env } from '../worker/env.ts';
import { sampleImage, samplePdf } from './sample-image.ts';
import { loginToEmail } from '../shared/login.ts';

export const SAMPLE_PASSWORD = 'sample-password-1';
type Pair = [ar: string, en: string];
const course = (
  id: string,
  type: string,
  age: [number, number],
  ar: Pair,
  en: Pair,
  sessions: number,
  stops: Pair[],
) => ({
  id,
  type,
  name_ar: ar[0],
  about_ar: ar[1],
  name_en: en[0],
  about_en: en[1],
  age_from: age[0],
  age_to: age[1],
  sessions,
  price_month: 100,
  price_session: 25,
  published: true,
  stops: stops.map(([a, e]) => ({ ar: a, en: e })),
});
const COURSES = [
  course(
    'scratch',
    'prog',
    [6, 10],
    ['سكراتش', 'يعمل قصص وألعاب ببلوكات بيركّبها، من غير ما يكتب كود.'],
    ['Scratch', 'Makes stories and games by snapping blocks together, with no typing.'],
    12,
    [
      ['أول حركة', 'First move'],
      ['التكرار', 'Loops'],
      ['الأحداث', 'Events'],
      ['النقاط', 'Score'],
      ['لعبة كاملة', 'A full game'],
    ],
  ),
  course(
    'robotics',
    'robot',
    [8, 15],
    ['روبوتكس', 'يركّب روبوت ويبرمجه يتحرك ويحس باللي حواليه.'],
    ['Robotics', 'Builds a robot and programs it to move and sense what is around it.'],
    16,
    [
      ['نركّبه', 'Build it'],
      ['يتحرك', 'Move'],
      ['يحس', 'Sense'],
      ['يقرر', 'Decide'],
      ['يكمّل المتاهة', 'Solve the maze'],
    ],
  ),
  course(
    'web',
    'prog',
    [11, 16],
    ['تصميم مواقع', 'يبني موقع حقيقي ويفتحه من المتصفح.'],
    ['Web', 'Builds a real website and opens it in the browser.'],
    16,
    [
      ['أول صفحة', 'First page'],
      ['الألوان', 'Colors'],
      ['الترتيب', 'Layout'],
      ['الأزرار', 'Buttons'],
      ['موقع كامل', 'A full site'],
    ],
  ),
  course(
    'python',
    'prog',
    [12, 18],
    ['بايثون', 'يكتب كود بجد، من أول المتغيرات لحد برامج كاملة.'],
    ['Python', 'Writes real code, from variables to complete programs.'],
    20,
    [
      ['المتغيرات', 'Variables'],
      ['الشروط', 'Conditions'],
      ['التكرار', 'Loops'],
      ['الدوال', 'Functions'],
      ['برنامج كامل', 'A full program'],
    ],
  ),
  course(
    'ai',
    'prog',
    [14, 18],
    ['ذكاء اصطناعي', 'يدرّب الكمبيوتر على أمثلة لحد ما يتعرّف على اللي قدامه.'],
    ['AI', 'Trains a computer on examples until it recognises what it sees.'],
    16,
    [
      ['البيانات', 'Data'],
      ['الأمثلة', 'Examples'],
      ['التدريب', 'Training'],
      ['الاختبار', 'Testing'],
      ['نموذج شغال', 'A working model'],
    ],
  ),
  course(
    'bac1',
    'bac',
    [15, 16],
    ['بكالوريا: أولى ثانوي', 'منهج البرمجة والذكاء الاصطناعي، درس درس على الترمين.'],
    ['Baccalaureate: first secondary', 'The programming and AI curriculum, lesson by lesson over two terms.'],
    62,
    [
      ['المعلومات وأخلاقياتها', 'Information and its ethics'],
      ['البيانات الشخصية وحقوق الملكية', 'Personal data and property rights'],
      ['أمن المعلومات', 'Information security'],
      ['تطور تكنولوجيا المعلومات', 'How IT developed'],
      ['الاتصال والإنترنت', 'Communication and the internet'],
      ['التمثيل الرقمي', 'Digital representation'],
      ['تكوين الكمبيوتر وبرمجياته', 'Computer hardware and software'],
      ['شبكات الكمبيوتر', 'Computer networks'],
      ['قواعد البيانات', 'Databases'],
      ['تحليل البيانات', 'Data analysis'],
      ['النمذجة والمحاكاة', 'Modeling and simulation'],
      ['الخوارزميات والبرمجة', 'Algorithms and programming'],
      ['الذكاء الاصطناعي التوليدي وصفحات الويب', 'Generative AI and web pages'],
    ],
  ),
  course(
    'bac2',
    'bac',
    [16, 17],
    ['بكالوريا: تانية ثانوي', 'منهج البرمجة والذكاء الاصطناعي، درس درس على الترمين.'],
    [
      'Baccalaureate: second secondary',
      'The programming and AI curriculum, lesson by lesson over two terms.',
    ],
    23,
    [
      ['تكنولوجيا المعلومات والذكاء الاصطناعي', 'IT and AI'],
      ['التشفير وأمان الشبكات', 'Encryption and network security'],
      ['تطبيقات الويب', 'Web applications'],
      ['تصميم المواقع وتقييمها', 'Designing and evaluating websites'],
      ['جمع البيانات وتنقيتها', 'Collecting and cleaning data'],
      ['الإحصاء وتحليل الانحدار', 'Statistics and regression'],
      ['التعلم الآلي والشبكات العصبية', 'Machine learning and neural networks'],
    ],
  ),
];
// slides per lesson, by course and term. Unit numbers continue from one term to the next
const BOOK: Record<string, number[][][]> = {
  bac1: [
    [[8, 8], [10, 9, 8], [8, 8, 7, 7, 7], [18], [8, 8, 11], [6, 9, 7, 8, 6, 7, 9, 9, 8, 8], [9, 6, 9]],
    [
      [9, 7, 8, 8, 7],
      [8, 8, 7],
      [8, 9, 8, 7, 8, 6],
      [9, 8, 8, 6],
      [10, 7, 10, 8, 8],
      [6, 6, 6, 4, 2, 2, 2, 2, 2, 2, 1, 2],
    ],
  ],
  bac2: [
    [
      [13, 10, 11, 11],
      [13, 12, 11],
      [11, 11, 12],
      [14, 15, 13, 13],
    ],
    [
      [9, 10, 7],
      [11, 9, 9],
      [12, 9, 10],
    ],
  ],
};
const WITH_HOMEWORK = ['1-1', '1-2', '3-1', '3-2', '3-3', '4-1'];

type Local = Pick<Awaited<ReturnType<typeof localWorker>>, 'db' | 'supabase' | 'addOwner'> & {
  files: Env['FILES'];
};
/** Without `lessons` the Baccalaureate courses stay empty, ready for real content. */
export async function addSamples(local: Local, lessons = true) {
  const { db, supabase, files } = local;
  await local.addOwner('owner', SAMPLE_PASSWORD, 'مالك تجريبي');
  const { rows } = await db.query<{ id: string }>(`select id from app.staff where role = 'owner'`),
    owner = rows[0]!.id;
  const as = <T = unknown>(fn: string, args: object) =>
    callAs<T>(db, owner, fn, args as Record<string, unknown>);
  const pictures = new Map<number, ArrayBuffer>(),
    pdf = samplePdf('Sample file').buffer as ArrayBuffer;
  const store = (data: ArrayBuffer, type: string) => {
    const id = randomUUID();
    void files.put(`f/${id}`, data, { metadata: { at: Date.now() } });
    return { id, type, size: data.byteLength };
  };
  const picture = (n: number) => {
    if (!pictures.has(n)) {
      const b = sampleImage(n);
      pictures.set(n, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
    }
    return store(pictures.get(n)!, 'image/png');
  };
  const run = (n: number) => Array.from({ length: n }, (_, i) => picture(i + 1));

  for (const [position, c] of COURSES.entries()) {
    await as('save_course', { course: { ...c, position, unit_name: c.id === 'bac1' ? 'chapter' : 'unit' } });
    await as('add_version', { course: c.id, lesson: null, kind: 'preview', files: run(3) });
  }
  if (lessons)
    for (const [id, terms] of Object.entries(BOOK)) {
      let unit = 0;
      for (const [t, units] of terms.entries())
        for (const lessons of units) {
          unit++;
          if (unit === 1) {
            const paper = id === 'bac1' ? 'review' : 'exam',
              row = await as<string>('save_lesson', {
                course: id,
                sort: paper,
                term: 1,
                unit,
                number: 1,
                title_ar: '',
                title_en: '',
                form: paper === 'exam' ? 'https://forms.gle/sample' : '',
              });
            for (const kind of paper === 'exam' ? ['exam', 'exam_answers'] : ['review', 'review_answers'])
              await as('add_version', {
                course: id,
                lesson: row,
                kind,
                files: [store(pdf, 'application/pdf')],
              });
          }
          for (const [i, slides] of lessons.entries()) {
            const lesson = await as<string>('save_lesson', {
              course: id,
              sort: 'lesson',
              term: t + 1,
              unit,
              number: i + 1,
              title_ar: '',
              title_en: '',
              form: '',
            });
            await as('add_version', { course: id, lesson, kind: 'slides', files: run(slides) });
            if (id === 'bac2' && WITH_HOMEWORK.includes(`${unit}-${i + 1}`))
              for (const kind of ['homework', 'homework_answers'])
                await as('add_version', { course: id, lesson, kind, files: [store(pdf, 'application/pdf')] });
          }
        }
    }
  for (const [login, name, role, active, edits] of [
    ['supervisor', 'سوبرفايزر تجريبي', 'supervisor', true, ['bac2']],
    ['instructor', 'مهندس تجريبي', 'instructor', true, []],
    ['stopped', 'حساب موقوف', 'instructor', false, []],
  ] as const)
    await as('save_staff', {
      person: await supabase.addUser(loginToEmail(login), SAMPLE_PASSWORD),
      login,
      name,
      role,
      active,
      edits: [...edits],
    });
}
