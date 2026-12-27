export interface Phone {
  /** Shows one of the three example chats, message after message. */ show(
    which: number,
    lang: 'ar' | 'en',
  ): void;
}
export function mountPhone(host: HTMLElement, options: { signal: AbortSignal }): Phone;
