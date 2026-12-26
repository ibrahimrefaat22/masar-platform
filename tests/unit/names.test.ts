import { expect, test } from 'vitest';
import { place } from '../../tools/names.ts';

test.each([
  ['Masar_2-1_Any_Title_Student_Homework.pdf', 1, 'lesson homework 2-1'],
  ['Masar_6-10_Any_Title_Teacher_Answer_Key.pdf', 1, 'lesson homework_answers 6-10'],
  ['Sec2_T2_U5_L5-3_Offline_Exam_Student.pdf', 2, 'lesson exam 5-3'],
  ['Sec2_T2_U5_L5-3_Offline_Exam_Teacher_Key.pdf', 2, 'lesson exam_answers 5-3'],
  ['Sec2_T2_U5_L5-3_Online_Exam_Teacher_Key.pdf', 2, 'lesson online_exam_answers 5-3'],
  ['Sec2_T1_U4_Full_Unit_Offline_Exam_Student.pdf', 1, 'exam exam 4-1'],
  ['Masar_Chapter_6_Any_Title_Lessons_8_and_10_Questions.pdf', 1, 'review review 6-8'],
  ['Masar_Chapter_1_Any_Title_Answers.pdf', 1, 'review review_answers 1-1'],
])('%s', (file, term, where) => { const p = place(file, term)!; expect(`${p.sort} ${p.kind} ${p.unit}-${p.number}`).toBe(where); });

test('a name that disagrees with its folder, or is not known, has no place', () => {
  expect(place('Sec2_T2_U5_L5-3_Offline_Exam_Student.pdf', 1)).toBeNull();
  expect(place('Sec2_T1_U5_L4-3_Offline_Exam_Student.pdf', 1)).toBeNull();
  expect(place('Lesson1-1_Student_Book_AR.pdf', 1)).toBeNull();
  expect(place('Masar_2-1_Any_Title_Student_Homework.pdf', NaN)).toBeNull();
});
