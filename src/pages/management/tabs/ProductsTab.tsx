import { useState } from 'react';
import { Alert, Box, Button, IconButton, InputAdornment, MenuItem, TextField, Tooltip } from '@mui/material';
import { ArrowUpRight, Box as BoxIcon, Edit2, Package, Plus, Search, Trash2 } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { ProductInquiries } from '../../../components/product-studio/ProductInquiries';
import type { Product } from '../types';
import './products-catalog.css';
interface ProductsTabProps {
  products: Product[];
  onDelete: (id: string) => Promise<void>;
}
function ProductThumbnail({ product }: { product: Product }) {
  const cover = product.imageUrls?.[0] || product.imageUrl;
  const [failed, setFailed] = useState(false);
  return (
    <div className="mgmt-catalog-thumbnail">
      {cover && !failed ? (
        <img src={cover} alt="" onError={() => setFailed(true)} />
      ) : (
        <Package size={26} strokeWidth={1.5} />
      )}
    </div>
  );
}
export function ProductsTab({ products, onDelete }: ProductsTabProps) {
  const { language } = useLanguage();
  const he = language === 'he';
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('order');
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState('');
  const active = products.filter((p) => p.active).length;
  const visible = products
    .filter(
      (p) =>
        (status === 'all' || (status === 'active' ? p.active : !p.active)) &&
        [p.nameEn, p.nameHe, p.slug, p.categoryEn, p.categoryHe].some(
          (value) => value?.toLowerCase().includes(search.trim().toLowerCase()),
        ),
    )
    .sort((a, b) =>
      sort === 'name'
        ? (he ? a.nameHe : a.nameEn).localeCompare(he ? b.nameHe : b.nameEn, he ? 'he' : 'en')
        : (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
    );
  async function remove(id: string) {
    setError('');
    setDeleting(id);
    try {
      await onDelete(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : he ? 'לא ניתן למחוק את המוצר' : 'Unable to delete product');
    } finally {
      setDeleting(null);
    }
  }
  return (
    <div className="admin-catalog">
      <header className="mgmt-catalog-heading">
        <div>
          <h1>{he ? 'מוצרים' : 'Products'}</h1>
          <p>
            {he
              ? 'ניהול קטלוג המוצרים, תצוגות תלת ממד ואפשרויות התאמה אישית.'
              : 'Manage your catalog, 3D views and product customization.'}
          </p>
        </div>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button variant="outlined" href="#product-requests">
            {he ? 'בקשות למוצרים' : 'Product requests'}
          </Button>
          <Button
            variant="contained"
            startIcon={<Plus size={18} />}
            href="/management/products/new"
            sx={{ px: 2.5, py: 1.2 }}
          >
            {he ? 'הוספת מוצר' : 'Add product'}
          </Button>
        </Box>
      </header>
      <div className="mgmt-catalog-summary">
        <div>
          <strong>{products.length}</strong>
          <span>{he ? 'מוצרים בקטלוג' : 'Total products'}</span>
        </div>
        <div>
          <strong>{active}</strong>
          <span>{he ? 'מוצגים בחנות' : 'Visible in store'}</span>
        </div>
        <div>
          <strong>{products.length - active}</strong>
          <span>{he ? 'מוסתרים' : 'Hidden products'}</span>
        </div>
      </div>
      {error && (
        <Alert severity="error" onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      <section className="mgmt-catalog-panel" aria-label={he ? 'קטלוג מוצרים' : 'Product catalog'}>
        <div className="mgmt-catalog-toolbar">
          <TextField
            size="small"
            label={he ? 'חיפוש מוצרים' : 'Search products'}
            placeholder={he ? 'שם, קטגוריה או כתובת מוצר' : 'Name, category or slug'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search size={18} />
                  </InputAdornment>
                ),
              },
            }}
            sx={{ flex: '1 1 280px', maxWidth: 520 }}
          />
          <div className="mgmt-catalog-filters">
            <TextField
              select
              size="small"
              label={he ? 'תצוגה בחנות' : 'Visibility'}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="all">{he ? 'כל המוצרים' : 'All products'}</MenuItem>
              <MenuItem value="active">{he ? 'מוצגים בחנות' : 'Visible'}</MenuItem>
              <MenuItem value="hidden">{he ? 'מוסתרים' : 'Hidden'}</MenuItem>
            </TextField>
            <TextField
              select
              size="small"
              label={he ? 'מיון לפי' : 'Sort by'}
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="order">{he ? 'סדר תצוגה' : 'Display order'}</MenuItem>
              <MenuItem value="name">{he ? 'שם המוצר' : 'Product name'}</MenuItem>
            </TextField>
          </div>
        </div>
        <div className="mgmt-catalog-table-wrap">
          <table className="mgmt-catalog-table">
            <thead>
              <tr>
                <th>{he ? 'מוצר' : 'Product'}</th>
                <th>{he ? 'קטגוריה' : 'Category'}</th>
                <th>{he ? 'תצוגה בחנות' : 'Visibility'}</th>
                <th>{he ? 'מודל והתאמה אישית' : '3D & customization'}</th>
                <th>
                  <span className="mgmt-catalog-sr-only">{he ? 'פעולות' : 'Actions'}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((product) => {
                const edit = `/management/products/${encodeURIComponent(product.id)}/edit`;
                const studio = product.studio;
                return (
                  <tr key={product.id}>
                    <td className="mgmt-catalog-product-cell">
                      <div className="mgmt-catalog-product">
                        <ProductThumbnail product={product} />
                        <div className="mgmt-catalog-product-copy">
                          <a className="mgmt-catalog-product-name" href={edit}>
                            {he ? product.nameHe : product.nameEn}
                          </a>
                          <span dir="ltr">/{product.slug}</span>
                        </div>
                      </div>
                    </td>
                    <td className="mgmt-catalog-category" data-label={he ? 'קטגוריה' : 'Category'}>
                      {(he ? product.categoryHe : product.categoryEn) || '—'}
                    </td>
                    <td data-label={he ? 'תצוגה' : 'Visibility'}>
                      <span className={`mgmt-catalog-visibility ${product.active ? 'is-visible' : ''}`}>
                        <i />
                        {product.active ? (he ? 'מוצג בחנות' : 'Visible') : he ? 'מוסתר' : 'Hidden'}
                      </span>
                    </td>
                    <td className="mgmt-catalog-configuration" data-label={he ? 'מודל' : '3D model'}>
                      <div>
                        <BoxIcon size={15} />
                        {studio?.model
                          ? he
                            ? 'מודל מוגדר'
                            : 'Model configured'
                          : he
                            ? 'טרם נוסף מודל'
                            : 'No model added'}
                      </div>
                      <small>
                        {studio?.presets?.length || 0} {he ? 'זוויות' : 'views'}
                        <span>·</span>
                        {studio?.options?.length || 0} {he ? 'אזורי צבע' : 'color sections'}
                      </small>
                    </td>
                    <td className="mgmt-catalog-actions">
                      <Button size="small" variant="outlined" startIcon={<Edit2 size={14} />} href={edit}>
                        {he ? 'עריכה' : 'Edit'}
                      </Button>
                      <Tooltip title={he ? 'פתיחת עמוד המוצר' : 'Open storefront page'}>
                        <IconButton
                          aria-label={`${he ? 'צפייה במוצר' : 'View product'} ${
                            he ? product.nameHe : product.nameEn
                          }`}
                          href={`/products/${encodeURIComponent(product.slug)}`}
                          target="_blank"
                          rel="noopener"
                          size="small"
                        >
                          <ArrowUpRight size={18} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={he ? 'מחיקת מוצר' : 'Delete product'}>
                        <IconButton
                          aria-label={`${he ? 'מחיקת מוצר' : 'Delete product'} ${
                            he ? product.nameHe : product.nameEn
                          }`}
                          onClick={() => void remove(product.id)}
                          disabled={deleting !== null}
                          size="small"
                          className="mgmt-catalog-delete"
                        >
                          <Trash2 size={16} />
                        </IconButton>
                      </Tooltip>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!visible.length && (
            <div className="mgmt-catalog-empty">
              <Package size={36} strokeWidth={1.4} />
              <h2>
                {products.length
                  ? he
                    ? 'לא נמצאו מוצרים'
                    : 'No matching products'
                  : he
                    ? 'הקטלוג שלכם מתחיל כאן'
                    : 'Your catalog starts here'}
              </h2>
              <p>
                {products.length
                  ? he
                    ? 'נסו חיפוש אחר או שנו את הסינון.'
                    : 'Try another search or change the visibility filter.'
                  : he
                    ? 'הוסיפו מוצר ראשון והגדירו את אפשרויות ההתאמה האישית שלו.'
                    : 'Add your first product and set up its customization options.'}
              </p>
              {products.length ? (
                <Button
                  onClick={() => {
                    setSearch('');
                    setStatus('all');
                  }}
                >
                  {he ? 'ניקוי סינון' : 'Clear filters'}
                </Button>
              ) : (
                <Button variant="contained" href="/management/products/new">
                  {he ? 'הוספת מוצר' : 'Add product'}
                </Button>
              )}
            </div>
          )}
        </div>
        <footer className="mgmt-catalog-footer">
          {he
            ? `מציג ${visible.length} מתוך ${products.length} מוצרים`
            : `Showing ${visible.length} of ${products.length} products`}
        </footer>
      </section>
      <Box id="product-requests" sx={{ scrollMarginTop: 90 }} className="mgmt-catalog-requests">
        <ProductInquiries />
      </Box>
    </div>
  );
}
