import { expect, test, type Page } from '@playwright/test';

const problems = (page: Page) => { const list: string[] = []; page.on('pageerror', (e) => list.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') list.push(m.text()); }); return list; };
const widest = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const flat = (page: Page) => page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });

test('a visitor on a phone gets from the home page to a WhatsApp message', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const seen = problems(page);
  await page.goto('/');
  await page.getByRole('link', { name: 'شوف الكورس المناسب' }).click();
  await page.locator('#ager').fill('8');
  await expect(page.locator('#fitn')).toHaveText('المناسب: سكراتش، روبوتكس');
  await expect(page.locator('.sh:not(.off)')).toHaveCount(2);
  await page.getByRole('button', { name: 'روبوتكس' }).last().click();
  await page.locator('.sh.on').getByRole('link', { name: 'صفحة الكورس' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'روبوتكس' })).toBeVisible();
  await expect(page.locator('.facts')).toContainText('سعر الشهر');
  await page.getByRole('button', { name: 'اسأل على واتساب' }).click();
  await expect(page.locator('.bubble')).toContainText('كورس روبوتكس');
  expect(seen).toEqual([]);
});

for (const path of ['/', '/courses/bac2']) test(`no sideways scroll at 360 px in both languages: ${path}`, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(path);
  await expect(page.locator('h1')).toBeVisible();
  expect(await widest(page)).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByRole('button', { name: 'عربي' })).toBeVisible();
  expect(await widest(page)).toBeLessThanOrEqual(0);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('without 3D the words, the courses and WhatsApp still work', async ({ page }) => {
  await flat(page);
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/flat/);
  await expect(page.getByRole('heading', { name: 'بايثون' }).first()).toBeVisible();
  await expect(page.locator('#play')).toBeHidden();
  await page.locator('header').getByRole('button', { name: 'واتساب' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('reduced motion shows the station at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('.pin canvas').waitFor();
  await page.getByRole('button', { name: 'بكالوريا', exact: true }).first().click();
  await expect(page.locator('.say.s6')).toBeVisible({ timeout: 3000 });
});

test('the visitor programs the robot', async ({ page }) => {
  test.slow(); // GitHub draws 3D without a graphics card
  await page.goto('/#play');
  await page.locator('.board canvas').waitFor();
  await page.locator('.add').getByRole('button', { name: 'قدّام' }).click();
  await page.getByRole('button', { name: 'شغّل' }).click();
  await expect(page.locator('#msg')).toHaveText('وصل! إنت لسه كاتب أول برنامج.', { timeout: 60_000 });
});

test('preview pictures are open and an unknown course says so', async ({ page }) => {
  await page.goto('/courses/python');
  const picture = page.locator('.strip img').first();
  await picture.scrollIntoViewIfNeeded();
  await expect.poll(() => picture.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1920);
  await page.goto('/courses/nothing');
  await expect(page.getByRole('heading', { name: 'الكورس ده مش موجود' })).toBeVisible();
  await page.getByRole('link', { name: 'شوف الكورسات' }).click();
  await expect(page.locator('#courses')).toBeInViewport();
});

test('the 3D starts when the page opens part of the way down', async ({ page }) => {
  test.slow();
  const seen = problems(page);
  await page.goto('/');
  await page.locator('.pin canvas').waitFor();
  await page.evaluate(() => scrollTo({ top: innerHeight * 3, behavior: 'instant' }));
  await page.reload();
  await page.locator('.pin canvas').waitFor();
  await page.waitForTimeout(1500);
  await expect(page.locator('body')).not.toHaveClass(/flat/);
  await page.goto('/courses/python'); await page.goto('/#courses');
  await page.locator('.scene canvas').waitFor();
  await expect(page.locator('body')).not.toHaveClass(/flat/);
  expect(seen).toEqual([]);
});
