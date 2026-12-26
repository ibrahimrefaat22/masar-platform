export type OpeningIdea = 'letters' | 'night' | 'academy' | 'workshop' | 'wish';
export type Wish = 'game' | 'web' | 'robot' | 'ai';
export interface Opening { /** Takes the robot apart, and it builds itself again. */ again(): void; wish(what: Wish): void }
export function mountOpening(host: HTMLElement, options: { idea: OpeningIdea; wish: Wish; /** The scene has said its part, and the words may come. */ onTold?(): void; signal: AbortSignal }): Opening;
