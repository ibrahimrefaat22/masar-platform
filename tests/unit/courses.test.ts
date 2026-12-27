import { expect, test } from 'vitest';
import { addressOf, goodAddress, missing, moved } from '../../src/staff/courses.ts';

test('the page link comes from the English name', () => {
  expect(addressOf('Scratch Level 2')).toBe('scratch-level-2');
  expect(addressOf('  3D & Games! ')).toBe('d-games');
  expect(addressOf('كورس')).toBe('');
  expect(addressOf('a'.repeat(60))).toHaveLength(40);
  expect(goodAddress('ai')).toBe(true);
  for (const bad of ['', 'a', '2d', 'Web', 'a b', 'a'.repeat(41)]) expect(goodAddress(bad), bad).toBe(false);
});

test('what a course still needs before visitors see it', () => {
  expect(missing({ age_from: 6, age_to: 10, price_month: 100, price_session: 25 })).toEqual([]);
  expect(
    missing({ age_from: 6, age_to: null, price_month: null, price_session: 25 }).map((m) => m[1]),
  ).toEqual(['the ages', 'the monthly price']);
});

test('one course takes the place of another', () => {
  expect(moved(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
  expect(moved(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
});
