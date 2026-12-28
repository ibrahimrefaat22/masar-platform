import type { CourseType } from '../api.ts';

export interface Row {
  id: string;
  type: CourseType;
  name_ar: string;
  name_en: string;
  about_ar: string;
  about_en: string;
  stops: { ar: string; en: string }[];
  age_from: number | null;
  age_to: number | null;
  sessions: number | null;
  price_month: number | null;
  price_session: number | null;
  published: boolean;
  position: number;
  unit_name: 'unit' | 'chapter';
}

type Words = [ar: string, en: string];
/** A course without its ages and prices is never shown to visitors. The database refuses it too. */
export const missing = (c: Pick<Row, 'age_from' | 'age_to' | 'price_month' | 'price_session'>): Words[] => [
  ...(c.age_from === null || c.age_to === null ? [['السن', 'the ages'] as Words] : []),
  ...(c.price_month === null ? [['سعر الشهر', 'the monthly price'] as Words] : []),
  ...(c.price_session === null ? [['سعر السيشن', 'the session price'] as Words] : []),
];

/** The address of a new course page, taken from its English name: "Scratch Level 2" becomes "scratch-level-2". */
export const addressOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^[^a-z]+/, '')
    .slice(0, 40)
    .replace(/-+$/, '');
export const goodAddress = (id: string) => /^[a-z][a-z0-9-]{1,39}$/.test(id);

/** The list with one course put in the place of another. */
export const moved = <T>(list: T[], from: number, to: number) => {
  const next = [...list],
    [one] = next.splice(from, 1);
  if (one !== undefined) next.splice(to, 0, one);
  return next;
};

/** Where an unsaved course waits when the session ends before it is saved. This tab only. */
export const DRAFT = 'masar-draft';
