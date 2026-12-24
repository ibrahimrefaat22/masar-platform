import { useSearchParams } from 'react-router';
import { useLanguage } from '../i18n.tsx';
import { Segments } from '../parts.tsx';
import type { LibraryCourse } from './types.ts';

const unique = (list: number[]) => [...new Set(list)].sort((a, b) => a - b);
export const lessonCode = (l: { unit: number; number: number }) => `${l.unit}-${l.number}`;

/** The chosen grade, term and unit. They live in the address, so going back returns to the same place. */
export function usePicks(courses: LibraryCourse[]) {
  const [params, setParams] = useSearchParams();
  const course = courses.find((c) => c.id === params.get('course')) ?? courses[0]!;
  const terms = unique([1, 2, ...course.lessons.map((l) => l.term)]), term = terms.find((n) => n === Number(params.get('term'))) ?? 1;
  const inTerm = course.lessons.filter((l) => l.term === term), units = unique(inTerm.map((l) => l.unit)), unit = units.find((n) => n === Number(params.get('unit'))) ?? units[0];
  const set = (next: Record<string, string | number>) => setParams({ course: course.id, term: String(term), ...(unit ? { unit: String(unit) } : {}), ...Object.fromEntries(Object.entries(next).map(([k, v]) => [k, String(v)])) }, { replace: true, preventScrollReset: true });
  return { course, term, terms, inTerm, units, unit, set };
}

export function GradeAndTerm({ courses, picks }: { courses: LibraryCourse[]; picks: ReturnType<typeof usePicks> }) {
  const { t, lang } = useLanguage();
  return <div className="picks">
    <Segments label={t('الصف', 'Grade')} value={picks.course.id} onChange={(course) => picks.set({ course, unit: '' })} items={courses.map((c) => [c.id, c[lang].replace(/^(بكالوريا|Baccalaureate): ?/, '')])} />
    <Segments label={t('الترم', 'Term')} value={picks.term} onChange={(term) => picks.set({ term, unit: '' })} items={picks.terms.map((n) => [n, t(`ترم ${n}`, `Term ${n}`)])} />
  </div>;
}
export const useUnitName = () => { const { t } = useLanguage(); return (kind: 'unit' | 'chapter') => (kind === 'chapter' ? t('شابتر', 'Chapter') : t('وحدة', 'Unit')); };
export const useSlideCount = () => { const { t } = useLanguage(); return (n: number) => t(n > 2 && n < 11 ? `${n} سلايدز` : `${n} سلايد`, n === 1 ? '1 slide' : `${n} slides`); };
