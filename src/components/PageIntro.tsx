import type { ReactNode } from 'react';
import { SupportEmail } from './SupportEmail';
import { useLanguage } from '../context/LanguageContext';
import { Comparison } from '../pages/home/Graphics';

export function PageIntro({
  title,
  description,
  art,
  children,
}: {
  title: string;
  description: string;
  art: 'quote' | 'model' | 'contact' | 'gallery' | 'explore' | 'blog' | 'store';
  children?: ReactNode;
}) {
  const { language } = useLanguage();
  return (
    <header className={'studio-intro intro-' + art}>
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
        {children}
      </div>
      {art === 'model' ? (
        <Comparison />
      ) : art === 'gallery' ? (
        <div className="studio-samples" aria-hidden="true">
          {['vase', 'bracket', 'lamp'].map((k) => (
            <img key={k} src={'/home/' + k + '.webp'} alt="" />
          ))}
        </div>
      ) : art === 'contact' ? (
        <div className="studio-direct">
          <a href="tel:+972508755548" dir="ltr">
            050-8755548
          </a>
          <SupportEmail />
          <small>{language === 'he' ? 'תל אביב, ישראל' : 'Tel Aviv, Israel'}</small>
        </div>
      ) : (
        <div className="studio-art" aria-hidden="true">
          <div
            className="bp-icon"
            style={{
              backgroundPosition:
                { quote: '100%', explore: '66.667%', blog: '33.333%', store: '0%' }[art] + ' center',
            }}
          />
        </div>
      )}
    </header>
  );
}
