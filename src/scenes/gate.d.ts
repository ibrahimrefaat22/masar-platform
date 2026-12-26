interface Robot { setShy(on: boolean): void; setSeen(on: boolean): void; watch(on: boolean): void; no(): void }
export function mountScreen(host: HTMLElement, panel: HTMLElement, options: { signal: AbortSignal }): Robot & { arrive(slide: string | null): Promise<void> };
export function mountPeek(host: HTMLElement, panel: HTMLElement, options: { signal: AbortSignal }): Robot & { arrive(): void };
