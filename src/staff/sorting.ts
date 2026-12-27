import { place, type Place } from '../../shared/names.ts';
import type { LessonLine, LibraryCourse } from './types.ts';

export const LARGEST_PDF = 20 * 1024 * 1024;
/** Why a file cannot go up as it is. */
export type Why = 'picture' | 'type' | 'large' | 'name' | 'grade' | 'lesson' | 'twice';
export interface Spot {
  course: LibraryCourse;
  at: Place;
  line?: LessonLine;
}
export interface Sorted {
  spot?: Spot;
  why?: Why;
  odd?: boolean;
}

export const spotKey = ({ course, at }: Spot) =>
  `${course.id} ${at.sort} ${at.term}/${at.unit}-${at.number} ${at.kind}`;
export const lineOf = (course: LibraryCourse, at: Pick<Place, 'sort' | 'term' | 'unit' | 'number'>) =>
  course.lessons.find(
    (l) => l.sort === at.sort && l.term === at.term && l.unit === at.unit && l.number === at.number,
  );
const words = (s: string) => new Set(s.toLowerCase().match(/[a-z]{4,}/g) ?? []);

/** Finds where one file belongs: from its name first, then the folders it came in, then the grade and term that are open. */
export function sortFile(
  file: { name: string; type: string; size: number },
  path: string,
  courses: LibraryCourse[],
  open: { course: LibraryCourse; term: number },
): Sorted {
  if (file.type.startsWith('image/')) return { why: 'picture' };
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) return { why: 'type' };
  if (file.size > LARGEST_PDF) return { why: 'large' };
  const grade = /^Sec(\d)_/i.exec(file.name)?.[1] ?? /(?:^|\/)sec ?(\d)(?=\/)/i.exec(path)?.[1],
    course = grade ? courses.find((c) => c.type === 'bac' && c.id.endsWith(grade)) : open.course;
  if (!course) return { why: 'grade' };
  const at = place(
    file.name,
    Number(/(?:^|\/)term ?(\d)(?=\/)/i.exec(path)?.[1] ?? /^Sec\d_T(\d)_/i.exec(file.name)?.[1] ?? open.term),
  );
  if (!at) return { why: 'name' };
  const line = lineOf(course, at);
  if (!line && at.sort === 'lesson') return { why: 'lesson' };
  // homework names carry the title and not the grade: a title with no word in common is probably from another grade
  const title = /^Masar_\d+-\d+_(.+)_(?:Student_Homework|Teacher_Answer_Key)\.pdf$/.exec(file.name)?.[1],
    own = words(line?.en ?? '');
  return {
    spot: { course, at, line },
    odd: !!title && !grade && own.size > 0 && ![...words(title)].some((w) => own.has(w)),
  };
}

/** Everything that was dropped, folders too, each with the path it came in. */
export async function dropped(data: DataTransfer): Promise<{ file: File; path: string }[]> {
  const out: { file: File; path: string }[] = [],
    roots = [...data.items].map((i) => i.webkitGetAsEntry?.()).filter((e) => !!e),
    loose = [...data.files];
  if (!roots.length) return loose.map((file) => ({ file, path: file.name }));
  const walk = async (entry: FileSystemEntry): Promise<void> => {
    if (entry.isFile)
      return new Promise((done) =>
        (entry as FileSystemFileEntry).file(
          (file) => {
            out.push({ file, path: entry.fullPath.slice(1) });
            done();
          },
          () => done(),
        ),
      );
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    // it answers with at most a hundred at a time
    for (;;) {
      const some = await new Promise<FileSystemEntry[]>((done) => reader.readEntries(done, () => done([])));
      if (!some.length) return;
      for (const e of some) await walk(e);
    }
  };
  for (const root of roots) await walk(root);
  return out.filter(({ file }) => !file.name.startsWith('.'));
}
