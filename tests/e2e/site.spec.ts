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
  await page.locator('.shelf').getByRole('button', { name: 'روبوتكس' }).click();
  await page.locator('.sh.on').getByRole('link', { name: 'صفحة الكورس' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'روبوتكس' })).toBeVisible();
  await expect(page.locator('.facts')).toContainText('سعر الشهر');
  await page.getByRole('button', { name: 'اسأل على واتساب' }).click();
  await expect(page.locator('.bubble')).toContainText('كورس روبوتكس');
  expect(seen).toEqual([]);
});

for (const path of ['/', '/courses/bac2', '/privacy']) test(`no sideways scroll at 360 px in both languages: ${path}`, async ({ page }) => {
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
  await page.evaluate(() => scrollTo({ top: innerHeight, behavior: 'instant' }));
  await page.reload();
  await page.locator('.pin canvas').waitFor();
  await page.waitForTimeout(1500);
  await expect(page.locator('body')).not.toHaveClass(/flat/);
  await page.goto('/courses/python'); await page.goto('/#courses');
  await page.locator('.scene canvas').waitFor();
  await expect(page.locator('body')).not.toHaveClass(/flat/);
  expect(seen).toEqual([]);
});

test('each station leads to its course, and the road is one screen that moves with its buttons', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('.pin canvas').waitFor();
  await page.locator('.stops').getByRole('button', { name: 'بكالوريا' }).click();
  await page.getByRole('link', { name: 'شوف كورسات البكالوريا' }).click();
  await expect(page.locator('#types [aria-pressed=true]')).toHaveText('بكالوريا');
  await expect(page.locator('.sh:not(.off)')).toHaveCount(2);
  await page.locator('.stops').getByRole('button', { name: 'بايثون' }).click();
  await page.getByRole('link', { name: 'شوف كورس بايثون' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'بايثون' })).toBeVisible();
  await page.goto('/');
  await page.getByRole('button', { name: 'ابدأ الطريق' }).click();
  await expect(page.locator('.halts [aria-current=true]')).toHaveText('سكراتش');
  await page.getByRole('button', { name: 'المحطة اللي بعدها' }).click();
  await expect(page.locator('.halts [aria-current=true]')).toHaveText('تصميم مواقع');
  await page.getByRole('button', { name: 'المحطة اللي قبلها' }).click();
  await expect(page.locator('.halts [aria-current=true]')).toHaveText('سكراتش');
  expect(await page.evaluate(() => document.querySelector<HTMLElement>('#trip')!.offsetHeight / innerHeight)).toBe(1);
});

test('the menu on a phone leads to every part, also from a course page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const seen = problems(page);
  await page.goto('/courses/python');
  await page.getByRole('button', { name: 'المنيو' }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'السيشن' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'السيشن بتمشي إزاي؟' })).toBeInViewport();
  await page.locator('.steps').getByRole('button', { name: 'واجب بعد السيشن' }).click();
  await expect(page.locator('.steps [aria-current=step]')).toContainText('واجب');
  await page.locator('.float').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(seen).toEqual([]);
});

test('sections without real content are not shown, and answers open', async ({ page }) => {
  await page.goto('/#faq');
  await expect(page.locator('#team, #proof')).toHaveCount(0);
  const first = page.locator('#faq details').first();
  await first.locator('summary').click();
  await expect(first.locator('p')).toBeVisible();
  await page.getByRole('link', { name: 'الخصوصية' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'الخصوصية' })).toBeInViewport();
});

test('the page opens on the name of the academy, and one gesture or key goes to the road', async ({ page }) => {
  test.slow();
  const seen = problems(page), top = () => page.evaluate(() => Math.round(scrollY / innerHeight * 100) / 100);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'بيستخدم التكنولوجيا؟ خلّيه يعملها.' })).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('h1')).toHaveCount(1);
  await page.locator('#open canvas').waitFor();
  await expect(page.locator('#open.told')).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press('ArrowDown'); await expect.poll(top, { timeout: 15_000 }).toBe(1);
  await page.keyboard.press('ArrowUp'); await expect.poll(top, { timeout: 15_000 }).toBe(0);
  await page.mouse.move(600, 400); await page.mouse.wheel(0, 300); await expect.poll(top, { timeout: 15_000 }).toBe(1);
  await expect(page.getByRole('heading', { name: 'من أول بلوك لحد البكالوريا' })).toBeVisible({ timeout: 15_000 });
  expect(seen).toEqual([]);
});

test('with a finger, a short swipe goes to the road, and the button and the menu reach their part', async ({ browser }) => {
  test.slow();
  const page = await (await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true })).newPage(), at = (part: string) => page.evaluate((s) => Math.abs(Math.round(document.querySelector(s)!.getBoundingClientRect().top)), part);
  await page.goto('/');
  await expect(page.locator('#open.told')).toBeVisible({ timeout: 15_000 });
  await page.getByRole('link', { name: 'شوف الكورس المناسب' }).tap();
  await expect.poll(() => at('#courses'), { timeout: 15_000 }).toBeLessThan(120);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.getByRole('button', { name: 'المنيو' }).tap();
  await page.getByRole('dialog').getByRole('link', { name: 'لولي الأمر' }).tap();
  await expect.poll(() => at('#parents'), { timeout: 15_000 }).toBeLessThan(120);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  const finger = await page.context().newCDPSession(page);
  await finger.send('Input.synthesizeScrollGesture', { x: 200, y: 600, yDistance: -120, gestureSourceType: 'touch' });
  await expect.poll(() => at('#trip'), { timeout: 15_000 }).toBeLessThan(3);
  await page.context().close();
});

test('a visitor turns the free slides of each grade', async ({ page }) => {
  const seen = problems(page);
  await page.goto('/#inside');
  const part = page.locator('#inside'), front = part.locator('.deck .p0');
  await expect(front).toHaveAttribute('alt', /سلايد 1 /);
  await part.getByRole('button', { name: 'السلايد اللي بعده' }).click();
  await expect(part.getByText('سلايد 2 من 3')).toBeVisible();
  await expect(front).toHaveAttribute('alt', /سلايد 2 /);
  await part.getByRole('button', { name: 'السلايد اللي قبله' }).click();
  await part.getByRole('button', { name: 'السلايد اللي قبله' }).click();
  await expect(part.getByText('سلايد 3 من 3')).toBeVisible();
  await part.getByRole('button', { name: 'تانية ثانوي' }).click();
  await expect(part.getByText('سلايد 1 من 3')).toBeVisible();
  await part.getByRole('button', { name: 'كبّرها' }).click();
  await expect(page.getByRole('dialog').locator('img')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await part.getByRole('link', { name: 'صفحة الكورس' }).click();
  await expect(page).toHaveURL(/courses\/bac2$/);
  expect(seen).toEqual([]);
});

test('a parent asks, and one answer is open at a time', async ({ page }) => {
  const seen = problems(page);
  await page.goto('/#parents');
  const asks = page.locator('.asks');
  await expect(asks.getByText('ويكتب درجة وتعليق قصير')).toBeVisible();
  await asks.getByRole('button', { name: 'ولو عندي سؤال؟' }).click();
  await expect(asks.getByText('ابعته للأكاديمية على واتساب')).toBeVisible();
  await expect(asks.getByText('ويكتب درجة وتعليق قصير')).toBeHidden();
  await expect(asks.locator('[aria-expanded=true]')).toHaveCount(1);
  expect(seen).toEqual([]);
});
