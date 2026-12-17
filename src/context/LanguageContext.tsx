import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '../utils/i18n';

type Language = 'en' | 'he';
type Direction = 'ltr' | 'rtl';

interface LanguageContextType {
  language: Language;
  direction: Direction;
  t: (key: keyof typeof translations['en']) => string;
  formatPrice: (ilsAmount: number) => string;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Try to read from localStorage or default to Hebrew ('he') as requested "make it in hebrew as well"
  const [language, setLangState] = useState<Language>(() => {
    return document.documentElement.lang === 'en' ? 'en' : 'he';
  });

  const direction: Direction = language === 'he' ? 'rtl' : 'ltr';

  useEffect(() => {
    try { localStorage.setItem('print3d-lang', language); } catch { /* Language still applies to this page. */ }
    // Dynamically update the html tag direction and lang attribute
    document.documentElement.dir = direction;
    document.documentElement.lang = language;
  }, [language, direction]);

  const setLanguage = (lang: Language) => {
    setLangState(lang);
  };

  const toggleLanguage = () => {
    setLangState((prev) => (prev === 'en' ? 'he' : 'en'));
  };

  const formatPrice = (ilsAmount: number): string =>
    new Intl.NumberFormat(language === 'he' ? 'he-IL' : 'en-US', {
      style: 'currency',
      currency: 'ILS',
    }).format(ilsAmount);

  const t = (key: keyof typeof translations['en']): string => {
    const dict = translations[language] || translations['en'];
    // Fallback to English translation if key is missing
    return (dict[key] || translations['en'][key] || key) as string;
  };

  return (
    <LanguageContext.Provider value={{ language, direction, t, formatPrice, setLanguage, toggleLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

// The provider and its hook share a private context.
// eslint-disable-next-line react-refresh/only-export-components
export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
