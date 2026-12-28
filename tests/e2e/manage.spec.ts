import { expect, test, type Page } from '@playwright/test';
import { SAMPLE_PASSWORD } from '../../dev/sample-data.ts';
import { signIn } from './people.ts';

const picture = async (page: Page, name: string, color: string) => ({
  name,
  mimeType: 'image/png',
  buffer: Buffer.from(
    await page.evaluate((c) => {
      const k = document.createElement('canvas');
      k.width = 1920;
      k.height = 1080;
      const g = k.getContext('2d')!;
      g.fillStyle = c;
      g.fillRect(0, 0, 1920, 1080);
      return k.toDataURL('image/png').split(',')[1]!;
    }, color),
    'base64',
  ),
});
const pdf = { name: 'work.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF\n') };

test('the owner adds a lesson, uploads slides, replaces them and brings the old ones back', async ({
  page,
}) => {
  await signIn(page, 'owner');
  await page.goto('/content?course=bac2&term=1');
  await page.getByRole('button', { name: 'درس أو امتحان جديد' }).click();
  await page.getByLabel('رقم الوحدة أو الشابتر').fill('90');
  await page.getByLabel('رقم الدرس').fill('1');
  await page.getByRole('button', { name: 'ضيفه' }).click();
  // the folder of the new lesson opens by itself
  await expect(
    page.getByRole('dialog', { name: 'درس 90-1' }).getByRole('button', { name: 'السلايدز، ناقص' }),
  ).toBeVisible();
  const input = page.locator('input[data-kind=slides]');
  await input.setInputFiles([
    await picture(page, '10.png', '#111111'),
    await picture(page, '2.png', '#366313'),
  ]);
  await expect(page.locator('.check .thumbs li')).toHaveCount(2);
  await page.getByRole('button', { name: 'ارفع', exact: true }).click();
  await expect(page.locator('.ver li')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'السلايدز، موجود' })).toBeVisible();
  await input.setInputFiles([await picture(page, '1.png', '#444444')]);
  await page.getByRole('button', { name: 'ارفع', exact: true }).click();
  await expect(page.locator('.ver li').filter({ hasText: 'الحالية' })).toContainText('النسخة 2');
  await page.getByRole('button', { name: 'رجّعها' }).click();
  await expect(page.locator('.ver li').filter({ hasText: 'الحالية' })).toContainText('2 صور');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /^درس 90-1/ })).toContainText(
    'ناقص: واجب الطالب، الامتحان، لينك الأونلاين',
  );
});

type Lib = {
  id: string;
  lessons: {
    id: string;
    sort: string;
    term: number;
    unit: number;
    number: number;
    form: string;
    files: Record<string, number>;
  }[];
}[];
const lessonIn = (page: Page, sort: string, unit: number, number: number) =>
  page
    .evaluate(() => fetch('/api/library').then((r) => r.json()))
    .then((l: Lib) =>
      l
        .find((c) => c.id === 'bac2')!
        .lessons.find((x) => x.sort === sort && x.term === 1 && x.unit === unit && x.number === number),
    );

