import { Fail } from './env.ts';

const MB = 1024 * 1024;
const TYPES: [type: string, limit: number, matches: (b: Uint8Array) => boolean][] = [
  ['image/webp', 4 * MB, (b) => ascii(b, 0, 'RIFF') && ascii(b, 8, 'WEBP')],
  ['image/jpeg', 4 * MB, (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['image/png', 4 * MB, (b) => b[0] === 0x89 && ascii(b, 1, 'PNG')],
  ['application/pdf', 20 * MB, (b) => ascii(b, 0, '%PDF-')],
];
const ascii = (b: Uint8Array, at: number, text: string) =>
  [...text].every((c, i) => b[at + i] === c.charCodeAt(0));

/** The type comes from the content, never from the name or the header the browser sent. */
export function identify(data: ArrayBuffer): string {
  const head = new Uint8Array(data, 0, Math.min(16, data.byteLength));
  const found = TYPES.find(([, , matches]) => matches(head));
  if (!found) throw new Fail(415, 'wrong_type');
  if (data.byteLength > found[1]) throw new Fail(413, 'too_large');
  return found[0];
}
export const LARGEST = 20 * MB;
export const fileKey = (id: string) => `f/${id}`;
