import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { openLesson, signIn } from './people.ts';

const small = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('button, a, input:not([type=range]):not([hidden]), select, summary')]
      .filter((e) => {
        const r = e.getBoundingClientRect(),
          box = (e.closest('label') ?? e).getBoundingClientRect();
        return (
          (e as HTMLElement).checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
          !e.closest('[inert]') &&
          r.width > 0 &&
          getComputedStyle(e).display !== 'inline' &&
          (Math.round(box.height) < 44 || Math.round(box.width) < 40)
        );
      })
      .map(
        (e) =>
          `${e.tagName} ${e.className} ${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`,
      ),
  );

async function check(page: Page, name: string) {
  await page.waitForTimeout(500);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
    .analyze();
  expect
    .soft(
      violations.flatMap((v) =>
        v.nodes.map(
          (n) =>
            `${v.id}: ${n.target.join(' ')} ${(n.any[0]?.message ?? n.failureSummary ?? '').slice(0, 160)}`,
        ),
      ),
      name,
    )
    .toEqual([]);
  expect.soft(await small(page), `${name}: small targets`).toEqual([]);
}

for (const lang of ['ar', 'en'])
  test.describe(lang, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 390, height: 800 });
    });
    const switchTo = (page: Page) => page.addInitScript((l) => localStorage.setItem('masar-lang', l), lang);

    for (const paths of [
      ['/', '/about', '/courses', '/courses/bac2'],
      ['/courses/scratch', '/baccalaureate', '/parents', '/faq'],
      ['/contact', '/privacy', '/no-such-page', '/sign-in'],
    ])
      test(`public pages: ${paths.join(' ')}`, async ({ page }) => {
        await switchTo(page);
        for (const path of paths) {
          await page.goto(path);
          await page.locator('h1').first().waitFor();
          await page.waitForLoadState('networkidle');
          await check(page, path);
        }
      });
    test('the bar and its menu', async ({ page }) => {
      await switchTo(page);
      await page.goto('/about');
      await page.locator('.burger').click();
      await check(page, 'menu');
      await page.keyboard.press('Escape');
      await page.setViewportSize({ width: 1280, height: 800 });
      await check(page, 'bar');
    });
    test('teaching pages', async ({ page }) => {
      await signIn(page, 'instructor');
      await openLesson(page, '1-1');
      const lesson = page.url();
      await switchTo(page);
      for (const path of ['/home', '/lessons', lesson, lesson.replace('/lessons/', '/teach/')]) {
        await page.goto(path);
        await page.locator('h1, .ctl').first().waitFor();
        await page.waitForLoadState('networkidle');
        await check(page, path);
      }
    });
    test('management pages', async ({ page }) => {
      await signIn(page, 'owner');
      await switchTo(page);
      for (const [path, open] of [['/content', '.binder']] as const) {
        await page.goto(path);
        await page.locator(open).first().click();
        await page.locator('.side :is(h2, h3)').first().waitFor();
        await check(page, path);
      }
      for (const path of [
        '/manage-courses',
        '/manage-courses?course=bac2',
        '/manage-courses?new',
        '/accounts',
      ]) {
        await page.goto(path);
        await page.locator('h1').waitFor();
        await page.waitForLoadState('networkidle');
        await check(page, path);
      }
      await page.locator('.rack .open').nth(1).click();
      await check(page, 'an account');
      await page.keyboard.press('Escape');
      await page.locator('.hd .btn').click();
      await check(page, 'a new account');
    });
  });