test('many files go up together, each to its place', async ({ page }) => {
  await signIn(page, 'owner');
  await page.goto('/content?course=bac2&term=1&unit=3');
  await expect(page.getByRole('button', { name: /^درس 3-3/ })).toBeVisible();
  expect(await lessonIn(page, 'exam', 4, 1)).toBeUndefined();
  await page
    .locator('input[data-many]')
    .setInputFiles(
      [
        'Sec2_T1_U3_L3-3_Online_Exam_Teacher_Key.pdf',
        'Sec2_T1_U4_Full_Unit_Offline_Exam_Student.pdf',
        'Masar_3-3_One_Student_Homework.pdf',
        'Masar_3-3_Two_Student_Homework.pdf',
        'notes.pdf',
        'slide.png',
      ].map((name) => ({ ...pdf, name, mimeType: name.endsWith('png') ? 'image/png' : pdf.mimeType })),
    );
  const sheet = page.getByRole('dialog', { name: 'كل ملف رايح فين' }),
    row = (name: string) => sheet.getByRole('listitem').filter({ hasText: name });
  await expect(row('Online_Exam')).toContainText('إجابة الأونلاين، درس 3-3');
  await expect(row('Full_Unit')).toContainText('الامتحان، امتحان الوحدة 4');
  await expect(row('_One_')).toContainText('ملفين لنفس المكان');
  await expect(row('slide.png')).toContainText('جوه الدرس');
  await expect(sheet.getByRole('button', { name: 'ارفع 2 ملف' })).toBeEnabled();
  await sheet.getByRole('button', { name: 'شيل Masar_3-3_Two_Student_Homework.pdf' }).click();
  await expect(row('_One_')).not.toContainText('ملفين');
  await row('notes.pdf').getByLabel('درس notes.pdf').selectOption({ label: 'درس 3-3' });
  await row('notes.pdf').getByLabel('نوع notes.pdf').selectOption({ label: 'إجابة الواجب' });
  await expect(row('notes.pdf')).toContainText('إجابة الواجب، درس 3-3');
  await sheet.getByRole('button', { name: 'ارفع 4 ملفات' }).click();
  await expect(row('notes.pdf')).toContainText('اترفع');
  await expect(row('Full_Unit')).toContainText('اترفع');
  await expect(sheet.getByRole('button', { name: /^ارفع/ })).toBeDisabled();
  expect((await lessonIn(page, 'lesson', 3, 3))!.files).toMatchObject({
    online_exam_answers: 1,
    homework: 1,
    homework_answers: 1,
  });
  expect((await lessonIn(page, 'exam', 4, 1))!.files).toMatchObject({ exam: 1 });
});

test('files can be dropped anywhere on the page', async ({ page }) => {
  await signIn(page, 'owner');
  await page.goto('/content?course=bac2&term=1&unit=3');
  await expect(page.getByRole('button', { name: /^درس 3-1/ })).toBeVisible();
  const data = await page.evaluateHandle(() => {
    const d = new DataTransfer();
    d.items.add(
      new File(['%PDF-1.4'], 'Sec2_T1_U3_L3-1_Offline_Exam_Teacher_Key.pdf', { type: 'application/pdf' }),
    );
    return d;
  });
  await page.dispatchEvent('h1', 'dragover', { dataTransfer: data });
  await expect(page.locator('.tray')).toHaveClass(/over/);
  await page.dispatchEvent('h1', 'drop', { dataTransfer: data });
  await expect(page.getByRole('dialog').getByRole('listitem')).toContainText('إجابة الامتحان، درس 3-1');
});

