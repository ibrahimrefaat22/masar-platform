import { Link } from 'react-router';
import { isHere } from '../here.ts';
import { useLanguage } from '../i18n.tsx';
import { WhatsApp } from '../parts.tsx';

export function Header({ sections }: { sections?: [id: string, label: string][] }) {
  const { lang, t, toggle } = useLanguage();
  return <header className="bar">
    <Link to="/" aria-label={t('مسار، الصفحة الرئيسية', 'Masar, home page')}><img src="/logo.png" alt="" /></Link>
    <nav>
      {sections?.map(([id, label]) => <a key={id} className="opt" href={`#${id}`}>{label}</a>)}
      <button type="button" lang={lang === 'en' ? 'ar' : 'en'} onClick={toggle}>{lang === 'en' ? 'عربي' : 'English'}</button>
      {isHere() ? <Link className="cta" viewTransition to="/home">{t('صفحتي', 'My page')}</Link> : <WhatsApp className="cta">{t('واتساب', 'WhatsApp')}</WhatsApp>}
    </nav>
  </header>;
}

export function Footer() {
  const { t } = useLanguage();
  return <footer><div className="wrap"><img src="/logo.png" alt={t('أكاديمية مسار', 'Masar Academy')} />{isHere() ? <Link viewTransition to="/home">{t('ارجع لصفحتي', 'Back to my page')}</Link> : <Link viewTransition to="/sign-in">{t('دخول المهندسين', 'Instructor sign-in')}</Link>}</div></footer>;
}
