import type { AnalyticsData } from './tabs/AnalyticsTab';
import { customerKey, normalizeOrder } from './types';
import { adminFetch, ADMIN_SESSION_EXPIRED, AdminSessionExpiredError } from '../../utils/adminFetch';
import React, { useState, useEffect, useEffectEvent, useRef } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { CacheProvider } from '@emotion/react';
import createCache from '@emotion/cache';
import rtlPlugin from 'stylis-plugin-rtl';
import { prefixer } from 'stylis';
import { managementTheme } from './theme';
import { useLanguage } from '../../context/LanguageContext';
import { ManagementLogin } from './ManagementLogin';
import { ManagementLayout } from './ManagementLayout';
import { OverviewTab } from './tabs/OverviewTab';
import { OrdersTab } from './tabs/OrdersTab';
import { CustomersTab } from './tabs/CustomersTab';
import { FilamentsTab } from './tabs/FilamentsTab';
import { GalleryTab } from './tabs/GalleryTab';
import { ModelingRequestsTab } from './tabs/ModelingRequestsTab';
import { AnalyticsTab } from './tabs/AnalyticsTab';
import { ProductEditorPage } from './ProductEditorPage';
import { ProductsTab } from './tabs/ProductsTab';
import { ArticlesTab } from './tabs/ArticlesTab';
import { OrderDetailsModal } from './components/OrderDetailsModal';
import type {
  Article,
  Order,
  Filament,
  GalleryItem,
  ManagementProps,
  ModelingRequest,
  Product,
} from './types';
import { Alert, Snackbar, Button } from '@mui/material';
import { API_BASE } from '../../utils/api';

const cacheRtl = createCache({
  key: 'muirtl',
  stylisPlugins: [prefixer, rtlPlugin],
});

const cacheLtr = createCache({
  key: 'muiltr',
  stylisPlugins: [prefixer],
});

