import { expect, test } from '@playwright/test';
import { SAMPLE_PASSWORD } from '../../dev/sample-data.ts';
import { openLesson, signIn, slide } from './people.ts';

test('any lesson is four choices away', async ({ page }) => {
  await signIn(page, 'instructor');
  await page.getByRole('link', { name: 'الدروس', exact: true }).click();
  await page.getByRole('button', { name: 'أولى ثانوي' }).click();
  await page.getByRole('button', { name: 'ترم 2' }).click();
  await page.getByRole('button', { name: 'شابتر 13' }).click();
  await page.getByRole('link', { name: 'درس 13-12' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('13-12');
  await expect(page.getByText('لسه بيتجهّز، والشرح شغال عادي').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'ابدأ الشرح' })).toBeEnabled();
});

test('the lessons page opens where the teacher stopped, and a sign starts its lesson from there', async ({
  page,
}) => {
  await signIn(page, 'instructor');
  await openLesson(page, '3-2');
  await page.getByRole('button', { name: 'ابدأ الشرح' }).click();
  await slide(page, 1, 11);
  for (const n of [2, 3]) {
    await page.keyboard.press('PageDown');
    await slide(page, n, 11);
  }
  await page.goto('/lessons');
  await expect(page.getByRole('button', { name: 'وحدة 3' })).toHaveAttribute('aria-pressed', 'true');
  const here = page.locator('.lane .on');
  await expect(here).toContainText('وقفت عند سلايد 3 من 11');
  await expect(here).toContainText('محفوظ من غير نت');
  await expect
    .poll(() => here.locator('.pic img').evaluate((i: HTMLImageElement) => i.naturalWidth))
    .toBeGreaterThan(0);
  await page.getByLabel('دوّر على درس').fill('13-12');
  await expect(page.getByRole('link', { name: /درس 13-12/ })).toBeVisible();
  await page.getByLabel('دوّر على درس').fill('');
  await here.getByRole('button', { name: 'كمّل درس 3-2 من سلايد 3' }).click();
  await slide(page, 3, 11);
  await page.goto('/lessons?course=bac2&term=1&unit=3');
  await page.getByRole('button', { name: 'اشرح درس 3-1 دلوقتي' }).click();
  await expect(page).toHaveURL(/\/teach\//);
  await expect(page.getByRole('img', { name: /^سلايد 1 من/ })).toBeVisible();
});

test('the home page continues from the slide where the teacher stopped, and finds any lesson', async ({
  page,
}) => {
  await signIn(page, 'instructor');
  await openLesson(page, '3-2');
  await page.getByRole('button', { name: 'ابدأ الشرح' }).click();
  await slide(page, 1, 11);
  for (const n of [2, 3, 4]) {
    await page.keyboard.press('PageDown');
    await slide(page, n, 11);
  }
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/lessons\//);
  await page.getByRole('link', { name: 'الرئيسية', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('نكمّل درس 3-2');
  await expect(page.getByText('وقفت عند سلايد 4 من 11')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'المحتوى وصل لفين؟' })).toHaveCount(0);
  // another stop on the road, and back
  await page.getByRole('button', { name: 'درس 3-3' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('3-3');
  await page.getByRole('button', { name: 'درس 3-2' }).click();
  await page.getByRole('button', { name: 'كمّل الشرح' }).click();
  await slide(page, 4, 11);
  await page.keyboard.press('End');
  await slide(page, 11, 11);
  await page.goto('/home');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('الجاي درس 3-3');
  await page.getByLabel('دوّر على درس').fill('13-12');
  await page.getByRole('link', { name: 'درس 13-12' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('13-12');
});

test('the public site opens without signing out, and leads back', async ({ page }) => {
  await signIn(page, 'instructor');
  await page.getByRole('link', { name: 'موقع مسار' }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.locator('header').getByRole('link', { name: 'دخول المهندسين' })).toHaveCount(0);
  await page.getByRole('link', { name: 'صفحتي', exact: true }).click();
  await expect(page).toHaveURL(/\/home$/);
  await page.getByRole('button', { name: 'خروج' }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto('/');
  await expect(page.locator('header').getByRole('link', { name: 'دخول المهندسين' })).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'صفحتي', exact: true })).toHaveCount(0);
});

test('signing in opens over the site, refuses a wrong password, and closes back to the site', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('header').getByRole('link', { name: 'دخول المهندسين' }).click();
  await page.getByRole('link', { name: 'ارجع للموقع' }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
  await page.locator('header').getByRole('link', { name: 'دخول المهندسين' }).click();
  await page.getByLabel('رقم الموبايل أو اسم المستخدم').fill('instructor');
  const password = page.getByLabel('الباسورد', { exact: true });
  await password.fill('not-the-password');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByRole('button', { name: 'إظهار كلمة السر' }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await password.fill(SAMPLE_PASSWORD);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/home$/);
  // by name: the address changes a moment before the page does, and the site behind the form has a heading too
  await expect(page.getByRole('heading', { level: 1, name: /نشرح درس/ })).toBeVisible();
  await expect(page.locator('.gate, .behind')).toHaveCount(0);
  await expect(page).toHaveTitle('الرئيسية | أكاديمية مسار');
});

test('slides cross over, fill the screen, and the controls step aside', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await signIn(page, 'instructor');
  await openLesson(page, '1-1');
  await page.getByRole('button', { name: 'ابدأ الشرح' }).click();
  await slide(page, 1, 13);
  expect(await page.locator('.sl.on img').evaluate((i) => [i.clientWidth, i.clientHeight])).toEqual([
    1920, 1080,
  ]);
  await page.waitForTimeout(700);
  await page.keyboard.press('PageDown');
  // the old slide stays under the new one until the new one is there
  await page.waitForTimeout(120);
  const during = await page
    .locator('.sl')
    .evaluateAll((l) => l.slice(0, 2).map((e) => Number(getComputedStyle(e).opacity)));
  expect(during[0]).toBe(1);
  expect(during[1]).toBeGreaterThan(0);
  expect(during[1]).toBeLessThan(1);
  await expect(page.locator('.stagew img:visible')).toHaveCount(1);
  await expect(page.locator('.ctl')).toHaveCSS('opacity', '0', { timeout: 6000 });
  await page.mouse.move(500, 500);
  await page.mouse.move(520, 520);
  await expect(page.locator('.ctl')).toHaveCSS('opacity', '1');
});

test('a whole lesson is taught with the internet off, even after a reload', async ({ page, context }) => {
  await signIn(page, 'instructor');
  await openLesson(page, '3-2');
  await expect(page.getByText('جاهزة. اشرح حتى لو النت قطع')).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
  await context.setOffline(true);
  await page.getByRole('button', { name: 'ابدأ الشرح' }).click();
  await slide(page, 1, 11);
  for (let i = 2; i <= 11; i++) {
    await page.keyboard.press('PageDown');
    await slide(page, i, 11);
  }
  await page.reload();
  await slide(page, 11, 11);
  await page.goto('/lessons');
  await expect(page.getByRole('heading', { name: 'النت مقطوع' })).toBeVisible();
  await page.getByRole('link', { name: '3-2' }).click();
  await slide(page, 1, 11);
});

test('a press at the moment the first slide appears is not lost', async ({ page }) => {
  await signIn(page, 'instructor');
  await openLesson(page, '3-2');
  await page.evaluate(() => {
    const watch = new MutationObserver(() => {
      if (document.querySelector('.sl.on')) {
        watch.disconnect();
        dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown' }));
      }
    });
    watch.observe(document.body, { childList: true, subtree: true });
  });
  await page.getByRole('button', { name: 'ابدأ الشرح' }).click();
  await slide(page, 2, 11);
});

test('keyboard, remote and jump to a number', async ({ page }) => {
  await signIn(page, 'instructor');
  await openLesson(page, '1-1');
  await page.getByRole('button', { name: 'ابدأ الشرح' }).click();
  await slide(page, 1, 13);
  await page.keyboard.press('ArrowLeft');
  await slide(page, 2, 13);
  await page.keyboard.press('ArrowRight');
  await slide(page, 1, 13);
  await page.keyboard.press('PageUp');
  await slide(page, 1, 13);
  await page.mouse.move(300, 300);
  await page.getByLabel('رقم السلايد').fill('9');
  await page.keyboard.press('Enter');
  await slide(page, 9, 13);
  await page.keyboard.press('PageDown');
  await slide(page, 10, 13);
  await page.keyboard.press('End');
  await page.keyboard.press('PageDown');
  await slide(page, 13, 13);
  await page.keyboard.press('b');
  await expect(page.locator('.stagew img:visible')).toHaveCount(0);
  await page.keyboard.press('b');
  await slide(page, 13, 13);
});

test('the lesson page shows any slide, starts from it, and leads to the lessons beside it', async ({
  page,
}) => {
  await signIn(page, 'instructor');
  await openLesson(page, '3-2');
  const film = page.getByRole('list', { name: 'سلايدز الدرس' });
  await expect(film.getByRole('button')).toHaveCount(11);
  await expect(film.locator('canvas').first()).toHaveAttribute('width', '400');
  await film.getByRole('button', { name: 'سلايد 5', exact: true }).click();
  await expect(page.getByRole('img', { name: 'هنبدأ من سلايد 5' })).toBeVisible();
  await page.getByRole('button', { name: 'اشرح من سلايد 5' }).click();
  await slide(page, 5, 11);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'كمّل من سلايد 5' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'من الأول' })).toBeEnabled();
  await page
    .getByRole('navigation', { name: 'الدروس اللي جنبه' })
    .getByRole('link', { name: 'درس 3-3' })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('3-3');
  await expect(page.getByRole('button', { name: 'ابدأ الشرح' })).toBeEnabled();
});

