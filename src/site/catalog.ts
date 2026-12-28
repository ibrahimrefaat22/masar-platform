import { get, type Course, type CourseType } from '../api.ts';

let kept: Promise<Course[]> | undefined,
  failed = false;
/** Sent when the courses come after a request that failed. */
export const ARRIVED = 'masar-courses';
/** Published courses, asked for once per visit. A failed request is tried again next time. */
export const loadCourses = () =>
  (kept ??= get<Course[]>('courses').then(
    (courses) => {
      if (failed) queueMicrotask(() => dispatchEvent(new Event(ARRIVED)));
      failed = false;
      return courses;
    },
    (e) => {
      kept = undefined;
      failed = true;
      throw e;
    },
  ));

/** After the owner changes a course, the site asks again. */
export const forgetCourses = () => {
  kept = undefined;
};

const KNOWN: Record<string, [object: string, look: string]> = {
  scratch: ['scratch', 'pale'],
  robotics: ['robotics', 'ink'],
  web: ['web', 'stone'],
  python: ['python', 'olive'],
  ai: ['ai', 'pale'],
  bac1: ['bac1', 'ink'],
  bac2: ['bac2', 'olive'],
};
const BY_TYPE: Record<CourseType, [string, string]> = {
  prog: ['web', 'stone'],
  robot: ['robotics', 'pale'],
  bac: ['bac1', 'olive'],
};
/** The 3D object and color of a course. A new course borrows those of its type. */
export const lookOf = (c: Pick<Course, 'id' | 'type'>) => KNOWN[c.id] ?? BY_TYPE[c.type];

export const suits = (c: Course, age: number | null, type: CourseType | 'all') =>
  (type === 'all' || c.type === type) && (age === null || (age >= c.from && age <= c.to));

/** The three courses nearest in age. Those that the same student can take, and those of the same type, come first. */
export const near = (courses: Course[], to: Course) => {
  const gap = (c: Course) =>
    Math.abs(c.from - to.from) + (c.type === to.type ? 0 : 3) + (c.from <= to.to && c.to >= to.from ? 0 : 6);
  return courses
    .filter((c) => c.id !== to.id)
    .sort((a, b) => gap(a) - gap(b))
    .slice(0, 3);
};

/** The grade alone, from the name of a Baccalaureate course: "Baccalaureate: first secondary" gives "First secondary". */
export const shortName = (name: string) => {
  const s = name.split(':').pop()!.trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};