export const Management: React.FC<ManagementProps> = ({
  setCurrentPage,
  initialTab = 'overview',
  productId,
}) => {
  const { direction } = useLanguage();
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('admin_session_token'));
  const activeTab = initialTab;
  const [sessionExpired, setSessionExpired] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [filaments, setFilaments] = useState<Filament[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [modelingRequests, setModelingRequests] = useState<ModelingRequest[]>([]);

  const requestVersion = useRef(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [analyticsPeriod, setAnalyticsPeriod] = useState(30);

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);

  const handleLogout = () => {
    requestVersion.current++;
    localStorage.removeItem('admin_session_token');
    setToken(null);
  };

  useEffect(() => {
    const onExpired = () => {
      requestVersion.current++;
      setSessionExpired(true);
      setToken(null);
      setError(null);
      setAnalyticsError(null);
      setOrders([]);
      setFilaments([]);
      setGallery([]);
      setProducts([]);
      setArticles([]);
      setModelingRequests([]);
      setAnalyticsData(null);
      setSelectedOrder(null);
      setIsOrderModalOpen(false);
    };
    window.addEventListener(ADMIN_SESSION_EXPIRED, onExpired);
    return () => window.removeEventListener(ADMIN_SESSION_EXPIRED, onExpired);
  }, []);

  const fetchDashboardData = async () => {
    if (!token) return;
    const version = ++requestVersion.current;
    setDataLoading(true);
    setLoadError(null);
    const headers = { Authorization: `Bearer ${token}` };
    const he = direction === 'rtl';

    // Orders and requests supply the two sidebar counts. Only fetch other lists on their own pages.
    async function load<T>(path: string, label: string, apply: (rows: T[]) => void, authenticated = true) {
      try {
        const response = await adminFetch(API_BASE + path, authenticated ? { headers } : undefined);
        if (!response.ok) return label;
        const payload = await response.json();
        if (!Array.isArray(payload?.data)) return label;
        if (version === requestVersion.current) apply(payload.data);
      } catch (err) {
        if (!(err instanceof AdminSessionExpiredError)) return label;
      }
    }
    const requests = [
      load<Order>('/orders', he ? 'הזמנות' : 'orders', (rows) => setOrders(rows.map(normalizeOrder))),
      load<ModelingRequest>('/modeling-requests', he ? 'פניות' : 'requests', setModelingRequests),
    ];
    switch (activeTab) {
      case 'gallery':
        requests.push(load<GalleryItem>('/gallery', he ? 'גלריה' : 'gallery', setGallery, false));
        break;
      case 'filaments':
        requests.push(load<Filament>('/filaments', he ? 'מלאי פילמנט' : 'filaments', setFilaments, false));
        break;
      case 'products':
        requests.push(load<Product>('/products/admin/all', he ? 'מוצרים' : 'products', setProducts));
        break;
      case 'articles':
        requests.push(load<Article>('/articles/admin/all', he ? 'מאמרים' : 'articles', setArticles));
        break;
    }
    const failures = (await Promise.all(requests)).filter(Boolean);
    if (version !== requestVersion.current) return;
    if (failures.length)
      setLoadError((he ? 'לא ניתן לטעון את הנתונים עבור ' : 'Could not load ') + failures.join(', '));
    setDataLoading(false);
  };

  const fetchAnalytics = async (days = analyticsPeriod) => {
    if (!token) return;
    setAnalyticsLoading(true);
    setAnalyticsError(null);
    try {
      const res = await adminFetch(`${API_BASE}/analytics?days=${days}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to load analytics');
      const data = await res.json();
      setAnalyticsData(data.data);
    } catch (err) {
      if (err instanceof AdminSessionExpiredError) return;
      setAnalyticsError((err instanceof Error && err.message) || 'Failed to load analytics');
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const loadDashboard = useEffectEvent(fetchDashboardData);
  const loadAnalytics = useEffectEvent(fetchAnalytics);
  useEffect(() => {
    // The initial network request sets the dashboard pending state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (token) void loadDashboard();
  }, [token]);

  useEffect(() => {
    // A new analytics request sets the selected period's pending state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (token && activeTab === 'analytics') void loadAnalytics(analyticsPeriod);
  }, [token, activeTab, analyticsPeriod]);

  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      const res = await adminFetch(`${API_BASE}/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      const updatedData = await res.json();

      setOrders((prev) => prev.map((o) => (o.id === orderId ? normalizeOrder(updatedData.data) : o)));
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder(normalizeOrder(updatedData.data));
      }
    } catch (err) {
      if (err instanceof AdminSessionExpiredError) return;
      setError((err instanceof Error && err.message) || 'Failed to update order status');
    }
  };

  const handleUpdateModelingRequestStatus = async (id: string, newStatus: string) => {
    try {
      const res = await adminFetch(`${API_BASE}/modeling-requests/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error('Failed to update modeling request status');
      const updatedData = await res.json();
      setModelingRequests((prev) => prev.map((r) => (r.id === id ? updatedData.data : r)));
    } catch (err) {
      if (err instanceof AdminSessionExpiredError) return;
      setError((err instanceof Error && err.message) || 'Failed to update modeling request status');
    }
  };

  const handleToggleFilament = async (
    filamentId: string,
    property: 'stock' | 'active',
    currentValue: boolean,
  ) => {
    try {
      const res = await adminFetch(`${API_BASE}/filaments/${filamentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ [property]: !currentValue }),
      });
      if (!res.ok) throw new Error('Failed to update filament');
      const updatedData = await res.json();
      setFilaments((prev) => prev.map((f) => (f.id === filamentId ? updatedData.data : f)));
    } catch (err) {
      if (err instanceof AdminSessionExpiredError) return;
      setError((err instanceof Error && err.message) || 'Failed to update filament');
    }
  };

  const handleSaveFilament = async (filamentData: Partial<Filament>, isNew: boolean) => {
    const url = isNew ? `${API_BASE}/filaments` : `${API_BASE}/filaments/${filamentData.id}`;
    const method = isNew ? 'POST' : 'PUT';

    try {
      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(filamentData),
      });
      if (!res.ok) throw new Error('Failed to save filament color');
      const savedData = await res.json();

      if (!isNew) {
        setFilaments((prev) => prev.map((f) => (f.id === filamentData.id ? savedData.data : f)));
      } else {
        setFilaments((prev) => [savedData.data, ...prev]);
      }
    } catch (err) {
      if (err instanceof AdminSessionExpiredError) return;
      setError((err instanceof Error && err.message) || 'Failed to save filament color');
      throw err;
    }
  };

  const handleDeleteFilament = async (id: string) => {
    try {
      const res = await adminFetch(`${API_BASE}/filaments/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to delete filament color');
      setFilaments((prev) => prev.filter((f) => f.id !== id));
    } catch (err) {
      if (err instanceof AdminSessionExpiredError) return;
      setError((err instanceof Error && err.message) || 'Failed to delete filament color');
      throw err;
    }
  };

  const handleSaveGalleryItem = async (item: Partial<GalleryItem>, isNew: boolean) => {
    const url = isNew ? `${API_BASE}/gallery` : `${API_BASE}/gallery/${item.id}`;
    const method = isNew ? 'POST' : 'PUT';

    try {
      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(item),
      });
      const savedData = await res.json().catch(() => null);
      if (!res.ok || !savedData?.data?.id)
        throw new Error(
          savedData?.error?.message ||
            (typeof savedData?.error === 'string' ? savedData.error : 'Could not save project'),
        );

      if (!isNew) {
        setGallery((prev) => prev.map((g) => (g.id === item.id ? savedData.data : g)));
      } else {
        setGallery((prev) => [savedData.data, ...prev]);
      }
    } catch (err) {
      if (err instanceof AdminSessionExpiredError) return;
      throw err;
    }
  };

  const handleDeleteGalleryItem = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      const res = await adminFetch(`${API_BASE}/gallery/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to delete item');
      setGallery((prev) => prev.filter((g) => g.id !== id));
    } catch (err) {
      if (err instanceof AdminSessionExpiredError) return;
      setError((err instanceof Error && err.message) || 'Failed to delete showcase item');
    }
  };

  const handleSaveProduct = async (product: Partial<Product>, isNew: boolean) => {
    const url = isNew ? `${API_BASE}/products` : `${API_BASE}/products/${product.id}`;
    const res = await adminFetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(product),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({}));
      throw new Error(
        error?.error?.message || (typeof error?.error === 'string' ? error.error : 'Failed to save product'),
      );
    }
    const saved = await res.json();
    if (!saved.data?.id) throw Error('Could not confirm product save');
    setProducts((prev) =>
      isNew ? [...prev, saved.data] : prev.map((item) => (item.id === product.id ? saved.data : item)),
    );
    return saved.data as Product;
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm('Delete this product?')) return;
    const res = await adminFetch(`${API_BASE}/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to delete product');
    setProducts((prev) => prev.filter((product) => product.id !== id));
  };

  const handleSaveArticle = async (article: Partial<Article>, isNew: boolean) => {
    const url = isNew ? `${API_BASE}/articles` : `${API_BASE}/articles/${article.id}`;
    const response = await adminFetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(article),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok)
      throw new Error(
        payload?.error?.message ||
          (typeof payload?.error === 'string' ? payload.error : 'Failed to save article'),
      );
    setArticles((current) =>
      isNew
        ? [payload.data, ...current]
        : current.map((item) => (item.id === article.id ? payload.data : item)),
    );
  };

  const handleUploadArticleCover = async (file: File): Promise<string> => {
    const payload = new FormData();
    payload.append('file', file);
    const response = await adminFetch(`${API_BASE}/upload/image`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: payload,
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || typeof result.url !== 'string')
      throw new Error(result.error || 'Image upload failed');
    return result.url;
  };

  const handleDeleteArticle = async (id: string) => {
    if (!window.confirm(direction === 'rtl' ? 'למחוק את המאמר?' : 'Delete this article?')) return;
    try {
      const response = await adminFetch(`${API_BASE}/articles/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to delete article');
      setArticles((current) => current.filter((article) => article.id !== id));
    } catch (err) {
      if (err instanceof AdminSessionExpiredError) return;
      setError((err instanceof Error && err.message) || 'Failed to delete article');
    }
  };

  const stats = {
    totalOrders: orders.length,
    pendingOrders: orders.filter((o) => o.status !== 'completed' && o.status !== 'shipped').length,
    totalCustomers: new Set(orders.map((o) => customerKey(o.customer))).size,
    totalRevenue: Number(
      orders
        .filter((o) => o.status === 'completed' || o.status === 'shipped')
        .reduce((sum, o) => sum + o.subtotal, 0)
        .toFixed(2),
    ),
    totalWeight: Number(
      orders
        .filter((o) => o.status === 'printing' || o.status === 'completed' || o.status === 'shipped')
        .reduce((sum, o) => sum + o.models.reduce((w, m) => w + m.weightg * m.quantity, 0), 0)
        .toFixed(1),
    ),
    pendingModelingRequests: modelingRequests.filter((r) => r.status === 'new' || r.status === 'reviewing')
      .length,
  };

  const theme = React.useMemo(
    () => createTheme(managementTheme, { direction: direction as 'ltr' | 'rtl' }),
    [direction],
  );

  // Render Login if no token
  if (!token) {
    return (
      <CacheProvider value={direction === 'rtl' ? cacheRtl : cacheLtr}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <ManagementLogin
            sessionExpired={sessionExpired}
            onLoginSuccess={(newToken) => {
              setSessionExpired(false);
              setError(null);
              setAnalyticsError(null);
              setToken(newToken);
            }}
            onBackToStorefront={() => setCurrentPage('home')}
          />
        </ThemeProvider>
      </CacheProvider>
    );
  }

  return (
    <CacheProvider value={direction === 'rtl' ? cacheRtl : cacheLtr}>
      <ThemeProvider theme={theme}>
        <CssBaseline />

        <ManagementLayout
          activeTab={activeTab}
          pendingOrdersCount={stats.pendingOrders}
          pendingModelingCount={stats.pendingModelingRequests}
          onLogout={handleLogout}
          onRefresh={activeTab === 'analytics' ? () => void fetchAnalytics() : fetchDashboardData}
          onStorefront={() => setCurrentPage('home')}
          dataLoading={activeTab === 'analytics' ? analyticsLoading : dataLoading}
        >
          {loadError && (
            <Alert
              severity="warning"
              sx={{ mb: 3 }}
              action={
                <Button disabled={dataLoading} onClick={() => void fetchDashboardData()}>
                  {direction === 'rtl' ? 'ניסיון נוסף' : 'Try again'}
                </Button>
              }
            >
              {loadError}
            </Alert>
          )}
          {activeTab === 'overview' && (
            <OverviewTab
              stats={stats}
              orders={orders}
              onSelect={(o) => {
                setSelectedOrder(o);
                setIsOrderModalOpen(true);
              }}
              loading={dataLoading}
            />
          )}
          {activeTab === 'orders' && (
            <OrdersTab
              orders={orders}
              loading={dataLoading}
              onCreated={(order) => {
                requestVersion.current++;
                setDataLoading(false);
                setOrders((prev) => [order, ...prev.filter((item) => item.id !== order.id)]);
              }}
              onDeleted={(id) => {
                requestVersion.current++;
                setDataLoading(false);
                setOrders((prev) => prev.filter((item) => item.id !== id));
                if (selectedOrder?.id === id) {
                  setSelectedOrder(null);
                  setIsOrderModalOpen(false);
                }
              }}
              onSelectOrder={(o) => {
                setSelectedOrder(o);
                setIsOrderModalOpen(true);
              }}
              onUpdateStatus={handleUpdateOrderStatus}
              token={token}
            />
          )}
          {activeTab === 'modeling' && (
            <ModelingRequestsTab
              requests={modelingRequests}
              onUpdateStatus={handleUpdateModelingRequestStatus}
            />
          )}
          {activeTab === 'customers' && <CustomersTab orders={orders} />}
          {activeTab === 'filaments' && (
            <FilamentsTab
              filaments={filaments}
              onToggle={handleToggleFilament}
              onSave={handleSaveFilament}
              onDelete={handleDeleteFilament}
            />
          )}
          {activeTab === 'gallery' && (
            <GalleryTab
              gallery={gallery}
              orders={orders}
              onSave={handleSaveGalleryItem}
              onDelete={handleDeleteGalleryItem}
            />
          )}
          {activeTab === 'products' &&
            (productId ? (
              <ProductEditorPage
                productId={productId}
                products={products}
                loading={dataLoading}
                loadError={error}
                onSave={handleSaveProduct}
              />
            ) : (
              <ProductsTab products={products} onDelete={handleDeleteProduct} />
            ))}
          {activeTab === 'articles' && (
            <ArticlesTab
              articles={articles}
              onSave={handleSaveArticle}
              onDelete={handleDeleteArticle}
              onUploadCover={handleUploadArticleCover}
            />
          )}
          {activeTab === 'analytics' && (
            <AnalyticsTab
              analytics={analyticsData}
              loading={analyticsLoading}
              error={analyticsError}
              period={analyticsPeriod}
              onPeriodChange={(d) => setAnalyticsPeriod(d)}
            />
          )}
        </ManagementLayout>

        <OrderDetailsModal
          key={selectedOrder?.id}
          open={isOrderModalOpen}
          order={selectedOrder}
          onClose={() => {
            setIsOrderModalOpen(false);
            setSelectedOrder(null);
          }}
          onUpdateStatus={handleUpdateOrderStatus}
          token={token}
        />

        <Snackbar open={!!error} autoHideDuration={6000} onClose={() => setError(null)}>
          <Alert onClose={() => setError(null)} severity="error" sx={{ width: '100%' }}>
            {error}
          </Alert>
        </Snackbar>
      </ThemeProvider>
    </CacheProvider>
  );
};
