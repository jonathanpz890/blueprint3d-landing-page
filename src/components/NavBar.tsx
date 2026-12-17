import { useEffect, useRef, useState } from 'react';
import { Globe, Menu, X } from 'lucide-react';
import { StudioLogo } from './StudioLogo';
import { useLanguage } from '../context/LanguageContext';
import { pagePath } from '../routes';

export function NavBar({
  currentPage,
  setCurrentPage,
}: {
  currentPage: string;
  setCurrentPage: (page: string) => void;
}) {
  const { language, t, toggleLanguage } = useLanguage();
  const he = language === 'he';
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const update = () => {
      if (scrollY > 65) header.current?.classList.add('compact');
      else if (scrollY < 15) header.current?.classList.remove('compact');
    };
    const close = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) setOpen(false);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    document.addEventListener('pointerdown', close);
    return () => {
      window.removeEventListener('scroll', update);
      document.removeEventListener('pointerdown', close);
    };
  }, []);
  const links = [
    ['showcase', t('navShowcase')],
    ['materials', he ? 'חומרים' : 'Materials'],
    ['modeling', he ? 'מידול' : 'Modeling'],
    ['products', he ? 'המוצרים שלנו' : 'Our products'],
    ['blog', t('navBlog')],
    ['contact', t('navContact')],
  ];
  function quote() {
    setOpen(false);
    if (currentPage === 'quote') window.scrollTo({ top: 0 });
    else setCurrentPage('quote');
  }
  return (
    <header
      ref={header}
      className="bp-header"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <div className="bp-width">
        <a
          href={currentPage === 'home' ? '#top' : '/'}
          aria-label={t('navHome')}
          onClick={() => setOpen(false)}
        >
          <StudioLogo />
        </a>
        <nav id="bp-menu" className={open ? 'bp-open' : ''}>
          {links.map(([key, label]) => (
            <a
              key={key}
              aria-current={key === currentPage ? 'page' : undefined}
              href={key === 'materials' ? '/#materials' : pagePath(key)}
              onClick={() => setOpen(false)}
            >
              {label}
            </a>
          ))}
          <button onClick={quote}>{t('navQuote')}</button>
        </nav>
        <button className="bp-language" onClick={toggleLanguage} aria-label={he ? 'English' : 'עברית'}>
          <Globe size={18} />
          {he ? 'EN' : 'HE'}
        </button>
        <button className="bp-action" onClick={quote}>
          {he ? 'הצעת מחיר' : 'Get a quote'}
        </button>
        <button
          ref={toggle}
          className="bp-menu-toggle"
          aria-label={he ? 'תפריט' : 'Menu'}
          aria-expanded={open}
          aria-controls="bp-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
