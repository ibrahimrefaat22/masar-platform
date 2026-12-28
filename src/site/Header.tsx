import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useLoad } from '../api.ts';
import { isHere } from '../here.ts';
import { useLanguage, type Words } from '../i18n.tsx';
import { Dialog, Icon, WhatsApp } from '../parts.tsx';
import { ACADEMY } from './academy.ts';
import { ARRIVED, loadCourses } from './catalog.ts';

/** The bar holds the main pages only. The menu of a phone and the footer hold them all. */
const PAGES: [path: string, label: Words, extra?: true][] = [
  ['/', ['الرئيسية', 'Home']],
  ['/about', ['عن مسار', 'About']],
  ['/courses', ['الكورسات', 'Courses']],
  ['/baccalaureate', ['البكالوريا', 'Baccalaureate']],
  ['/parents', ['أولياء الأمور', 'Parents'], true],
  ['/faq', ['الأسئلة الشائعة', 'Common questions'], true],
  ['/contact', ['تواصل معنا', 'Contact']],
];

/** Links to the public pages. The open one is marked with `aria-current`. */
function Pages({ main = false }: { main?: boolean }) {
  const { t } = useLanguage();
  return PAGES.filter(([, , extra]) => !main || !extra).map(([path, label]) => (
    <NavLink key={path} to={path} end={path === '/'} viewTransition>
      {t(...label)}
    </NavLink>
  ));
}

function MyPage({ className }: { className?: string }) {
  const { t } = useLanguage();
  return isHere() ? (
    <Link className={className} viewTransition to="/home">
      {t('ارجع لصفحتي', 'Back to my page')}
    </Link>
  ) : (
    <Link className={className} viewTransition to="/sign-in">
      {t('دخول المهندسين', 'Instructor sign-in')}
    </Link>
  );
}

export function Header() {
  const { lang, t, toggle } = useLanguage(),
    [open, setOpen] = useState(false),
    { key } = useLocation();
  // Back on a phone does not leave the menu over another page
  useEffect(() => setOpen(false), [key]);
  return (
    <header className="bar">
      <Link to="/" viewTransition aria-label={t('مسار، الصفحة الرئيسية', 'Masar, home page')}>
        <img src="/logo.png" alt="" />
      </Link>
      <nav aria-label={t('صفحات الموقع', 'Pages')}>
        <div className="opt links">
          <Pages main />
        </div>
        <button type="button" lang={lang === 'en' ? 'ar' : 'en'} onClick={toggle}>
          {lang === 'en' ? 'عربي' : 'English'}
        </button>
        {!isHere() && (
          <Link className="opt door" viewTransition to="/sign-in">
            <Icon name="person" />
            <span className="vh">{t('دخول المهندسين', 'Instructor sign-in')}</span>
          </Link>
        )}
        {isHere() ? (
          <Link className="cta" viewTransition to="/home">
            {t('صفحتي', 'My page')}
          </Link>
        ) : (
          <WhatsApp className="cta wide">{t('واتساب', 'WhatsApp')}</WhatsApp>
        )}
        <button
          type="button"
          className="burger"
          aria-haspopup="dialog"
          aria-label={t('المنيو', 'Menu')}
          onClick={() => setOpen(true)}
        >
          <Icon name="menu" />
        </button>
      </nav>
      <WhatsApp className="float">
        <Icon name="chat" />
        <span className="vh">{t('كلّمنا على واتساب', 'Message us on WhatsApp')}</span>
      </WhatsApp>
      {open && (
        <Dialog className="menu" label={t('المنيو', 'Menu')} onClose={() => setOpen(false)}>
          {/* a link closes the menu and is then followed */}
          <div className="mhead">
            <img src="/logo.png" alt="" />
            <button
              type="button"
              aria-label={t('اقفل المنيو', 'Close the menu')}
              onClick={(e) => e.currentTarget.closest('dialog')!.close()}
            >
              <Icon name="close" />
            </button>
          </div>
          <nav
            aria-label={t('صفحات الموقع', 'Pages')}
            onClick={(e) => {
              if ((e.target as Element).closest('a')) e.currentTarget.closest('dialog')!.close();
            }}
          >
            <Pages />
            <MyPage className="mine" />
          </nav>
          <WhatsApp className="btn">{t('كلّمنا على واتساب', 'Message us on WhatsApp')}</WhatsApp>
        </Dialog>
      )}
    </header>
  );
}

/** Address, hours and accounts. Empty until the academy sends them. */
export function Details() {
  const { t } = useLanguage(),
    { address, hours, social } = ACADEMY;
  return (
    <>
      {address &&
        (address.map ? (
          <a href={address.map} target="_blank" rel="noopener noreferrer">
            {t(...address.text)}
          </a>
        ) : (
          <p>{t(...address.text)}</p>
        ))}
      {hours && <p>{t(...hours)}</p>}
      {social.map((s) => (
        <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
          {s.name}
        </a>
      ))}
    </>
  );
}

export function Footer() {
  const { t, pick } = useLanguage(),
    { data: courses = [], again } = useLoad(loadCourses, 'courses');
  // the page asked again and got them
  useEffect(() => {
    addEventListener(ARRIVED, again);
    return () => removeEventListener(ARRIVED, again);
  }, [again]);
  return (
    <footer>
      <div className="wrap">
        <div className="fcols">
          <div className="fmark">
            <img src="/logo.png" alt={t('أكاديمية مسار', 'Masar Academy')} />
            <p>
              {t(
                'برمجة وروبوتكس ومنهج البكالوريا، من سن 6 لـ\u00a018.',
                'Programming, robotics and the Baccalaureate curriculum, ages 6 to 18.',
              )}
            </p>
          </div>
          <nav aria-labelledby="f-site">
            <h2 id="f-site">{t('الموقع', 'The site')}</h2>
            <Pages />
          </nav>
          {courses.length > 0 && (
            <nav aria-labelledby="f-courses">
              <h2 id="f-courses">{t('الكورسات', 'Courses')}</h2>
              {courses.map((c) => (
                <Link key={c.id} viewTransition to={`/courses/${c.id}`}>
                  {pick(c)[0]}
                </Link>
              ))}
            </nav>
          )}
          <div>
            <h2>{t('كلّمنا', 'Talk to us')}</h2>
            <WhatsApp className="fline">{t('واتساب', 'WhatsApp')}</WhatsApp>
            <Details />
          </div>
        </div>
        <div className="fend">
          <span>
            © {new Date().getFullYear()} {t('أكاديمية مسار', 'Masar Academy')}
          </span>
          <Link viewTransition to="/privacy">
            {t('الخصوصية', 'Privacy')}
          </Link>
          <MyPage />
        </div>
      </div>
    </footer>
  );
}
