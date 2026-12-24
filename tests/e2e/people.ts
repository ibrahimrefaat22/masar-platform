import { expect, type Page } from '@playwright/test';
import { SAMPLE_PASSWORD } from '../../dev/sample-data.ts';

export async function signIn(page: Page, login: string, password = SAMPLE_PASSWORD) {
  await page.goto('/sign-in');
  await page.getByLabel('رقم الموبايل أو اسم المستخدم').fill(login);
  await page.getByLabel('الباسورد').fill(password);
  await page.getByRole('button', { name: 'ادخل' }).click();
  await expect(page).toHaveURL(/\/lessons$/);
}
export async function openLesson(page: Page, code: string) {
  await page.goto(`/lessons?course=bac2&term=1&unit=${code.split('-')[0]}`);
  await page.getByRole('link', { name: `درس ${code}` }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(code);
}
export const slide = (page: Page, n: number, all: number) => expect(page.getByRole('img', { name: `سلايد ${n} من ${all}`, exact: true })).toBeVisible();
