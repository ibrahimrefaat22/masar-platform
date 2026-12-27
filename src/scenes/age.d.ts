export type AgeIdea = 'balloons' | 'cake' | 'grow';
export interface AgeScene {
  setAge(age: number): void;
  setIdea(idea: AgeIdea): void;
}
export function mountAge(
  host: HTMLElement,
  options: { age: number; idea: AgeIdea; signal: AbortSignal },
): AgeScene;
