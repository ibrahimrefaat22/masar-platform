import { expect, test, type Page } from '@playwright/test';

const problems = (page: Page) => {
  const list: string[] = [];
  page.on('pageerror', (e) => list.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') list.push(m.text());
  });
  return list;
};
const widest = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const flat = (page: Page) =>
  page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });

test('a visitor on a phone gets from the home page to a WhatsApp message', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const seen = problems(page);
  await page.goto('/');
  await page.getByRole('link', { name: 'شوف الكورس المناسب' }).click();
  await expect(page).toHaveURL(/\/courses$/);
  await page.locator('#ager').fill('8');
  await expect(page.locator('#fitn')).toHaveText('المناسب: سكراتش، روبوتكس');
  await expect(page.locator('.sh:not(.off)')).toHaveCount(2);
  await page.locator('.shelf').getByRole('button', { name: 'روبوتكس' }).click();
  await page.locator('.sh.on').getByRole('link', { name: 'صفحة الكورس' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'روبوتكس' })).toBeVisible();
  await expect(page.locator('.facts')).toContainText('سعر الشهر');
  await page.locator('.cv').getByRole('button', { name: 'اسأل على واتساب' }).click();
  await expect(page.locator('.bubble')).toContainText('كورس روبوتكس');
  expect(seen).toEqual([]);
});

for (const path of [
  '/',
  '/about',
  '/courses',
  '/courses/bac2',
  '/courses/scratch',
  '/baccalaureate',
  '/parents',
  '/faq',
  '/contact',
  '/privacy',
])
  test(`no sideways scroll at 360 px in both languages: ${path}`, async ({ page }) => {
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
  await expect(page.getByRole('button', { name: 'ابدأ الطريق' })).toBeHidden();
  await page.locator('header').getByRole('button', { name: 'واتساب' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#play')).toBeHidden();
  await page.goto('/courses');
  await expect(page.locator('.sh').first()).toBeVisible();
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
  await page.goto('/');
  await page.locator('#play').scrollIntoViewIfNeeded();
  await page.locator('.board canvas').waitFor();
  await page.locator('.add').getByRole('button', { name: 'قدّام' }).click();
  await page.getByRole('button', { name: 'شغّل' }).click();
  await expect(page.locator('#msg')).toHaveText('وصل! إنت لسه كاتب أول برنامج.', { timeout: 60_000 });
});

test('preview pictures are open and an unknown course says so', async ({ page }) => {
  await page.goto('/courses/python');
  const picture = page.locator('.deck .p0');
  await picture.scrollIntoViewIfNeeded();
  await expect.poll(() => picture.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1920);
  await page.goto('/courses/nothing');
  await expect(page.getByRole('heading', { name: 'الكورس ده مش موجود' })).toBeVisible();
  await page.getByRole('link', { name: 'شوف الكورسات' }).click();
  await expect(page.locator('#courses')).toBeInViewport();
  await expect(page).toHaveURL(/\/courses$/);
});

test('a course page shows its price first, and ends with the message and the way to other courses', async ({
  page,
}) => {
  const seen = problems(page);
  for (const [width, height] of [
    [375, 700],
    [1280, 640],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/courses/bac2');
    await expect(page.locator('.cv .facts')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.cv .facts')).toContainText('100 جنيه');
  }
  await expect(page.locator('#covers li')).toHaveCount(7);
  await expect(page.locator('#play')).toHaveCount(0);
  await page.locator('#start').getByRole('button', { name: 'اسأل على واتساب' }).click();
  await expect(page.getByRole('dialog')).toContainText('بكالوريا: تانية ثانوي');
  await page.keyboard.press('Escape');
  const others = page.locator('.others a');
  await expect(others).toHaveCount(3);
  await expect(others.first()).toContainText('بكالوريا: أولى ثانوي');
  await others.first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'بكالوريا: أولى ثانوي' })).toBeInViewport();
  await expect(page.locator('#covers li')).toHaveCount(13);
  // the young ones try the robot game on the page of their course
  await page.goto('/courses/scratch');
  await expect(page.locator('#play')).toHaveCount(1);
  expect(seen).toEqual([]);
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
  await page.goto('/courses/python');
  await page.goto('/courses');
  await page.locator('.scene canvas').waitFor();
  await expect(page.locator('body')).not.toHaveClass(/flat/);
  expect(seen).toEqual([]);
});

test('each station leads to its course, and the road is one screen that moves with its buttons', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('.pin canvas').waitFor();
  await page.locator('.stops').getByRole('button', { name: 'بكالوريا' }).click();
  await page.getByRole('link', { name: 'شوف كورسات البكالوريا' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'البكالوريا' })).toBeVisible();
  await expect(page.locator('#grades li')).toHaveCount(2);
  await page.goBack();
  await page.locator('.pin canvas').waitFor();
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
  expect(
    await page.evaluate(() => document.querySelector<HTMLElement>('#trip')!.offsetHeight <= innerHeight),
  ).toBe(true);
});

