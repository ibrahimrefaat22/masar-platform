import { useCallback, useEffect, useState } from 'react';

export type CourseType = 'prog' | 'robot' | 'bac';
export interface Course {
  id: string;
  type: CourseType;
  ar: [name: string, about: string];
  en: [name: string, about: string];
  from: number;
  to: number;
  sessions: number | null;
  month: number;
  session: number;
  stops: { ar: string; en: string }[];
  preview: string[];
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
  }
}

export async function api<T>(
  method: 'GET' | 'POST' | 'PUT',
  path: string,
  body?: object | Blob,
  signal?: AbortSignal,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/${path}`, {
      method,
      signal,
      body: body instanceof Blob ? body : body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'offline');
  }
  const data = await res.json().catch(() => null);
  if (res.status === 401 && path !== 'sign-in') dispatchEvent(new Event('signed-out'));
  if (!res.ok) throw new ApiError(res.status, data?.error ?? 'unexpected');
  return data as T;
}
export const get = <T>(path: string) => api<T>('GET', path);
export const post = <T>(path: string, body: object = {}, signal?: AbortSignal) =>
  api<T>('POST', path, body, signal);

const seen = new Map<string, unknown>();
export const forgetSeen = () => seen.clear();

/** Loads when the page opens, and again on demand. `load` must be stable. With a `name`, what was seen before shows at once and is then refreshed. */
export function useLoad<T>(load: () => Promise<T>, name?: string) {
  const [state, setState] = useState<{ data?: T; error?: ApiError }>(() =>
    name && seen.has(name) ? { data: seen.get(name) as T } : {},
  );
  const again = useCallback(
    () =>
      load().then(
        (data) => {
          if (name) seen.set(name, data);
          setState({ data });
        },
        (error: ApiError) => setState((s) => ({ ...s, error })),
      ),
    [load, name],
  );
  useEffect(() => {
    void again();
    addEventListener('online', again);
    return () => removeEventListener('online', again);
  }, [again]);
  return { ...state, again };
}
