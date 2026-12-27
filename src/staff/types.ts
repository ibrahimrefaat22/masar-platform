export type Role = 'owner' | 'supervisor' | 'instructor';
export type FileKind =
  | 'slides'
  | 'homework'
  | 'homework_answers'
  | 'exam'
  | 'exam_answers'
  | 'online_exam_answers'
  | 'review'
  | 'review_answers'
  | 'preview';
/** A lesson, or papers for a whole unit. `form` is the Google Form of the online exam. */
export type Sort = 'lesson' | 'exam' | 'review';
export interface Me {
  id: string;
  name: string;
  role: Role;
  edits: string[];
}
export interface StoredFile {
  id: string;
  type: string;
  size: number;
}
export interface LessonLine {
  id: string;
  sort: Sort;
  form: string;
  term: number;
  unit: number;
  number: number;
  ar: string;
  en: string;
  files: Partial<Record<FileKind, number>>;
}
export interface LibraryCourse {
  id: string;
  type: string;
  ar: string;
  en: string;
  unit: 'unit' | 'chapter';
  lessons: LessonLine[];
}
export interface Lesson {
  id: string;
  sort: Sort;
  form: string;
  course: string;
  courseAr: string;
  courseEn: string;
  unitName: 'unit' | 'chapter';
  term: number;
  unit: number;
  number: number;
  ar: string;
  en: string;
  files: Partial<Record<FileKind, StoredFile[]>>;
}
export interface Shown {
  id: string;
  term: number;
  unit: number;
  number: number;
  ar: string;
  en: string;
  display: 'images';
  version: string | null;
  slides: StoredFile[];
}
export interface Version {
  id: string;
  number: number;
  current: boolean;
  at: string;
  by: string | null;
  pages: StoredFile[];
}

export const FILE_NAMES: Record<Exclude<FileKind, 'preview'>, [ar: string, en: string]> = {
  slides: ['السلايدز', 'Slides'],
  homework: ['واجب الطالب', 'Student homework'],
  homework_answers: ['إجابة الواجب', 'Homework answers'],
  exam: ['الامتحان', 'Exam'],
  exam_answers: ['إجابة الامتحان', 'Exam answers'],
  online_exam_answers: ['إجابة الأونلاين', 'Online exam answers'],
  review: ['المراجعة', 'Review'],
  review_answers: ['إجابة المراجعة', 'Review answers'],
};
export const KINDS: Record<Sort, Exclude<FileKind, 'preview'>[]> = {
  lesson: ['slides', 'homework', 'homework_answers', 'exam', 'exam_answers', 'online_exam_answers'],
  exam: ['exam', 'exam_answers', 'online_exam_answers'],
  review: ['review', 'review_answers'],
};
