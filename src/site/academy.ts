import type { Words } from '../i18n.tsx';

/**
 * What the public site says about the academy. A section without real content is not shown.
 * A name, photo, project or review is added only with the consent of the person, or of the parent. Reviews are never invented.
 * Pictures go in `public/people/` and are written here as '/people/name.jpg'.
 */
export interface Academy {
  address?: { text: Words; map?: string };
  hours?: Words;
  social: { name: string; url: string }[];
  team: { name: Words; photo: string; about: Words }[];
  projects: { title: Words; picture: string; by: Words }[];
  reviews: { text: Words; by: Words }[];
}
export const ACADEMY: Academy = { social: [], team: [], projects: [], reviews: [] };
