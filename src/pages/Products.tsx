import { PageIntro } from '../components/PageIntro';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Search, SlidersHorizontal, ArrowUpLeft, ArrowUpRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { API_BASE } from '../utils/api';
import type { Product } from '../types/product';
import './products.css';

function CatalogVisual({ product, he }: { product: Product; he: boolean }) {
  const [imageFailed, setImageFailed] = useState(false);
  const firstImage = product.imageUrls?.find(Boolean) || product.imageUrl;
  return (
    <div className="catalog-cover">
      {firstImage && !imageFailed ? (
        <img
          src={firstImage}
          alt={he ? product.nameHe : product.nameEn}
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div
          className="catalog-placeholder"
          aria-label={he ? 'תמונת מוצר תתווסף בקרוב' : 'Product image coming soon'}
        >
          <svg viewBox="0 0 180 160" aria-hidden="true">
            <path d="M90 22 151 55 90 89 29 55Z M29 55v66l61 34 61-34V55 M90 89v66 M59 38l62 34" />
            <path className="catalog-drawing-detail" d="M90 22v67M29 121l61-33 61 33" />
          </svg>
          <span>{he ? 'תצוגת מוצר בקרוב' : 'Product preview coming soon'}</span>
        </div>
      )}
    </div>
  );
}

export function Products() {
  const { language, direction } = useLanguage();
  const he = language === 'he';
  const [products, setProducts] = useState<Product[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(false),
    [query, setQuery] = useState(''),
    [category, setCategory] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE}/products`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((json) => {
        if (!Array.isArray(json.data)) throw new Error();
        setProducts(json.data);
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);
  const categories = useMemo(
    () =>
      Array.from(
        new Map(
          products
            .filter((p) => p.categoryEn)
            .map((p) => [p.categoryEn, { id: p.categoryEn, label: he ? p.categoryHe : p.categoryEn }]),
        ).values(),
      ),
    [products, he],
  );
  const filtered = products.filter(
    (p) =>
      (!category || p.categoryEn === category) &&
      `${p.nameEn} ${p.nameHe} ${p.descriptionEn} ${p.descriptionHe}`
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()),
  );
  const Arrow = he ? ArrowLeft : ArrowRight;
  const Diagonal = he ? ArrowUpLeft : ArrowUpRight;
  return (
    <section className="catalog-page" dir={direction}>
      <div className="catalog-shell">
        <PageIntro
          art="store"
          title={he ? 'המוצרים שלנו' : 'Our products'}
          description={
            he
              ? 'בחרו מוצר, התאימו את הצבעים ושלחו בקשה להדפסה.'
              : 'Choose a design, customize its colors and request a print.'
          }
        >
          <a href="/quote" className="catalog-help">
            {he ? 'יש לכם קובץ משלכם?' : 'Have your own file?'}
            <Arrow size={16} />
          </a>
        </PageIntro>
        <div className="catalog-toolbar">
          <p aria-live="polite">
            {loading
              ? he
                ? 'טוען מוצרים…'
                : 'Loading products…'
              : `${filtered.length} ${
                  he
                    ? filtered.length === 1
                      ? 'מוצר'
                      : 'מוצרים'
                    : filtered.length === 1
                      ? 'product'
                      : 'products'
                }`}
          </p>
          <div className="catalog-tools">
            <label className="catalog-search">
              <Search size={17} />
              <input
                type="search"
                aria-label={he ? 'חיפוש מוצרים' : 'Search products'}
                placeholder={he ? 'חיפוש מוצר' : 'Search products'}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label className="catalog-category">
              <SlidersHorizontal size={15} />
              <select
                aria-label={he ? 'קטגוריה' : 'Category'}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">{he ? 'כל הקטגוריות' : 'All categories'}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        {error ? (
          <div className="catalog-empty" role="alert">
            <h2>{he ? 'לא הצלחנו לטעון את המוצרים' : 'We couldn’t load the collection'}</h2>
            <a href="/products">{he ? 'נסו שוב' : 'Try again'}</a>
          </div>
        ) : loading ? (
          <div className="catalog-grid" aria-label={he ? 'טוען מוצרים' : 'Loading products'}>
            {[0, 1, 2].map((n) => (
              <div className="catalog-skeleton" key={n}>
                <div />
                <span />
                <span />
              </div>
            ))}
          </div>
        ) : (
          <div className="catalog-grid">
            {filtered.map((product) => {
              const studio = product.studio;
              const name = he ? product.nameHe : product.nameEn;
              return (
                <article className="catalog-card" key={product.id}>
                  <a
                    href={`/products/${encodeURIComponent(product.slug)}`}
                    className="catalog-card-link"
                    aria-label={`${he ? 'לפרטי' : 'View'} ${name}`}
                  >
                    <CatalogVisual product={product} he={he} />
                    <div className="catalog-card-content">
                      <p className="catalog-card-category">{he ? product.categoryHe : product.categoryEn}</p>
                      <h2>
                        {name}
                        <Diagonal size={19} />
                      </h2>
                      <p className="catalog-card-description">
                        {(he ? product.descriptionHe : product.descriptionEn) ||
                          (he
                            ? 'מיוצר לפי הזמנה, בהתאמה לצרכים שלכם.'
                            : 'Made to order, with your everyday needs in mind.')}
                      </p>
                      <div className="catalog-card-bottom">
                        <span>{studio?.price || (he ? 'מחיר לפי התאמה' : 'Pricing on request')}</span>
                        <span>
                          {he ? 'לפרטי המוצר' : 'View product'}
                          <Arrow size={15} />
                        </span>
                      </div>
                    </div>
                  </a>
                </article>
              );
            })}
          </div>
        )}
        {!loading && !error && !filtered.length && (
          <div className="catalog-empty">
            <h2>
              {products.length
                ? he
                  ? 'לא נמצאו מוצרים מתאימים'
                  : 'No matching products'
                : he
                  ? 'מוצרים חדשים בדרך'
                  : 'New products are on the way'}
            </h2>
            {products.length > 0 && (
              <button
                onClick={() => {
                  setQuery('');
                  setCategory('');
                }}
              >
                {he ? 'ניקוי החיפוש' : 'Clear filters'}
              </button>
            )}
          </div>
        )}
        <footer className="catalog-service">
          <div>
            <h3>{he ? 'הבחירה שלכם, עד הפרט האחרון.' : 'Your choice, down to the details.'}</h3>
            <p>
              {he
                ? 'בחרו צבעים זמינים, שלחו בקשה, ונחזור אליכם עם כל הפרטים. ללא תשלום מראש.'
                : 'Choose available colors, send a request, and we’ll confirm every detail. No prepayment.'}
            </p>
          </div>
          <a href="/contact">
            {he ? 'דברו איתנו' : 'Talk to us'}
            <Arrow size={17} />
          </a>
        </footer>
      </div>
    </section>
  );
}
