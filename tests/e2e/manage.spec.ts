import { expect, test, type Page } from '@playwright/test';
import { SAMPLE_PASSWORD } from '../../dev/sample-data.ts';
import { signIn } from './people.ts';

const picture = async (page: Page, name: string, color: string) => ({ name, mimeType: 'image/png', buffer: Buffer.from((await page.evaluate((c) => { const k = document.createElement('canvas'); k.width = 1920; k.height = 1080; const g = k.getContext('2d')!; g.fillStyle = c; g.fillRect(0, 0, 1920, 1080); return k.toDataURL('image/png').split(',')[1]!; }, color)), 'base64') });
const pdf = { name: 'work.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF\n') };

test('the owner adds a lesson, uploads slides, replaces them and brings the old ones back', async ({ page }) => {
  await signIn(page, 'owner');
  await page.goto('/content?course=bac2&term=1');
  await page.getByRole('button', { name: 'درس أو امتحان جديد' }).click();
  await page.getByLabel('رقم الوحدة أو الشابتر').fill('90');
  await page.getByLabel('رقم الدرس').fill('1');
  await page.getByRole('button', { name: 'ضيفه' }).click();
  await page.getByRole('button', { name: 'السلايدز، درس 90-1، ناقص' }).click();
  const input = page.locator('input[data-kind=slides]');
  await input.setInputFiles([await picture(page, '10.png', '#111111'), await picture(page, '2.png', '#366313')]);
  await expect(page.locator('.thumbs li')).toHaveCount(2);
  await page.getByRole('button', { name: 'ارفع', exact: true }).click();
  await expect(page.locator('.ver li')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'السلايدز، درس 90-1، موجود' })).toBeVisible();
  await input.setInputFiles([await picture(page, '1.png', '#444444')]);
  await page.getByRole('button', { name: 'ارفع', exact: true }).click();
  await expect(page.locator('.ver li').filter({ hasText: 'الحالية' })).toContainText('النسخة 2');
  await page.getByRole('button', { name: 'رجّعها' }).click();
  await expect(page.locator('.ver li').filter({ hasText: 'الحالية' })).toContainText('2 صور');
});

test('a wrong file is refused before it is sent', async ({ page }) => {
  await signIn(page, 'owner');
  await page.goto('/content?course=bac2&term=1');
  await page.getByRole('button', { name: /^السلايدز، درس 1-1،/ }).click();
  await page.locator('input[data-kind=slides]').setInputFiles(pdf);
  await expect(page.getByRole('alert')).toContainText('نوع الملف مش مناسب');
});

test('a supervisor changes only the given courses, and an instructor changes none', async ({ page, browser }) => {
  await signIn(page, 'supervisor');
  await page.goto('/content');
  await expect(page.getByRole('heading', { name: 'المحتوى' })).toBeVisible();
  const mine = await page.evaluate(() => fetch('/api/me').then((r) => r.json()));
  const all = await page.evaluate(() => fetch('/api/library').then((r) => r.json()));
  const other = all.find((c: { id: string }) => !mine.edits.includes(c.id));
  expect(other).toBeTruthy();
  expect(await page.evaluate((c) => fetch('/api/lesson/save', { method: 'POST', body: JSON.stringify({ course: c, term: 1, unit: 80, number: 1, title_ar: '', title_en: '' }) }).then((r) => r.status), other.id)).toBe(403);
  await page.goto('/accounts'); await expect(page).toHaveURL(/\/lessons$/);
  const plain = await (await browser.newContext()).newPage();
  await signIn(plain, 'instructor');
  await expect(plain.getByRole('link', { name: 'المحتوى' })).toHaveCount(0);
  await plain.goto('/content'); await expect(plain).toHaveURL(/\/lessons$/);
  await plain.context().close();
});

