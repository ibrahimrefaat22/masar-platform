import type { Role } from './types.ts';

export interface Person {
  id: string;
  login: string;
  name: string;
  role: Role;
  active: boolean;
  edits: string[];
}

const ORDER: Role[] = ['owner', 'supervisor', 'instructor'];
/** Owners first, then supervisors, then instructors. Inside a role the oldest account stays first. */
export const inRank = (people: Person[]) =>
  [...people].sort((a, b) => ORDER.indexOf(a.role) - ORDER.indexOf(b.role));

// no letters or digits that look alike, because a password is often read aloud or copied from paper
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
/** A password that is easy to pass on: three groups of four. */
export function newPassword(random = (n: number) => crypto.getRandomValues(new Uint8Array(n))) {
  let out = '';
  // values past the last full round are thrown away, so every letter is equally likely
  while (out.length < 12)
    for (const n of random(24))
      if (n < 256 - (256 % LETTERS.length) && out.length < 12) out += LETTERS[n % LETTERS.length];
  return out.replace(/(.{4})(?=.)/g, '$1-');
}