test('the online links of a unit are written together', async ({ page }) => {
  await signIn(page, 'owner');
  await page.goto('/content?course=bac2&term=1&unit=3');
  await page.getByRole('button', { name: 'لينكات وحدة 3' }).click();
  await page.getByLabel(/^درس 3-1/).fill('https://forms.gle/three1');
  await page.getByLabel(/^درس 3-2/).fill('https://example.com/x');
  await page.getByRole('button', { name: 'احفظ اللينكات' }).click();
  await expect(page.getByRole('alert')).toContainText('Google Form');
  await page.getByLabel(/^درس 3-2/).fill('');
  await page.getByRole('button', { name: 'احفظ اللينكات' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect((await lessonIn(page, 'lesson', 3, 1))!.form).toBe('https://forms.gle/three1');
});

test('a wrong file is refused before it is sent', async ({ page }) => {
  await signIn(page, 'owner');
  await page.goto('/content?course=bac2&term=1');
  await page.getByRole('button', { name: /^درس 1-1/ }).click();
  await page.getByRole('button', { name: /^السلايدز،/ }).click();
  await page.locator('input[data-kind=slides]').setInputFiles(pdf);
  await expect(page.getByRole('alert')).toContainText('نوع الملف مش مناسب');
});

test('a supervisor changes only the given courses, and an instructor changes none', async ({
  page,
  browser,
}) => {
  await signIn(page, 'supervisor');
  await page.goto('/content');
  await expect(page.getByRole('heading', { name: 'المحتوى' })).toBeVisible();
  const mine = await page.evaluate(() => fetch('/api/me').then((r) => r.json()));
  const all = await page.evaluate(() => fetch('/api/library').then((r) => r.json()));
  const other = all.find((c: { id: string }) => !mine.edits.includes(c.id));
  expect(other).toBeTruthy();
  expect(
    await page.evaluate(
      (c) =>
        fetch('/api/lesson/save', {
          method: 'POST',
          body: JSON.stringify({ course: c, term: 1, unit: 80, number: 1, title_ar: '', title_en: '' }),
        }).then((r) => r.status),
      other.id,
    ),
  ).toBe(403);
  await page.goto('/accounts');
  await expect(page).toHaveURL(/\/lessons$/);
  const plain = await (await browser.newContext()).newPage();
  await signIn(plain, 'instructor');
  await expect(plain.getByRole('link', { name: 'المحتوى' })).toHaveCount(0);
  await plain.goto('/content');
  await expect(plain).toHaveURL(/\/lessons$/);
  await plain.context().close();
});

test('the owner adds an account, stops it and starts it again', async ({ page, browser }) => {
  await signIn(page, 'owner');
  await page.goto('/accounts');
  await page.getByRole('button', { name: 'حساب جديد' }).click();
  await page.getByLabel('الاسم', { exact: true }).fill('مهندس تجربة');
  await page.getByLabel('رقم الموبايل أو اسم المستخدم').fill('01000000077');
  await page.getByRole('button', { name: 'اقترح واحد' }).click();
  await expect(page.getByLabel(/^الباسورد/)).toHaveValue(/^[a-z2-9]{4}(-[a-z2-9]{4}){2}$/);
  await page.getByLabel(/^الباسورد/).fill(SAMPLE_PASSWORD);
  await page.getByRole('button', { name: 'ضيف الحساب' }).click();
  const ready = page.getByRole('dialog', { name: 'حساب جديد' });
  await expect(ready.locator('dl')).toContainText('01000000077');
  await expect(ready.locator('dl')).toContainText(SAMPLE_PASSWORD);
  await ready.getByRole('button', { name: 'تمام' }).click();
  await expect(ready).toHaveCount(0);
  const active = page.getByRole('switch', { name: /مهندس تجربة/ });
  await expect(active).toHaveAttribute('aria-checked', 'true');
  const theirs = await (await browser.newContext()).newPage();
  await signIn(theirs, '01000000077');
  await active.click();
  await expect(active).toHaveAttribute('aria-checked', 'false');
  await theirs.reload();
  await expect(theirs).toHaveURL(/\/sign-in$/);
  await active.click();
  await expect(active).toHaveAttribute('aria-checked', 'true');
  await theirs.context().close();
});

const onSite = (page: Page) =>
  page.evaluate(() =>
    fetch('/api/courses')
      .then((r) => r.json())
      .then((l) => l.map((c: { id: string }) => c.id) as string[]),
  );

test('a new course is hidden until its ages and prices are written, then visitors see what was typed', async ({
  page,
}) => {
  await signIn(page, 'owner');
  await page.goto('/manage-courses');
  await page.getByRole('link', { name: 'كورس جديد' }).click();
  await expect(page.getByRole('button', { name: 'احفظ الكورس' })).toBeDisabled();
  await page.getByLabel('الاسم بالإنجليزي').fill('Trial Course 2');
  await expect(page.getByLabel('لينك الصفحة')).toHaveValue('trial-course-2');
  await page.getByRole('button', { name: 'احفظ الكورس' }).click();
  await expect(page.getByRole('alert')).toContainText('بالعربي');
  await expect(page.getByLabel('الاسم بالعربي')).toBeFocused();
  await page.getByLabel('الاسم بالعربي').fill('كورس تجربة');
  await page.getByRole('button', { name: 'احفظ الكورس' }).click();
  await expect(page).toHaveURL(/course=trial-course-2/);
  await expect(page.getByText('كله محفوظ')).toBeVisible();
  expect(await onSite(page)).not.toContain('trial-course-2');
  await page.getByLabel('ظاهر في الموقع').check();
  await page.getByRole('button', { name: 'احفظ الكورس' }).click();
  await expect(page.getByRole('alert')).toContainText('سعر الشهر');
  await expect(page.getByLabel('من سن')).toBeFocused();
  expect(await onSite(page)).not.toContain('trial-course-2');
  for (const [label, value] of [
    ['من سن', '٩'],
    ['لحد سن', '12'],
    ['سعر الشهر بالجنيه', '100.5'],
    ['سعر السيشن بالجنيه', '25'],
  ] as const)
    await page.getByLabel(label).fill(value);
  // what follows a point is dropped, not joined to the number
  await expect(page.getByLabel('سعر الشهر بالجنيه')).toHaveValue('100');
  await page.getByRole('button', { name: 'خطوة كمان' }).click();
  await page.getByLabel('الخطوة 1 بالعربي').fill('البداية');
  await page.getByRole('button', { name: 'احفظ الكورس' }).click();
  await expect(page.getByRole('alert')).toContainText('باللغتين');
  await page.getByLabel('الخطوة 1 بالإنجليزي').fill('The start');
  await page.getByRole('button', { name: 'احفظ الكورس' }).click();
  await expect(page.getByText('كله محفوظ')).toBeVisible();
  await page.goto('/courses/trial-course-2');
  await expect(page.locator('h1')).toHaveText('كورس تجربة');
  await expect(page.getByText('9 لـ 12')).toBeVisible();
  await expect(page.getByText('البداية')).toBeVisible();
});

test('the owner shows and hides a course with its switch, and changes the order', async ({ page }) => {
  // two courses of its own, because the other tests read the same site at the same time
  const names = ['الأول', 'التاني'],
    mine = async () =>
      (
        await page.evaluate(() =>
          fetch('/api/owner/courses')
            .then((r) => r.json())
            .then((l) => l.map((c: { id: string }) => c.id) as string[]),
        )
      ).filter((id) => id.startsWith('order-'));
  await signIn(page, 'owner');
  await page.evaluate(async (names) => {
    for (const [i, name] of names.entries())
      await fetch('/api/owner/courses', {
        method: 'POST',
        body: JSON.stringify({
          id: `order-${i}`,
          type: 'prog',
          name_ar: name,
          name_en: `Order ${i}`,
          stops: [],
          age_from: 24,
          age_to: 25,
          price_month: 100,
          price_session: i ? null : 25,
          position: 90 + i,
        }),
      });
  }, names);
  await page.goto('/manage-courses');
  const shown = page.getByRole('switch', { name: 'الأول ظاهر في الموقع' }),
    shop = (name: string) => page.locator('.shop', { hasText: name });
  await shown.click();
  await expect(shown).toHaveAttribute('aria-checked', 'true');
  await expect(shown).toBeEnabled();
  expect(await onSite(page)).toContain('order-0');
  await shown.click();
  await expect(shown).toHaveAttribute('aria-checked', 'false');
  await expect(shown).toBeEnabled();
  expect(await onSite(page)).not.toContain('order-0');
  await expect(page.getByRole('switch', { name: 'التاني ظاهر في الموقع' })).toBeDisabled();
  await expect(shop('التاني')).toContainText('ناقص: سعر السيشن');
  await page.getByRole('button', { name: 'أخّر الأول' }).click();
  await expect.poll(mine).toEqual(['order-1', 'order-0']);
  await expect(page.getByRole('button', { name: 'قدّم الأول' })).toBeEnabled();
  await page.setViewportSize({ width: 1280, height: 2000 }); // both on screen: a page that scrolls under a held mouse starts dragging something else
  await shop('الأول').dragTo(shop('التاني'));
  await expect.poll(mine).toEqual(['order-0', 'order-1']);
});

test('leaving a course with unsaved words asks first', async ({ page }) => {
  await signIn(page, 'owner');
  await page.goto('/manage-courses?course=ai');
  await page.getByLabel('الوصف بالعربي').fill('كلام جديد');
  await page.getByRole('link', { name: 'كل الكورسات' }).click();
  await page.getByRole('button', { name: 'كمّل تعديل' }).click();
  await expect(page.getByLabel('الوصف بالعربي')).toHaveValue('كلام جديد');
  await page.getByRole('link', { name: 'كل الكورسات' }).click();
  await page.getByRole('button', { name: 'اخرج من غير حفظ' }).click();
  await expect(page.getByRole('link', { name: 'عدّل ذكاء اصطناعي' })).toBeVisible();
  await page.goto('/manage-courses?course=ai');
  await expect(page.getByLabel('الوصف بالعربي')).not.toHaveValue('كلام جديد');
  await page.getByLabel('الوصف بالعربي').fill('كلام جديد');
  await page.getByRole('button', { name: 'خروج' }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
});

test('management pages fit a 360 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await signIn(page, 'owner');
  for (const path of [
    '/content',
    '/manage-courses',
    '/manage-courses?course=bac2',
    '/manage-courses?new',
    '/accounts',
  ]) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      path,
    ).toBeLessThanOrEqual(0);
  }
});

