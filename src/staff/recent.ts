/** Where the teacher stopped in each lesson. It stays on this device and goes away with the sign-out. */
export interface Recent {
  id: string;
  slide: number;
  all: number;
}
const KEY = 'masar-recent';

export function recentLessons(): Recent[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Recent[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
export function remember(now: Recent) {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify([now, ...recentLessons().filter((r) => r.id !== now.id)].slice(0, 30)),
    );
  } catch {
    /* private window */
  }
}
export const forgetRecent = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* private window */
  }
};
