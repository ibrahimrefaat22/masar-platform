export function mountShelf(host: HTMLElement, options: { signal: AbortSignal }): void;
export function mountObject(
  host: HTMLElement,
  options: {
    object: string;
    /** How far the camera stands. 1 fills the frame. */ far?: number;
    signal: AbortSignal;
  },
): void;
export function mountBoard(
  host: HTMLElement,
  options: { signal: AbortSignal },
): { show(url: string | null): void };
