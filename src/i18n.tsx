import { createContext, use, useCallback, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

export type Lang = 'ar' | 'en';
type Words = [ar: string, en: string];
interface Language {
  lang: Lang;
  t: (ar: string, en: string) => string;
  pick: <T>(pair: { ar: T; en: T }) => T;
  toggle: () => void;
}

const Context = createContext<Language | null>(null);
const KEY = 'masar-lang';
const ABOUT: Words = [
  'برمجة وروبوتكس ومنهج البكالوريا، من سن 6 لـ 18. أونلاين لايف أو في الأكاديمية.',
  'Programming, robotics and the Baccalaureate curriculum, ages 6 to 18. Live online or at the academy.',
];
const saved = (): Lang => {
  try {
    return localStorage.getItem(KEY) === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
};

/** Draws the change as one picture over the other, unless the visitor asked for less motion. */
export function transition(kind: Lang, change: () => void) {
  const root = document.documentElement;
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches)
    return change();
  root.dataset.vt = kind;
  const v = document.startViewTransition(() => flushSync(change));
  v.ready.catch(() => {});
  v.finished
    .catch(() => {})
    .then(() => {
      if (root.dataset.vt === kind) delete root.dataset.vt;
    });
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState(saved);
  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.querySelector<HTMLMetaElement>('meta[name=description]')!.content = ABOUT[+(lang === 'en')]!;
  }, [lang]);
  const toggle = useCallback(() => {
    const next = lang === 'en' ? 'ar' : 'en';
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private window: the choice lasts for this visit */
    }
    transition(next, () => setLang(next));
  }, [lang]);
  return (
    <Context value={{ lang, toggle, t: (ar, en) => (lang === 'en' ? en : ar), pick: (pair) => pair[lang] }}>
      {children}
    </Context>
  );
}

export function useLanguage() {
  const value = use(Context);
  if (!value) throw new Error('LanguageProvider is missing');
  return value;
}

/** The name of the open page in the browser tab. */
export function useTitle(ar: string, en: string) {
  const { t } = useLanguage();
  useEffect(() => {
    document.title = `${t(ar, en)} | ${t('أكاديمية مسار', 'Masar Academy')}`;
  }, [ar, en, t]);
}
export type { Words };
