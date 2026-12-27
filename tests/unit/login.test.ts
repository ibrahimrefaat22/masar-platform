import { expect, test } from 'vitest';
import { loginToEmail, normalizeLogin } from '../../shared/login.ts';

test('one mobile number has one form, however it is typed', () => {
  for (const typed of ['01000000001', '+20 100 000 0001', '00201000000001', '0100-000-0001', '٠١٠٠٠٠٠٠٠٠١'])
    expect(normalizeLogin(typed)).toBe('01000000001');
});

test('usernames are case-insensitive', () => expect(normalizeLogin(' Sara.M ')).toBe('sara.m'));

test('anything else is refused', () => {
  for (const typed of ['', '12', '0100', 'a b', 'x@y.com', "a'--", '013000000011'])
    expect(normalizeLogin(typed)).toBeNull();
});

test('the internal address can never receive mail', () =>
  expect(loginToEmail('sara.m')).toBe('sara.m@login.masar.invalid'));
