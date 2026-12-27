export function mountOpening(
  host: HTMLElement,
  options: {
    /** The letters are in place from the start. */ again?: boolean;
    /** The scene has said its part, and the words may come. */ onTold?(): void;
    signal: AbortSignal;
  },
): void;