test('a number or code already in use is refused', async ({ page }) => {
  await signIn(page, 'owner');
  await page.goto('/content?course=bac2&term=1');
  await page.getByRole('button', { name: 'درس أو امتحان جديد' }).click();
  await page.getByLabel('رقم الوحدة أو الشابتر').fill('1');
  await page.getByLabel('رقم الدرس').fill('1');
  await page.getByRole('button', { name: 'ضيفه' }).click();
  await expect(page.getByRole('alert')).toContainText('موجود في الترم ده');
  await page.goto('/manage-courses');
  await page.getByRole('link', { name: 'كورس جديد' }).click();
  await page.getByLabel('الاسم بالعربي').fill('أ');
  await page.getByLabel('الاسم بالإنجليزي').fill('Python');
  await page.getByRole('button', { name: 'احفظ الكورس' }).click();
  await expect(page.getByRole('alert')).toContainText('مستخدم لكورس تاني');
});

test('a supervisor gets the courses the owner ticks, and the owner cannot stop or demote their own account', async ({
  page,
}) => {
  await signIn(page, 'owner');
  await page.goto('/accounts');
  await page.getByRole('button', { name: 'حساب جديد' }).click();
  await page.getByLabel('الاسم', { exact: true }).fill('مراجع تجربة');
  await page.getByLabel('رقم الموبايل أو اسم المستخدم').fill('reviewer.test');
  await page.getByRole('radio', { name: /سوبرفايزر/ }).check();
  await page.getByLabel('بايثون').check();
  await page.getByLabel(/^الباسورد/).fill('short');
  await page.getByRole('button', { name: 'ضيف الحساب' }).click();
  await expect(page.getByLabel(/^الباسورد/)).toBeVisible(); // still in the form
  await page.getByLabel(/^الباسورد/).fill(SAMPLE_PASSWORD);
  await page.getByRole('button', { name: 'ضيف الحساب' }).click();
  await page.getByRole('button', { name: 'تمام' }).click();
  await expect(page.locator('.rack li', { hasText: 'مراجع تجربة' })).toContainText('يعدّل: بايثون');
  await page.getByRole('button', { name: 'عدّل مراجع تجربة' }).click();
  await page.getByRole('radio', { name: /مهندس/ }).first().check();
  await expect(page.getByLabel('بايثون')).toHaveCount(0);
  await page.getByRole('button', { name: 'احفظ', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.rack li', { hasText: 'مراجع تجربة' })).not.toContainText('يعدّل');
  const mine = page.locator('.rack li', { hasText: 'حسابك' });
  await expect(mine.getByRole('switch')).toHaveCount(0);
  await mine.getByRole('button').click();
  await expect(page.getByLabel('الاسم', { exact: true })).toBeVisible();
  await expect(page.getByRole('radio')).toHaveCount(0);
});

test('a unit exam with its online form reaches the instructor', async ({ page, browser }) => {
  await signIn(page, 'supervisor');
  await page.goto('/content?course=bac2&term=1');
  await page.getByRole('button', { name: 'درس أو امتحان جديد' }).click();
  await page.getByLabel('النوع').selectOption('exam');
  await page.getByLabel('رقم الوحدة').fill('2');
  await page.getByLabel(/لينك الامتحان الأونلاين/).fill('https://example.com/form');
  await page.getByRole('button', { name: 'ضيفه' }).click();
  await expect(page.getByRole('alert')).toContainText('Google Form');
  await page.getByLabel(/لينك الامتحان الأونلاين/).fill('https://forms.gle/unit2');
  await page.getByRole('button', { name: 'ضيفه' }).click();
  await expect(page.getByRole('dialog', { name: 'امتحان الوحدة 2' })).toBeVisible();
  const other = await browser.newPage();
  await signIn(other, 'instructor');
  await other.goto('/lessons?course=bac2&term=1&unit=2');
  await other.getByRole('link', { name: 'امتحان الوحدة 2' }).click();
  await expect(other.getByRole('link', { name: 'افتحه' })).toHaveAttribute('href', 'https://forms.gle/unit2');
  await expect(other.getByRole('button', { name: 'ابدأ الشرح' })).toHaveCount(0);
  await other.close();
});

test('when the session ends, an unsaved course waits until the owner signs in again', async ({ page }) => {
  await signIn(page, 'owner');
  await page.goto('/manage-courses?course=ai');
  await page.getByLabel('الوصف بالعربي').fill('كلام لسه ماتحفظش');
  await page.route('**/api/owner/courses', (route) =>
    route.fulfill({ status: 401, json: { error: 'sign_in_required' } }),
  );
  await page.getByRole('button', { name: 'احفظ الكورس' }).click();
  await expect(page.getByText('الجلسة انتهت.')).toBeVisible();
  await page.unroute('**/api/owner/courses');
  await page.getByLabel('رقم الموبايل أو اسم المستخدم').fill('owner');
  await page.getByLabel('الباسورد').fill(SAMPLE_PASSWORD);
  await page.getByRole('button', { name: 'ادخل' }).click();
  await expect(page).toHaveURL(/\/manage-courses\?course=ai$/);
  await expect(page.getByLabel('الوصف بالعربي')).toHaveValue('كلام لسه ماتحفظش');
  await expect(page.getByText('فيه تعديلات لسه ماتحفظتش')).toBeVisible();
});

test('a press beside the account form does not lose what was typed', async ({ page }) => {
  await signIn(page, 'owner');
  await page.goto('/accounts');
  await page.getByRole('button', { name: 'حساب جديد' }).click();
  await page.getByLabel('الاسم', { exact: true }).fill('اسم للتجربة');
  await page.mouse.click(5, 300);
  await expect(page.getByLabel('الاسم', { exact: true })).toHaveValue('اسم للتجربة');
});

test('chosen pictures stay while another part of the lesson is open, and too many are refused by name', async ({
  page,
}) => {
  await signIn(page, 'owner');
  await page.goto('/content?course=bac2&term=1&unit=3');
  await page
    .getByRole('button', { name: /درس 3-1/ })
    .first()
    .click();
  const folder = page.getByRole('dialog');
  await folder.getByRole('button', { name: /^السلايدز/ }).click();
  await page
    .locator('input[data-kind=slides]')
    .setInputFiles([await picture(page, '1.png', '#111111'), await picture(page, '2.png', '#366313')]);
  await expect(folder.getByRole('heading', { name: 'راجع قبل ما ترفع' })).toBeVisible();
  await folder.getByRole('button', { name: /^واجب الطالب/ }).click();
  await expect(folder.getByRole('heading', { name: 'راجع قبل ما ترفع' })).toBeHidden();
  await folder.getByRole('button', { name: /^السلايدز/ }).click();
  await expect(folder.getByRole('heading', { name: 'راجع قبل ما ترفع' })).toBeVisible();
  await folder.getByRole('button', { name: 'إلغاء' }).click();
  await page.locator('input[data-kind=slides]').setInputFiles(
    Array.from({ length: 81 }, (_, i) => ({
      name: `${i}.png`,
      mimeType: 'image/png',
      buffer: Buffer.from('x'),
    })),
  );
  await expect(folder.getByRole('alert')).toContainText('80 صورة');
});
