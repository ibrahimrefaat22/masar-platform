import type { CourseType } from '../api.ts';
export const TYPES: Record<CourseType, [ar: string, en: string]> = {
  prog: ['برمجة', 'Programming'],
  robot: ['روبوتكس', 'Robotics'],
  bac: ['بكالوريا', 'Baccalaureate'],
};
