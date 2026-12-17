import { PageIntro } from '../components/PageIntro';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, Newspaper } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { API_BASE } from '../utils/api';
import type { Article } from './management/types';
import './Blog.css';

interface BlogProps {
  slug?: string;
  setCurrentPage: (page: string, params?: unknown) => void;
}

export function Blog({ slug, setCurrentPage }: BlogProps) {
  const { language, direction, t } = useLanguage();
  const [articles, setArticles] = useState<Article[]>([]);
  const [selected, setSelected] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const endpoint = slug ? `${API_BASE}/articles/${encodeURIComponent(slug)}` : `${API_BASE}/articles`;
    fetch(endpoint, { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 404 && slug) {
          const body = await response.json().catch(() => null);
          if (body?.error?.code !== 'ROUTE_NOT_FOUND') {
            setNotFound(true);
            return null;
          }
        }
        if (!response.ok) throw new Error('Unable to load articles');
        return response.json();
      })
      .then((payload) => {
        if (!payload || controller.signal.aborted) return;
        if (slug) setSelected(payload.data as Article);
        else setArticles(Array.isArray(payload.data) ? payload.data : []);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted || (cause instanceof Error && cause.name === 'AbortError')) return;
        setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [slug, attempt]);

  const title = (article: Article) => (language === 'he' ? article.titleHe : article.titleEn);
  const excerpt = (article: Article) => (language === 'he' ? article.excerptHe : article.excerptEn);
  const body = (article: Article) => (language === 'he' ? article.bodyHe : article.bodyEn);
  const failure = (
    <div role="alert" className="blog-state">
      <p>{t('blogError')}</p>
      <button
        type="button"
        className="btn-secondary"
        onClick={() => {
          setLoading(true);
          setError(false);
          retry((i) => i + 1);
        }}
      >
        {language === 'he' ? 'ניסיון נוסף' : 'Try again'}
      </button>
    </div>
  );
  const backLabel = t('blogBack');
  const renderBody = (text: string) =>
    text.split(/(https?:\/\/[^\s]+)/gi).map((part, index) =>
      /^https?:\/\//i.test(part) ? (
        <a key={index} href={part} rel="noopener noreferrer">
          {part}
        </a>
      ) : (
        part
      ),
    );

  if (slug) {
    return (
      <section className="blog-page" dir={direction}>
        <button className="blog-back" onClick={() => setCurrentPage('blog')}>
          {direction === 'rtl' ? <ArrowRight size={18} /> : <ArrowLeft size={18} />}
          {backLabel}
        </button>
        {loading ? (
          <p role="status" className="blog-state">
            {t('blogLoading')}
          </p>
        ) : error ? (
          failure
        ) : notFound || !selected ? (
          <p role="status" className="blog-state">
            {t('blogNotFound')}
          </p>
        ) : (
          <article className="blog-article">
            {selected.coverImageUrl && <img className="blog-cover" src={selected.coverImageUrl} alt="" />}
            <div className="blog-article-copy">
              {selected.isSample && <span className="blog-sample">{t('blogSample')}</span>}
              <h1>{title(selected)}</h1>
              <p className="blog-excerpt">{excerpt(selected)}</p>
              {selected.publishedAt && (
                <time className="blog-date" dateTime={selected.publishedAt}>
                  <CalendarDays size={16} />
                  {new Intl.DateTimeFormat(language === 'he' ? 'he-IL' : 'en-US', {
                    dateStyle: 'long',
                  }).format(new Date(selected.publishedAt))}
                </time>
              )}
              <div className="blog-body">{renderBody(body(selected))}</div>
            </div>
          </article>
        )}
      </section>
    );
  }

  return (
    <section className="blog-page" dir={direction}>
      <PageIntro art="blog" title={t('blogTitle')} description={t('blogDescription')} />
      {loading ? (
        <p role="status" className="blog-state">
          {t('blogLoading')}
        </p>
      ) : error ? (
        failure
      ) : articles.length === 0 ? (
        <p className="blog-state">{t('blogEmpty')}</p>
      ) : (
        <div className="blog-grid">
          {articles.map((article) => (
            <article className="blog-card" key={article.id}>
              <button
                className="blog-card-link"
                onClick={() => setCurrentPage('blog-article', { slug: article.slug })}
              >
                {article.coverImageUrl ? (
                  <img className="blog-card-image" src={article.coverImageUrl} alt="" loading="lazy" />
                ) : (
                  <div className="blog-card-placeholder" aria-hidden="true">
                    <Newspaper size={34} />
                  </div>
                )}
                <div className="blog-card-copy">
                  <div className="blog-card-meta">
                    {article.isSample && <span className="blog-sample">{t('blogSample')}</span>}
                    {article.publishedAt && (
                      <time dateTime={article.publishedAt}>
                        {new Intl.DateTimeFormat(language === 'he' ? 'he-IL' : 'en-US', {
                          dateStyle: 'medium',
                        }).format(new Date(article.publishedAt))}
                      </time>
                    )}
                  </div>
                  <h2>{title(article)}</h2>
                  <p>{excerpt(article)}</p>
                  <span className="blog-read">
                    {t('blogRead')} {direction === 'rtl' ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
                  </span>
                </div>
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
