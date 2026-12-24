import { expect, test } from 'vitest';
import type { Course } from '../../src/api.ts';
import { suits } from '../../src/site/catalog.ts';

const course = (type: Course['type'], from: number, to: number) => ({ type, from, to }) as Course;

test('age 8 shows only the courses that include it', () => {
  const list = [course('prog', 6, 10), course('robot', 8, 15), course('prog', 11, 16), course('bac', 15, 16)];
  expect(list.filter((c) => suits(c, 8, 'all'))).toEqual([list[0], list[1]]);
  expect(list.filter((c) => suits(c, 8, 'robot'))).toEqual([list[1]]);
  expect(list.filter((c) => suits(c, null, 'all'))).toHaveLength(4);
});
