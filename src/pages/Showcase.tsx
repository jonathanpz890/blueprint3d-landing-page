import { PageIntro } from '../components/PageIntro';
import type { GalleryItem } from './management/types';
import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Tag } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { API_BASE } from '../utils/api';

interface ShowcaseProps {
  setCurrentPage: (page: string) => void;
}

interface PrintItem {
  id: string | number;
  title: string;
  images: string[];
  description: string;
}

export const Showcase: React.FC<ShowcaseProps> = ({ setCurrentPage }) => {
  const [dbItems, setDbItems] = useState<PrintItem[]>([]);
  const [galleryState, setGalleryState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [activeImages, setActiveImages] = useState<Record<string | number, number>>({});
  const { t, language, direction } = useLanguage();

  useEffect(() => {
    const controller = new AbortController();
    const fetchShowcase = async () => {
      try {
        setGalleryState('loading');
        const res = await fetch(`${API_BASE}/gallery`, { signal: controller.signal });
        if (!res.ok) throw new Error('API failed');
        const json = await res.json();
        if (!json.success || !Array.isArray(json.data)) throw new Error('Invalid gallery response');
        const formatted: PrintItem[] = (json.data as GalleryItem[]).map((g) => ({
          id: g.id,
          title: language === 'he' ? g.titleHe : g.titleEn,
          images: g.imageUrls?.length ? g.imageUrls : g.imageUrl ? [g.imageUrl] : [],
          description: language === 'he' ? g.descHe : g.descEn,
        }));
        setDbItems(formatted);
        setGalleryState('ready');
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('Failed to load gallery:', err);
        setGalleryState('error');
      }
    };
    fetchShowcase();
    return () => controller.abort();
  }, [language]);

  useEffect(() => {
    // Scroll reveal observer
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.1 },
    );

    const elements = document.querySelectorAll('.reveal');
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [dbItems]);

  return (
    <div className="relative overflow-hidden pb-20 pt-8" style={{ direction: direction }}>
      {/* Background Glows */}
      <div className="bg-glow-purple" />
      <div className="bg-glow-pink" />

      <div className="container mx-auto px-6">
        {/* --- HEADER --- */}
        <PageIntro art="gallery" title={t('showcaseTitle')} description={t('showcaseDesc')}>
          {direction === 'rtl' && (
            <small style={{ display: 'block', marginTop: 8, fontSize: 13, color: 'var(--text-muted)' }}>
              חלק מהעבודות עוצבו על ידי אחרים והודפסו אצלנו בסטודיו.
            </small>
          )}
        </PageIntro>

        {galleryState === 'loading' && (
          <p role="status" className="py-12 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t('showcaseLoading')}
          </p>
        )}

        {galleryState === 'error' && (
          <p role="alert" className="py-12 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t('showcaseError')}
          </p>
        )}

        {/* --- GRID --- */}
        {galleryState === 'ready' && dbItems.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {dbItems.map((item, index) => (
              <div
                key={item.id}
                className="card-glass p-0 overflow-hidden flex flex-col justify-between reveal shadow-xl group border"
                style={{
                  transitionDelay: `${(index % 3) * 0.08}s`,
                  backgroundColor: '#ffffff',
                  borderColor: 'rgba(0, 0, 0, 0.05)',
                  textAlign: direction === 'rtl' ? 'right' : 'left',
                }}
              >
                {/* Image Container with Zoom */}
                <div
                  className="relative aspect-square overflow-hidden showcase-image-stage"
                  style={{ backgroundColor: 'var(--bg-dark)' }}
                >
                  {item.images.length > 0 ? (
                    <img
                      src={item.images[activeImages[item.id] || 0]}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-slate-500">
                      {language === 'he' ? 'אין תמונות לפרויקט' : 'No project images'}
                    </div>
                  )}
                  {item.images.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label={language === 'he' ? 'תמונה קודמת' : 'Previous image'}
                        onClick={() =>
                          setActiveImages((prev) => ({
                            ...prev,
                            [item.id]: ((prev[item.id] || 0) - 1 + item.images.length) % item.images.length,
                          }))
                        }
                        className="showcase-image-control showcase-image-control--previous"
                      >
                        {direction === 'rtl' ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                      </button>
                      <button
                        type="button"
                        aria-label={language === 'he' ? 'תמונה הבאה' : 'Next image'}
                        onClick={() =>
                          setActiveImages((prev) => ({
                            ...prev,
                            [item.id]: ((prev[item.id] || 0) + 1) % item.images.length,
                          }))
                        }
                        className="showcase-image-control showcase-image-control--next"
                      >
                        {direction === 'rtl' ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
                      </button>
                      <span className="showcase-image-count" aria-live="polite" dir="ltr">
                        {(activeImages[item.id] || 0) + 1} / {item.images.length}
                      </span>
                    </>
                  )}
                </div>

                <div className="p-6 flex-1" style={{ textAlign: direction === 'rtl' ? 'right' : 'left' }}>
                  <h3
                    className="text-xl font-bold font-heading mb-2 leading-snug"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {item.title}
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* --- NO ITEMS --- */}
        {galleryState === 'ready' && dbItems.length === 0 && (
          <div
            className="text-center py-16 card-glass max-w-md mx-auto"
            style={{ backgroundColor: '#ffffff' }}
          >
            <Tag className="h-8 w-8 mx-auto mb-2" style={{ color: 'var(--text-muted)' }} />
            <h3 className="text-lg font-heading" style={{ color: 'var(--text-secondary)' }}>
              {t('showcaseEmptyTitle')}
            </h3>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              {t('showcaseEmptySub')}
            </p>
          </div>
        )}

        {/* --- CTA BOTTOM --- */}
        <div className="text-center mt-16 reveal">
          <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
            {t('showcaseCtaText')}
          </p>
          <button onClick={() => setCurrentPage('quote')} className="btn-primary">
            {t('showcaseCtaBtn')}
          </button>
        </div>
      </div>
    </div>
  );
};
