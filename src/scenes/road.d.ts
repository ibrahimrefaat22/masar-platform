import type { Lang } from '../i18n.tsx';
export interface Road {
  goTo(station: number): void;
  /** Drives to the next (1) or the previous (-1) station. */ step(by: 1 | -1): void;
  setLang(lang: Lang): void;
}
export function mountRoad(
  trip: HTMLElement,
  options: { lang: Lang; onNear(station: number): void; signal: AbortSignal },
): Road;
