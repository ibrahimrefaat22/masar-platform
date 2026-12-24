import type { Lang } from '../i18n.tsx';
export interface Road { goTo(station: number): void; setLang(lang: Lang): void }
export function mountRoad(trip: HTMLElement, options: { lang: Lang; onNear(station: number): void; signal: AbortSignal }): Road;
