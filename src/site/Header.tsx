import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useLoad } from '../api.ts';
import { isHere } from '../here.ts';
import { useLanguage, type Words } from '../i18n.tsx';
import { Dialog, Icon, WhatsApp } from '../parts.tsx';
import { ACADEMY } from './academy.ts';
import { loadCourses } from './catalog.ts';

const SECTIONS: [id: string, label: Words][] = [['courses', ['الكورسات', 'Courses']], ['why', ['ليه مسار', 'Why Masar']], ['session', ['السيشن', 'The session']], ['play', ['جرّب', 'Try it']], ['parents', ['لولي الأمر', 'Parents']], ['faq', ['الأسئلة', 'Questions']]];

/** Links to the parts of the home page, from any public page. */
function Parts({ className }: { className?: string }) {
  const { t } = useLanguage(), path = useLocation().pathname, home = path !== '/privacy' && !path.startsWith('/courses/'), ready = !!useLoad(loadCourses).data?.length;
  return SECTIONS.filter(([id]) => id !== 'courses' || ready).map(([id, label]) => home ? <a key={id} className={className} href={`#${id}`}>{t(...label)}</a> : <Link key={id} className={className} to={`/#${id}`}>{t(...label)}</Link>);
}
const MyPage = ({ className }: { className?: string }) => {
  const { t } = useLanguage();
  return isHere() ? <Link className={className} viewTransition to="/home">{t('ارجع لصفحتي', 'Back to my page')}</Link> : <Link className={className} viewTransition to="/sign-in">{t('دخول المهندسين', 'Instructor sign-in')}</Link>;
};

export function Header() {
  const { lang, t, toggle } = useLanguage(), [open, setOpen] = useState(false);
  return <header className="bar">
    <Link to="/" aria-label={t('مسار، الصفحة الرئيسية', 'Masar, home page')}><img src="/logo.png" alt="" /></Link>
    <nav aria-label={t('أقسام الموقع', 'Sections')}>
      <Parts className="opt" />
      <button type="button" lang={lang === 'en' ? 'ar' : 'en'} onClick={toggle}>{lang === 'en' ? 'عربي' : 'English'}</button>
      {isHere() ? <Link className="cta" viewTransition to="/home">{t('صفحتي', 'My page')}</Link> : <WhatsApp className="cta wide">{t('واتساب', 'WhatsApp')}</WhatsApp>}
      <button type="button" className="burger" aria-haspopup="dialog" aria-label={t('المنيو', 'Menu')} onClick={() => setOpen(true)}><Icon name="menu" /></button>
    </nav>
    <WhatsApp className="float"><Icon name="chat" /><span className="vh">{t('كلّمنا على واتساب', 'Message us on WhatsApp')}</span></WhatsApp>
    {open && <Dialog className="menu" label={t('المنيو', 'Menu')} onClose={() => setOpen(false)}>
      {/* a link closes the menu and is then followed */}
      <div className="mhead"><img src="/logo.png" alt="" /><button type="button" aria-label={t('اقفل المنيو', 'Close the menu')} onClick={(e) => e.currentTarget.closest('dialog')!.close()}><Icon name="close" /></button></div>
      <nav onClick={(e) => { if ((e.target as Element).closest('a')) e.currentTarget.closest('dialog')!.close(); }}><Parts /><MyPage className="mine" /></nav>
      <WhatsApp className="btn">{t('كلّمنا على واتساب', 'Message us on WhatsApp')}</WhatsApp>
    </Dialog>}
  </header>;
}

export function Footer() {
  const { t, pick } = useLanguage(), { data: courses = [] } = useLoad(loadCourses), { address, hours, social } = ACADEMY;
  return <footer><div className="wrap">
    <div className="fcols">
      <div className="fmark"><img src="/logo.png" alt={t('أكاديمية مسار', 'Masar Academy')} /><p>{t('برمجة وروبوتكس ومنهج البكالوريا، من سن 6 لـ\u00a018.', 'Programming, robotics and the Baccalaureate curriculum, ages 6 to 18.')}</p></div>
      {courses.length > 0 && <nav aria-labelledby="f-courses"><h2 id="f-courses">{t('الكورسات', 'Courses')}</h2>{courses.map((c) => <Link key={c.id} viewTransition to={`/courses/${c.id}`}>{pick(c)[0]}</Link>)}</nav>}
      <nav aria-labelledby="f-site"><h2 id="f-site">{t('الموقع', 'The site')}</h2><Parts /></nav>
      <div><h2>{t('كلّمنا', 'Contact')}</h2><WhatsApp className="fline">{t('واتساب', 'WhatsApp')}</WhatsApp>{address && (address.map ? <a href={address.map} target="_blank" rel="noopener noreferrer">{t(...address.text)}</a> : <p>{t(...address.text)}</p>)}{hours && <p>{t(...hours)}</p>}{social.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a>)}</div>
    </div>
    <div className="fend"><span>© {new Date().getFullYear()} {t('أكاديمية مسار', 'Masar Academy')}</span><Link viewTransition to="/privacy">{t('الخصوصية', 'Privacy')}</Link><MyPage /></div>
  </div></footer>;
}
