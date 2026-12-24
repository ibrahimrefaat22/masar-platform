export function mountShelf(host: HTMLElement, options: { signal: AbortSignal }): void;
export function mountObject(host: HTMLElement, options: { object: string; signal: AbortSignal }): void;
export function mountDoorman(host: HTMLElement, options: { signal: AbortSignal }): { setShy(on: boolean): void };
