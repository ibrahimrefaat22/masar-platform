export function mountPeek(
  host: HTMLElement,
  card: HTMLElement,
  options: { signal: AbortSignal },
): {
  setShy(on: boolean): void;
  setSeen(on: boolean): void;
  watch(on: boolean): void;
  no(): void;
  arrive(): void;
};