test('all the slides at once, the pointer, and the end of the lesson', async ({ page }) => {
  await signIn(page, 'instructor');
  await openLesson(page, '3-2');
  await page.getByRole('button', { name: 'ابدأ الشرح' }).click();
  await slide(page, 1, 11);
  await page.keyboard.press('g');
  const every = page.getByRole('dialog', { name: 'كل السلايدز' });
  await expect(every.getByRole('button', { name: /روح لسلايد/ })).toHaveCount(11);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(every).toHaveCount(0);
  await slide(page, 2, 11);
  await page.keyboard.press('g');
  await every.getByRole('button', { name: 'روح لسلايد 9' }).click();
  await slide(page, 9, 11);
  // closing it does not leave the lesson
  await page.keyboard.press('g');
  await expect(every).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(every).toHaveCount(0);
  await slide(page, 9, 11);
  await page.keyboard.press('l');
  await page.mouse.move(300, 200);
  await page.mouse.move(400, 250);
  await expect(page.locator('.spot')).toHaveCSS('opacity', '1');
  expect(
    await page.locator('.spot').evaluate((e) => {
      const r = e.getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2].map(Math.round);
    }),
  ).toEqual([400, 250]);
  await expect(page.locator('.ctl')).toHaveCSS('opacity', '0', { timeout: 6000 });
  await page.keyboard.press('l');
  await expect(page.locator('.spot')).toBeHidden();
  await page.keyboard.press('End');
  await slide(page, 11, 11);
  await page.mouse.move(500, 300);
  await page.getByRole('button', { name: 'خلّصنا' }).click();
  await expect(page).toHaveURL(/\/lessons\//);
  await expect(page.getByText('خلّصته قبل كده')).toBeVisible();
});

