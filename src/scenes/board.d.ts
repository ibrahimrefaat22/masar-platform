export type Command = 'f' | 'r' | 'l';
export interface Board {
  run(program: Command[], onStep: (index: number) => void): Promise<'win' | 'stop' | 'bump'>;
}
export function mountBoard(host: HTMLElement, options: { signal: AbortSignal }): Board;
