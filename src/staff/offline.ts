/** Keeps lessons in the browser, so teaching goes on without internet. */
import { ApiError, post } from '../api.ts';
import type { Shown } from './types.ts';

const LESSONS = 'masar-lessons',
  APP = 'masar-app',
  KEEP = 12;
const infoKey = (id: string) => `/kept/${id}`,
  slideKey = (id: string) => `/media/${id}`;
const info = async (cache: Cache, id: string) =>
  (await cache.match(infoKey(id)))?.json() as Promise<Shown | undefined>;

export const forgetLessons = () => ('caches' in window ? caches.delete(LESSONS) : Promise.resolve(false));

export async function keptLessons(): Promise<Shown[]> {
  const cache = await caches.open(LESSONS),
    keys = (await cache.keys()).map((r) => new URL(r.url).pathname).filter((p) => p.startsWith('/kept/'));
  return Promise.all(keys.map(async (k) => (await cache.match(k))!.json() as Promise<Shown>));
}

/** Saves the files the app itself needs, so a reload works offline too. After a release an old tab keeps what is already saved. */
async function keepApp() {
  if (import.meta.env.DEV) return;
  const running = document.querySelector<HTMLScriptElement>('script[type=module][src]')!.getAttribute('src')!,
    page = await fetch('/', { cache: 'no-cache' }).then((r) => r.text());
  if (!page.includes(running)) return;
  const cache = await caches.open(APP),
    files = [
      '/',
      '/logo.png',
      ...new Set(
        performance
          .getEntriesByType('resource')
          .map((r) => new URL(r.name))
          .filter((u) => u.origin === location.origin && u.pathname.startsWith('/assets/'))
          .map((u) => u.pathname),
      ),
    ];
  await cache.addAll(files);
  for (const old of await cache.keys())
    if (!files.includes(new URL(old.url).pathname)) await cache.delete(old);
}

async function dropOld(cache: Cache, newest: string) {
  const all = (await cache.keys())
    .map((r) => new URL(r.url).pathname)
    .filter((p) => p.startsWith('/kept/') && p !== infoKey(newest));
  for (const key of all.slice(0, Math.max(0, all.length - KEEP + 1))) await cache.delete(key);
  const used = new Set((await keptLessons()).flatMap((l) => l.slides.map((s) => slideKey(s.id))));
  for (const r of await cache.keys()) {
    const p = new URL(r.url).pathname;
    if (p.startsWith('/media/') && !used.has(p)) await cache.delete(r);
  }
}

/**
 * Downloads every slide of a lesson, then marks it as ready. The mark is written last,
 * so a lesson that is marked is always complete.
 */
export function keepLesson(
  id: string,
  onProgress: (done: number, all: number) => void,
  signal?: AbortSignal,
): Promise<Shown> {
  // one download at a time over all tabs, so that no clean-up removes the slides another one is saving
  return navigator.locks.request(LESSONS, { signal }, () =>
    download(id, onProgress, signal),
  ) as Promise<Shown>;
}

async function download(
  id: string,
  onProgress: (done: number, all: number) => void,
  signal?: AbortSignal,
): Promise<Shown> {
  const lesson = await post<Shown | null>('present', { lesson: id }, signal);
  if (!lesson) throw new ApiError(404, 'no_lesson');
  const cache = await caches.open(LESSONS),
    all = lesson.slides.length;
  let done = 0;
  onProgress(0, all);
  const waiting = [...lesson.slides];
  const worker = async () => {
    for (let s = waiting.shift(); s; s = waiting.shift()) {
      if (!(await cache.match(slideKey(s.id)))) {
        const res = await fetch(slideKey(s.id), { signal }).catch((e) => {
          throw signal?.aborted ? e : new ApiError(0, 'offline');
        });
        if (!res.ok) throw new ApiError(res.status, 'unexpected');
        const data = await res.blob();
        if (data.size !== s.size) throw new ApiError(0, 'offline');
        await cache
          .put(slideKey(s.id), new Response(data, { headers: { 'content-type': s.type } }))
          .catch(() => {
            throw new ApiError(0, 'storage_full');
          });
      }
      onProgress(++done, all);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (all) {
    await keepApp().catch(() => {
      throw new ApiError(0, 'offline');
    });
    signal?.throwIfAborted();
    await cache.delete(infoKey(id));
    await cache.put(infoKey(id), Response.json(lesson));
    await dropOld(cache, id);
    void navigator.storage?.persist?.();
  }
  return lesson;
}

/** The kept lesson with its pictures, or null when it is not complete here. */
export async function openKept(id: string): Promise<{ lesson: Shown; pictures: Blob[] } | null> {
  const cache = await caches.open(LESSONS),
    lesson = await info(cache, id);
  if (!lesson) return null;
  const pictures = await Promise.all(
    lesson.slides.map(async (s) => (await cache.match(slideKey(s.id)))?.blob()),
  );
  return pictures.every((p) => p !== undefined) ? { lesson, pictures: pictures as Blob[] } : null;
}

export const startServiceWorker = () => {
  if ('serviceWorker' in navigator && !import.meta.env.DEV) void navigator.serviceWorker.register('/sw.js');
};