test('a finger moves the slides, and a tap goes on', async ({ browser }) => {
  const page = await (
    await browser.newContext({ viewport: { width: 800, height: 400 }, isMobile: true, hasTouch: true })
  ).newPage();
  await signIn(page, 'instructor');
  await openLesson(page, '3-2');
  await page.getByRole('button', { name: 'ابدأ الشرح' }).tap();
  await slide(page, 1, 11);
  const finger = await page.context().newCDPSession(page),
    swipe = async (from: number, to: number) => {
      await finger.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: from, y: 150 }],
      });
      for (const x of [from + (to - from) / 2, to])
        await finger.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: 152 }] });
      await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
  // the page takes no touch while it is still opening
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((a) => a.finished)));
  // in Arabic the next slide comes from the left
  await swipe(300, 500);
  await slide(page, 2, 11);
  await swipe(300, 500);
  await slide(page, 3, 11);
  await swipe(500, 300);
  await slide(page, 2, 11);
  await page.locator('.stagew').tap({ position: { x: 400, y: 150 } });
  await slide(page, 3, 11);
  await page.context().close();
});

test('nothing about answers reaches the presenting screen', async ({ page }) => {
  await signIn(page, 'instructor');
  await openLesson(page, '1-1');
  await expect(page.getByRole('button', { name: 'ابدأ الشرح' })).toBeEnabled();
  const keys = await page
    .locator('.files a')
    .evaluateAll((links) => links.map((a) => new URL((a as HTMLAnchorElement).href).pathname));
  expect(keys).toHaveLength(2);
  const url = page.url().replace('/lessons/', '/teach/');
  const bodies: string[] = [];
  page.on('response', async (r) => {
    if (r.url().includes('/api/')) bodies.push(await r.text().catch(() => ''));
  });
  await page.goto(url);
  await slide(page, 1, 13);
  await page.waitForLoadState('networkidle');
  const all = bodies.join() + (await page.content());
  for (const k of keys) expect(all).not.toContain(k.replace('/media/', ''));
  await expect(page.locator('.pres a')).toHaveCount(0);
});

