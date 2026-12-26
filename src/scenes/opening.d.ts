export type OpeningIdea = 'academy' | 'workshop' | 'wish';
export type Wish = 'game' | 'web' | 'robot' | 'ai';
export interface Opening { /** Takes the robot apart, and it builds itself again. */ again(): void; wish(what: Wish): void }
export function mountOpening(host: HTMLElement, options: { idea: OpeningIdea; wish: Wish; signal: AbortSignal }): Opening;
