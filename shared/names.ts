import type { FileKind, Sort } from '../src/staff/types.ts';

export interface Place {
  sort: Sort;
  kind: FileKind;
  term: number;
  unit: number;
  number: number;
  ar: string;
  en: string;
}

/** Reads where a homework, exam or review belongs from its file name, or returns null when the name is not known. */
export function place(file: string, term: number): Place | null {
  if (!term) return null;
  const at = (
    sort: Sort,
    kind: FileKind,
    unit: string,
    number: string | number,
    ar = '',
    en = '',
  ): Place => ({ sort, kind, term, unit: Number(unit), number: Number(number), ar, en });
  let m = /^Masar_(\d+)-(\d+)_.+_(Student_Homework|Teacher_Answer_Key)\.pdf$/.exec(file);
  if (m) return at('lesson', m[3] === 'Student_Homework' ? 'homework' : 'homework_answers', m[1]!, m[2]!);
  m =
    /^Sec\d_T(\d)_[UC](\d+)_(?:L(\d+)-(\d+)|Full_(?:Unit|Chapter))_(Offline_Exam_Student|Offline_Exam_Teacher_Key|Online_Exam_Teacher_Key)\.pdf$/.exec(
      file,
    );
  if (m) {
    if (Number(m[1]) !== term || (m[3] && m[3] !== m[2])) return null; // the name and its folder disagree
    const kind =
      m[5] === 'Offline_Exam_Student'
        ? 'exam'
        : m[5] === 'Offline_Exam_Teacher_Key'
          ? 'exam_answers'
          : 'online_exam_answers';
    return m[4] ? at('lesson', kind, m[2]!, m[4]) : at('exam', kind, m[2]!, 1);
  }
  m = /^Masar_Chapter_(\d+)_.+?(?:_Lessons?_(\d+)(?:_(to|and)_(\d+))?)?_(Questions|Answers)\.pdf$/.exec(file);
  if (m) {
    const [, unit, from, join, last, what] = m;
    const [ar, en] = !from
      ? ['الشابتر كله', 'the whole chapter']
      : !last
        ? [`درس ${from}`, `lesson ${from}`]
        : join === 'to'
          ? [`الدروس من ${from} لـ ${last}`, `lessons ${from} to ${last}`]
          : [`الدروس ${from} و${last}`, `lessons ${from} and ${last}`];
    return at('review', what === 'Questions' ? 'review' : 'review_answers', unit!, from ?? 1, ar, en);
  }
  return null;
}