test('only homework downloads, and links are closed to strangers', async ({ page, browser }) => {
  await signIn(page, 'instructor');
  await openLesson(page, '1-1');
  await expect(page.getByRole('link', { name: 'نزّله' })).toHaveCount(1);
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'نزّله' }).click(),
  ]);
  expect(file.suggestedFilename()).toBe('homework-1-1.pdf');
  const links = await page
    .locator('.files a, .cover')
    .evaluateAll((l) => l.map((a) => (a as HTMLAnchorElement).href || (a as HTMLImageElement).src));
  const stranger = await browser.newContext();
  for (const link of links) expect((await stranger.request.get(link)).status()).toBe(404);
  const other = await stranger.newPage();
  await other.goto(page.url());
  await expect(other).toHaveURL(/\/sign-in$/);
  await stranger.close();
});

test('stopping an account closes it and removes its saved lessons', async ({ page, browser }) => {
  const boss = await (await browser.newContext()).newPage();
  await signIn(boss, 'owner');
  const save = (active: boolean, id?: string) =>
    boss.evaluate(
      (b) => fetch('/api/owner/staff', { method: 'POST', body: JSON.stringify(b) }).then((r) => r.status),
      {
        id,
        login: 'leaving.soon',
        name: 'حساب للتجربة',
        role: 'instructor',
        active,
        ...(id ? {} : { password: SAMPLE_PASSWORD }),
      },
    );
  expect(await save(true)).toBe(200);
  await signIn(page, 'leaving.soon');
  await openLesson(page, '1-1');
  await expect(page.getByRole('button', { name: 'ابدأ الشرح' })).toBeEnabled();
  const id = await boss.evaluate(() =>
    fetch('/api/owner/staff')
      .then((r) => r.json())
      .then((l) => l.find((s: { login: string }) => s.login === 'leaving.soon').id),
  );
  expect(await save(false, id)).toBe(200);
  await page.reload();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect.poll(() => page.evaluate(() => caches.has('masar-lessons'))).toBe(false);
  await boss.context().close();
});

