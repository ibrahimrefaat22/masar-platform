export function mountShelf(host: HTMLElement, options: { signal: AbortSignal }): void;
export function mountObject(host: HTMLElement, options: { object: string; signal: AbortSignal }): void;
export function mountBoard(host: HTMLElement, options: { signal: AbortSignal }): { show(url: string | null): void };
