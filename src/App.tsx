import './pages/home/home.css';
import { lazy, Suspense, useState, useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NavBar } from './components/NavBar';
import { BackgroundShapes } from './components/BackgroundShapes';
import { Footer } from './components/Footer';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import './pages/storefront.css';
import { trackEvent } from './utils/analytics';
import { pagePath, resolveRoute } from './routes';
import type { QuoteNavigation } from './pages/Quote';

const Home = lazy(() => import('./pages/Home').then((module) => ({ default: module.Home })));
const Modeling = lazy(() => import('./pages/Modeling').then((module) => ({ default: module.Modeling })));
const Explore = lazy(() => import('./pages/Explore').then((module) => ({ default: module.Explore })));
const Quote = lazy(() => import('./pages/Quote').then((module) => ({ default: module.Quote })));
const Products = lazy(() => import('./pages/Products').then((module) => ({ default: module.Products })));
const ProductDetail = lazy(() =>
  import('./pages/ProductDetail').then((module) => ({ default: module.ProductDetail })),
);
const Showcase = lazy(() => import('./pages/Showcase').then((module) => ({ default: module.Showcase })));
const Blog = lazy(() => import('./pages/Blog').then((module) => ({ default: module.Blog })));
const Contact = lazy(() => import('./pages/Contact').then((module) => ({ default: module.Contact })));
const Terms = lazy(() => import('./pages/legal/Terms').then((module) => ({ default: module.Terms })));
const Privacy = lazy(() => import('./pages/legal/Privacy').then((module) => ({ default: module.Privacy })));
const Refunds = lazy(() => import('./pages/legal/Refunds').then((module) => ({ default: module.Refunds })));
const Management = lazy(() =>
  import('./pages/management').then((module) => ({ default: module.Management })),
);

const QUOTE_NAVIGATION = 'blueprint-quote-navigation';

function readQuoteNavigation(): QuoteNavigation | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(QUOTE_NAVIGATION) ?? 'null');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

function AppContent() {
  const [route] = useState(() => resolveRoute(window.location.pathname));
  const currentPage = route.page;
  const [quoteParams, setQuoteParams] = useState(() =>
    currentPage === 'quote' ? readQuoteNavigation() : null,
  );
  const { direction } = useLanguage();

  // Track initial page view on mount
  useEffect(() => {
    const initialPage = currentPage === 'management' ? null : currentPage || 'home';
    if (initialPage) {
      trackEvent('page_view', {}, initialPage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePageChange = (page: string, params?: unknown) => {
    const slug =
      params && typeof params === 'object' && 'slug' in params && typeof params.slug === 'string'
        ? params.slug
        : undefined;
    if (page === currentPage && (page !== 'product' || slug === route.params?.slug)) return;
    const path = pagePath(page, { slug });
    if (page === 'quote') {
      if (params) sessionStorage.setItem(QUOTE_NAVIGATION, JSON.stringify(params));
      else sessionStorage.removeItem(QUOTE_NAVIGATION);
    }
    // Native document navigation. No overlapping pages or transition state.
    window.location.assign(path);
  };

  const loadingPage = (
    <p role="status" className="container mx-auto px-6 py-8">
      {direction === 'rtl' ? 'טוען…' : 'Loading…'}
    </p>
  );

  if (currentPage === 'management') {
    return (
      <div
        className={`min-h-screen app-container ${direction === 'rtl' ? 'rtl-layout' : 'ltr-layout'}`}
        dir={direction}
      >
        <ErrorBoundary key={currentPage}>
          <Suspense fallback={loadingPage}>
            <Management
              productId={route.params?.productId}
              initialTab={route.params?.tab}
              setCurrentPage={handlePageChange}
            />
          </Suspense>
        </ErrorBoundary>
      </div>
    );
  }

  const renderPage = (pageName: string) => {
    switch (pageName) {
      case 'home':
        return <Home setCurrentPage={handlePageChange} />;
      case 'modeling':
        return <Modeling setCurrentPage={handlePageChange} />;
      case 'explore':
        return <Explore setCurrentPage={handlePageChange} />;
      case 'quote':
        return (
          <Quote
            pageParams={quoteParams}
            clearPageParams={() => {
              setQuoteParams(null);
              sessionStorage.removeItem(QUOTE_NAVIGATION);
            }}
            setCurrentPage={handlePageChange}
          />
        );
      case 'products':
        return <Products />;
      case 'product': {
        return <ProductDetail slug={route.params?.slug ?? ''} setCurrentPage={handlePageChange} />;
      }
      case 'showcase':
        return <Showcase setCurrentPage={handlePageChange} />;
      case 'blog':
      case 'blog-article':
        return <Blog slug={route.params?.slug} setCurrentPage={handlePageChange} />;
      case 'contact':
        return <Contact />;
      case 'terms':
        return <Terms />;
      case 'privacy':
        return <Privacy />;
      case 'refunds':
        return <Refunds />;
      default:
        return (
          <section className="container mx-auto px-6 py-24 text-center">
            <h1>{direction === 'rtl' ? '404 — הדף לא נמצא' : '404 — Page not found'}</h1>
            <a href="/">{direction === 'rtl' ? 'חזרה לדף הבית' : 'Back to Home'}</a>
          </section>
        );
    }
  };

  return (
    <div
      className={`min-h-screen app-container ${direction === 'rtl' ? 'rtl-layout' : 'ltr-layout'} bp-home ${
        currentPage === 'home' ? 'bp-front' : 'bp-inner page-' + currentPage
      }`}
    >
      {currentPage === 'home' && <BackgroundShapes />}
      <div className="flex-grow-wrapper" style={{ position: 'relative', zIndex: 1 }}>
        <NavBar
          currentPage={
            currentPage === 'product' ? 'products' : currentPage === 'blog-article' ? 'blog' : currentPage
          }
          setCurrentPage={handlePageChange}
        />
        <main className="main-content-layout">
          <ErrorBoundary key={currentPage}>
            <Suspense fallback={loadingPage}>{renderPage(currentPage)}</Suspense>
          </ErrorBoundary>
        </main>
        <Footer setCurrentPage={handlePageChange} />
      </div>
    </div>
  );
}

function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}

export default App;