test('a press on the road before its 3D has arrived is not lost', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let arrive = () => {};
  const held = new Promise<void>((done) => {
    arrive = done;
  });
  await page.route(/\/assets\/road-.*\.js$/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'ابدأ الطريق' }).click();
  await expect(page.locator('.pin canvas')).toHaveCount(0);
  await expect(page.locator('.halts [aria-current=true]')).toHaveText('سكراتش');
  arrive();
  await expect(page.locator('.say.on h2')).toHaveText('سكراتش');
});

const PAGES: [string, string, string][] = [
  ['عن مسار', '/about', 'عن مسار'],
  ['الكورسات', '/courses', 'الكورسات'],
  ['البكالوريا', '/baccalaureate', 'البكالوريا'],
  ['أولياء الأمور', '/parents', 'إنت كولي أمر هتتابع إزاي؟'],
  ['الأسئلة الشائعة', '/faq', 'الأسئلة الشائعة'],
  ['تواصل معنا', '/contact', 'تواصل معنا'],
];

test('the bar opens the main pages and marks the open one, and the footer opens the rest', async ({
  page,
}) => {
  const seen = problems(page);
  await page.goto('/');
  const bar = page.locator('header nav');
  await expect(bar.locator('[aria-current=page]')).toHaveText('الرئيسية');
  await expect(bar.locator('.links a')).toHaveCount(5);
  for (const [name, path, title] of PAGES) {
    const menu = (await bar.getByRole('link', { name, exact: true }).count()) ? bar : page.locator('footer');
    await page.evaluate(() => scrollTo({ top: 600, behavior: 'instant' }));
    await menu.getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeInViewport();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(menu.locator('[aria-current=page]')).toHaveText(name);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  }
  expect(seen).toEqual([]);
});

test('an address that leads nowhere keeps the bar and offers a way on', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('الصفحة دي مش موجودة');
  await expect(page).toHaveTitle('الصفحة دي مش موجودة | أكاديمية مسار');
  await expect(page.locator('header.bar')).toBeVisible();
  await page.locator('main').getByRole('link', { name: 'شوف الكورسات' }).click();
  await expect(page).toHaveURL(/\/courses$/);
});

test('the menu on a phone works from a course page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const seen = problems(page);
  await page.goto('/courses/python');
  await page.getByRole('button', { name: 'المنيو' }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'عن مسار' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('heading', { level: 1, name: 'عن مسار' })).toBeInViewport();
  await page.locator('.steps').getByRole('button', { name: 'واجب بعد السيشن' }).click();
  await expect(page.locator('.steps [aria-current=step]')).toContainText('واجب');
  // the button leaves while reading down, and returns on the way up
  for (const top of [0, 1500]) {
    await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), top);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(top);
    await page.waitForTimeout(150);
  }
  await expect(page.locator('.float')).toBeHidden();
  await page.evaluate(() => scrollTo({ top: 1300, behavior: 'instant' }));
  await page.locator('.float').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(seen).toEqual([]);
});

test('a long page has a way back to its top, and Back returns to the same place', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('footer')).toContainText('بايثون');
  await page.evaluate(() => scrollTo({ top: 3000, behavior: 'instant' }));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(3000);
  await page.locator('header nav').getByRole('link', { name: 'تواصل معنا' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(3000);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => scrollY)).toBe(3000);
  await page.getByRole('button', { name: 'اطلع لأول الصفحة' }).click();
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 15_000 }).toBe(0);
});

test('the contact page writes the message for the chosen course', async ({ page }) => {
  await page.goto('/contact');
  const text = page.locator('.write .bubble');
  await expect(text).toContainText('الكورس المناسب');
  await page.locator('.wishes').getByRole('button', { name: 'بايثون' }).click();
  await expect(text).toContainText('كورس بايثون');
  await page.getByRole('button', { name: 'ابعتها على واتساب' }).click();
  await expect(page.getByRole('dialog').locator('.bubble')).toContainText('كورس بايثون');
});

test('sections without real content are not shown, and answers open', async ({ page }) => {
  await page.goto('/about');
  await expect(page.locator('#session')).toBeAttached();
  await expect(page.locator('#team, #proof')).toHaveCount(0);
  await page.goto('/faq');
  const first = page.locator('#faq details').first();
  await first.locator('summary').click();
  await expect(first.locator('p')).toBeVisible();
  await page.getByRole('link', { name: 'الخصوصية' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'الخصوصية' })).toBeInViewport();
});