test('the owner adds an account, stops it and starts it again', async ({ page, browser }) => {
  await signIn(page, 'owner');
  await page.goto('/accounts');
  await page.getByRole('button', { name: 'حساب جديد' }).click();
  await page.getByLabel('الاسم', { exact: true }).fill('مهندس تجربة');
  await page.getByLabel('رقم الموبايل أو اسم المستخدم').fill('01000000077');
  await page.getByLabel(/^الباسورد/).fill(SAMPLE_PASSWORD);
  await page.getByRole('button', { name: 'ضيف الحساب' }).click();
  const active = page.getByRole('switch', { name: /مهندس تجربة/ });
  await expect(active).toHaveAttribute('aria-checked', 'true');
  const theirs = await (await browser.newContext()).newPage();
  await signIn(theirs, '01000000077');
  await active.click(); await expect(active).toHaveAttribute('aria-checked', 'false');
  await theirs.reload(); await expect(theirs).toHaveURL(/\/sign-in$/);
  await active.click(); await expect(active).toHaveAttribute('aria-checked', 'true');
  await theirs.context().close();
});

test('a hidden course is not on the site, and a course without prices is not published', async ({ page }) => {
  await signIn(page, 'owner');
  await page.goto('/manage-courses');
  await page.getByRole('button', { name: 'كورس جديد' }).click();
  await page.getByLabel(/^كود الكورس/).fill('trial');
  await page.getByLabel('الاسم بالعربي').fill('كورس تجربة');
  await page.getByLabel('الاسم بالإنجليزي').fill('Trial course');
  await page.getByRole('button', { name: 'احفظ الكورس' }).click();
  await expect(page.getByRole('button', { name: 'عدّل كورس تجربة' })).toBeVisible();
  const shown = () => page.evaluate(() => fetch('/api/courses').then((r) => r.json()).then((l) => l.some((c: { id: string }) => c.id === 'trial')));
  expect(await shown()).toBe(false);
  await page.getByLabel('ظاهر في الموقع').check();
  await page.getByRole('button', { name: 'احفظ الكورس' }).click();
  await expect(page.getByRole('alert')).toContainText('ما يتنشرش');
  expect(await shown()).toBe(false);
});

test('management pages fit a 360 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await signIn(page, 'owner');
  for (const path of ['/content', '/manage-courses', '/accounts']) { await page.goto(path); await expect(page.locator('h1')).toBeVisible(); await page.waitForLoadState('networkidle'); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0); }
});

test('a number or code already in use is refused', async ({ page }) => {
  await signIn(page, 'owner');
  await page.goto('/content?course=bac2&term=1');
  await page.getByRole('button', { name: 'درس أو امتحان جديد' }).click();
  await page.getByLabel('رقم الوحدة أو الشابتر').fill('1'); await page.getByLabel('رقم الدرس').fill('1');
  await page.getByRole('button', { name: 'ضيفه' }).click();
  await expect(page.getByRole('alert')).toContainText('موجود في الترم ده');
  await page.goto('/manage-courses');
  await page.getByRole('button', { name: 'كورس جديد' }).click();
  await page.getByLabel(/^كود الكورس/).fill('python'); await page.getByLabel('الاسم بالعربي').fill('أ'); await page.getByLabel('الاسم بالإنجليزي').fill('A');
  await page.getByRole('button', { name: 'احفظ الكورس' }).click();
  await expect(page.getByRole('alert')).toContainText('مستخدم لكورس تاني');
});

test('on a phone the editing panel comes into view under the bar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await signIn(page, 'owner');
  await page.goto('/accounts');
  await page.getByRole('button', { name: 'عدّل سوبرفايزر تجريبي' }).click();
  await expect.poll(() => page.evaluate(() => { const title = document.querySelector('.side h2')!.getBoundingClientRect(), bar = document.querySelector('.abar')!.getBoundingClientRect(); return title.top >= bar.bottom && title.bottom < innerHeight; })).toBe(true);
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
  await expect(page.getByText('امتحان الوحدة 2')).toBeVisible();
  const other = await browser.newPage();
  await signIn(other, 'instructor');
  await other.goto('/lessons?course=bac2&term=1&unit=2');
  await other.getByRole('link', { name: 'امتحان الوحدة 2' }).click();
  await expect(other.getByRole('link', { name: 'افتحه' })).toHaveAttribute('href', 'https://forms.gle/unit2');
  await expect(other.getByRole('button', { name: 'ابدأ الشرح' })).toHaveCount(0);
  await other.close();
});
