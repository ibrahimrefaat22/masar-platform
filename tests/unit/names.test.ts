import { expect, test } from 'vitest';
import { place } from '../../shared/names.ts';
import { sortFile } from '../../src/staff/sorting.ts';
import type { LibraryCourse } from '../../src/staff/types.ts';

test.each([
  ['Masar_2-1_Any_Title_Student_Homework.pdf', 1, 'lesson homework 2-1'],
  ['Masar_6-10_Any_Title_Teacher_Answer_Key.pdf', 1, 'lesson homework_answers 6-10'],
  ['Sec2_T2_U5_L5-3_Offline_Exam_Student.pdf', 2, 'lesson exam 5-3'],
  ['Sec2_T2_U5_L5-3_Offline_Exam_Teacher_Key.pdf', 2, 'lesson exam_answers 5-3'],
  ['Sec2_T2_U5_L5-3_Online_Exam_Teacher_Key.pdf', 2, 'lesson online_exam_answers 5-3'],
  ['Sec2_T1_U4_Full_Unit_Offline_Exam_Student.pdf', 1, 'exam exam 4-1'],
  ['Masar_Chapter_6_Any_Title_Lessons_8_and_10_Questions.pdf', 1, 'review review 6-8'],
  ['Masar_Chapter_1_Any_Title_Answers.pdf', 1, 'review review_answers 1-1'],
])('%s', (file, term, where) => {
  const p = place(file, term)!;
  expect(`${p.sort} ${p.kind} ${p.unit}-${p.number}`).toBe(where);
});

test('a name that disagrees with its folder, or is not known, has no place', () => {
  expect(place('Sec2_T2_U5_L5-3_Offline_Exam_Student.pdf', 1)).toBeNull();
  expect(place('Sec2_T1_U5_L4-3_Offline_Exam_Student.pdf', 1)).toBeNull();
  expect(place('Lesson1-1_Student_Book_AR.pdf', 1)).toBeNull();
  expect(place('Masar_2-1_Any_Title_Student_Homework.pdf', NaN)).toBeNull();
});

const line = (unit: number, number: number, en: string) => ({
  id: `${unit}-${number}`,
  sort: 'lesson' as const,
  form: '',
  term: 2,
  unit,
  number,
  ar: '',
  en,
  files: {},
});
const bac = (n: number, lessons: LibraryCourse['lessons']): LibraryCourse => ({
  id: `bac${n}`,
  type: 'bac',
  ar: '',
  en: '',
  unit: 'unit',
  lessons,
});
const first = bac(1, [line(2, 1, 'Computer Networks')]),
  second = bac(2, [line(2, 1, 'Encryption and Authentication')]);
const sorted = (name: string, path = name, type = 'application/pdf', courses = [first, second]) =>
  sortFile({ name, type, size: 10 }, path, courses, { course: first, term: 2 });

test('a dropped file finds its grade from its name, then its folder, then what is open', () => {
  expect(sorted('Sec2_T2_U2_L2-1_Offline_Exam_Student.pdf').spot?.course.id).toBe('bac2');
  expect(
    sorted('Masar_2-1_X_Student_Homework.pdf', 'sec 2/term 2/L2.1/Masar_2-1_X_Student_Homework.pdf').spot
      ?.course.id,
  ).toBe('bac2');
  expect(sorted('Masar_2-1_Networks_Student_Homework.pdf')).toMatchObject({
    spot: { course: { id: 'bac1' }, at: { term: 2, kind: 'homework' } },
    odd: false,
  });
});
test('a file that may be wrong says why', () => {
  expect(sorted('Masar_2-1_Encryption_Student_Homework.pdf').odd).toBe(true);
  expect(sorted('Sec2_T2_U2_L2-1_Offline_Exam_Student.pdf', undefined, undefined, [first]).why).toBe('grade');
  expect(sorted('Sec1_T2_U9_L9-1_Offline_Exam_Student.pdf').why).toBe('lesson');
  expect(sorted('Sec1_T2_U9_Full_Unit_Offline_Exam_Student.pdf').why).toBeUndefined();
  expect(sorted('notes.pdf').why).toBe('name');
  expect(sorted('1.png', undefined, 'image/png').why).toBe('picture');
  expect(sorted('a.docx', undefined, 'application/msword').why).toBe('type');
});
