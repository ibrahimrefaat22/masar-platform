import { useLanguage } from './i18n.tsx';

export function Broken() {
  const { t } = useLanguage();
  return (
    <main className="app wrap lone">
      <h1>{t('الصفحة ما اتحمّلتش', 'The page did not load')}</h1>
      <p>{t('راجع النت وحمّل الصفحة تاني.', 'Check your connection and load the page again.')}</p>
      <button type="button" className="btn" onClick={() => location.reload()}>
        {t('حمّل تاني', 'Load again')}
      </button>
    </main>
  );
}