test('staff pages fit a 360 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await signIn(page, 'instructor');
  for (const go of [() => page.goto('/lessons'), () => openLesson(page, '1-1')]) {
    await go();
    await expect(page.locator('h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
  }
});

test('signing out without internet still counts when the internet returns', async ({ page, context }) => {
  await signIn(page, 'instructor');
  await context.setOffline(true);
  await page.getByRole('button', { name: 'خروج' }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await context.setOffline(false);
  await expect.poll(() => page.evaluate(() => fetch('/api/me').then((r) => r.status))).toBe(401);
  await page.goto('/lessons');
  await expect(page).toHaveURL(/\/sign-in$/);
});

test('two tabs download different lessons and both are complete', async ({ page, context }) => {
  await signIn(page, 'instructor');
  const other = await context.newPage();
  await Promise.all([openLesson(page, '4-1'), openLesson(other, '4-2')]);
  for (const p of [page, other]) await expect(p.getByText('جاهزة. اشرح حتى لو النت قطع')).toBeVisible();
  await context.setOffline(true);
  for (const [p, n] of [
    [page, 14],
    [other, 15],
  ] as const) {
    await p.getByRole('button', { name: 'ابدأ الشرح' }).click();
    await slide(p, 1, n);
  }
});

test('a saved lesson opened from the list still starts when the internet drops', async ({
  page,
  context,
}) => {
  await signIn(page, 'instructor');
  await openLesson(page, '2-1');
  await expect(page.getByText('جاهزة. اشرح حتى لو النت قطع')).toBeVisible();
  await page.getByRole('link', { name: 'الدروس', exact: true }).click();
  await page.goto('/lessons?course=bac2&term=1&unit=2');
  await expect(page.getByRole('link', { name: 'درس 2-1' })).toBeVisible();
  await context.setOffline(true);
  await page.getByRole('link', { name: 'درس 2-1' }).click();
  await page.getByRole('link', { name: 'ابدأ الشرح' }).click();
  await slide(page, 1, 13);
});

test('a reload keeps the slide, a press on the black screen brings it back, and the way back is one step', async ({
  page,
}) => {
  await signIn(page, 'instructor');
  await openLesson(page, '3-2');
  await page.getByRole('button', { name: 'ابدأ الشرح' }).click();
  await slide(page, 1, 11);
  for (const n of [2, 3]) {
    await page.keyboard.press('PageDown');
    await slide(page, n, 11);
  }
  await page.reload();
  await slide(page, 3, 11);
  await page.keyboard.press('b');
  await expect(page.locator('.stagew img:visible')).toHaveCount(0);
  await page.keyboard.press('Space');
  await slide(page, 3, 11);
  await page.keyboard.press('b');
  await page.locator('.stagew').click();
  await slide(page, 3, 11);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/lessons\/[^/]+$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/lessons\?/);
});

test('the search understands the names on the page', async ({ page }) => {
  await signIn(page, 'instructor');
  const find = page.getByLabel('دوّر على درس'),
    found = page.locator('.find li a');
  for (const [words, name] of [
    ['درس ٣ - ٢', 'درس 3-2'],
    ['3-2', 'درس 3-2'],
    ['lesson 3-2', undefined],
  ] as const) {
    await find.fill(words);
    if (name) await expect(found.first()).toContainText(name);
    else await expect(page.getByText('مفيش درس بالاسم ده.')).toBeVisible();
  }
  await find.fill('درس');
  await expect(found).toHaveCount(6);
  await expect(page.getByText(/^وكمان \d+\./)).toBeVisible();
  await find.fill('وحدة 3');
  await expect(found.first()).toContainText('3-1');
});

test('after signing in, the page that was asked for opens', async ({ page }) => {
  await page.goto('/lessons?course=bac2&term=1&unit=3');
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.getByLabel('رقم الموبايل أو اسم المستخدم').fill('instructor');
  await page.getByLabel('الباسورد').fill(SAMPLE_PASSWORD);
  await page.getByRole('button', { name: 'ادخل' }).click();
  await expect(page).toHaveURL(/\/lessons\?course=bac2&term=1&unit=3$/);
  // signing out by choice starts over
  await page.getByRole('button', { name: 'خروج' }).click();
  await signIn(page, 'instructor');
});

test('new slides are the ones taught, even when older ones are kept on the device', async ({ page }) => {
  await signIn(page, 'instructor');
  await openLesson(page, '4-1');
  await page.getByRole('button', { name: 'ابدأ الشرح' }).click();
  await expect(page.locator('.stagew img:visible')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/lessons\//);
  const id = page.url().split('/lessons/')[1]!.split('?')[0]!,
    fresh = { count: 0 };
  // the server now has a version with its last slide removed
  await page.route('**/api/present', async (route) => {
    const answer = await route.fetch(),
      lesson = await answer.json();
    fresh.count = lesson.slides.length - 1;
    await route.fulfill({
      response: answer,
      json: { ...lesson, version: 'newer', slides: lesson.slides.slice(0, -1) },
    });
  });
  await page.goto(`/teach/${id}`);
  await expect(page.getByRole('img', { name: /^سلايد 1 من/ })).toBeVisible();
  expect(fresh.count).toBeGreaterThan(0);
  await expect(page.getByRole('img', { name: `سلايد 1 من ${fresh.count}`, exact: true })).toBeVisible();
});