test('the page opens on the name of the academy, and scrolling passes the first screen without a stop', async ({
  page,
}) => {
  test.slow();
  const seen = problems(page),
    top = () => page.evaluate(() => scrollY);
  await page.goto('/');
  await expect(
    page.getByRole('heading', { level: 1, name: 'بيستخدم التكنولوجيا؟ خلّيه يعملها.' }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('h1')).toHaveCount(1);
  await page.locator('#open canvas').waitFor();
  await expect(page.locator('#open.told')).toBeVisible({ timeout: 15_000 });
  await page.mouse.move(600, 400);
  // a small move stays where the visitor left it
  await page.mouse.wheel(0, 120);
  await expect.poll(top).toBe(120);
  await page.waitForTimeout(600);
  expect(await top()).toBe(120);
  // one long gesture with no pause goes on through the page
  for (let i = 0; i < 30; i++) await page.mouse.wheel(0, 100);
  await expect.poll(top, { timeout: 15_000 }).toBe(3120);
  for (let i = 0; i < 40; i++) await page.mouse.wheel(0, -100);
  await expect.poll(top, { timeout: 15_000 }).toBe(0);
  expect(seen).toEqual([]);
});

test('with a finger, a swipe moves the page as far as the finger goes, and the button and the menu open their page', async ({
  browser,
}) => {
  test.slow();
  const page = await (
    await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true })
  ).newPage();
  await page.goto('/');
  await expect(page.locator('#open.told')).toBeVisible({ timeout: 15_000 });
  // the button rises into its place while it appears. On a slow device an early tap would land where it was
  await page.locator('.calls').evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
  await page.getByRole('link', { name: 'شوف الكورس المناسب' }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'الكورسات' })).toBeInViewport();
  await page.getByRole('button', { name: 'المنيو' }).tap();
  await page.getByRole('dialog').getByRole('link', { name: 'أولياء الأمور' }).tap();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('إنت كولي أمر هتتابع إزاي؟');
  await page.getByRole('link', { name: 'مسار، الصفحة الرئيسية' }).tap();
  await expect(page.locator('#open.told')).toBeVisible({ timeout: 15_000 });
  const finger = await page.context().newCDPSession(page),
    top = () => page.evaluate(() => scrollY);
  // touches sent one by one: Chrome's ready-made swipe moves no page at all on GitHub's machines
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
    finger.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: 200, y }] });
  await touch('touchStart', 600);
  for (let y = 590; y >= 480; y -= 10) {
    await touch('touchMove', y);
    await page.waitForTimeout(16);
  }
  await touch('touchEnd');
  await expect.poll(top, { timeout: 15_000 }).toBeGreaterThan(80);
  await page.waitForTimeout(600);
  expect(await top()).toBeLessThan(140);
  await page.context().close();
});

test('a visitor turns the free slides of each grade', async ({ page }) => {
  const seen = problems(page);
  await page.goto('/baccalaureate');
  const part = page.locator('#inside'),
    front = part.locator('.deck .p0');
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
  await page.goto('/parents');
  const asks = page.locator('.asks');
  await expect(asks.getByText('ويكتب درجة وتعليق قصير')).toBeVisible();
  await asks.getByRole('button', { name: 'ولو عندي سؤال؟' }).click();
  await expect(asks.getByText('ابعته للأكاديمية على واتساب')).toBeVisible();
  await expect(asks.getByText('ويكتب درجة وتعليق قصير')).toBeHidden();
  await expect(asks.locator('[aria-expanded=true]')).toHaveCount(1);
  expect(seen).toEqual([]);
});

test('a reload returns to the same place, and Back from a course finds the same choice', async ({ page }) => {
  await page.goto('/courses');
  await page.locator('#ager').fill('15');
  await expect(page.getByRole('button', { name: /سن 15/ })).toBeVisible();
  await page.locator('.sh.on .more').click();
  await expect(page).toHaveURL(/\/courses\/[a-z0-9]+$/);
  await page.goBack();
  await expect(page.getByRole('button', { name: /سن 15/ })).toBeVisible();
  await page.mouse.move(700, 300);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(400);
  const place = await page.evaluate(() => Math.round(scrollY));
  expect(place).toBeGreaterThan(300);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'اختار الكورس' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBe(place);
});

test('every question is asked once on the page of questions', async ({ page }) => {
  await page.goto('/faq');
  const asked = await page.locator('details summary').allTextContents();
  expect(asked.length).toBeGreaterThan(8);
  expect(new Set(asked).size).toBe(asked.length);
});

test('Back closes the menu, and the game drops a message that is no longer true', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/about');
  await page.getByRole('button', { name: 'المنيو', exact: true }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'الأسئلة الشائعة' }).click();
  await expect(page).toHaveURL(/\/faq$/);
  await page.getByRole('button', { name: 'المنيو', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.goto('/courses/scratch');
  const message = page.locator('#msg');
  await expect(message).toContainText('البرنامج ناقص أمر');
  await page.locator('#prog button').last().click();
  await expect(message).toBeEmpty();
});
