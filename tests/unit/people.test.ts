import { expect, test } from 'vitest';
import { inRank, newPassword, type Person } from '../../src/staff/people.ts';

test('a suggested password is long enough, easy to read, and never the same', () => {
  const made = Array.from({ length: 200 }, () => newPassword());
  for (const p of made) expect(p).toMatch(/^[a-hjkmnp-z2-9]{4}(-[a-hjkmnp-z2-9]{4}){2}$/);
  expect(new Set(made).size).toBe(200);
});

test('random values that would favour some letters are skipped', () => {
  expect(newPassword((n) => Uint8Array.from({ length: n }, (_, i) => (i % 2 ? 255 : 0)))).toBe(
    'aaaa-aaaa-aaaa',
  );
});

test('owners come first, then supervisors, then instructors', () => {
  const one = (id: string, role: Person['role']): Person => ({
    id,
    role,
    login: id,
    name: id,
    active: true,
    edits: [],
  });
  expect(
    inRank([one('a', 'instructor'), one('b', 'owner'), one('c', 'supervisor'), one('d', 'instructor')]).map(
      (p) => p.id,
    ),
  ).toEqual(['b', 'c', 'a', 'd']);
});
