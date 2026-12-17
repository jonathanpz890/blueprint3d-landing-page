import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControlLabel,
  Grid,
  MenuItem,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { ArrowLeft, ArrowUpRight, Eye, Package, Redo2, Save, Undo2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { StudioEditor, ProductSections } from '../../components/product-studio/StudioEditor';
import { defaultStudio } from '../../types/productStudio';
import type { Product } from './types';
import { PhotoPicker } from './components/PhotoPicker';
import { productNamePatch } from './catalogDraft';
import './product-editor.css';
import { useEditorHistory } from '../../hooks/useEditorHistory';
import { historyShortcut } from '../../utils/editorHistory';

const blank = (): Partial<Product> => ({
  nameEn: '',
  nameHe: '',
  slug: '',
  descriptionEn: '',
  descriptionHe: '',
  categoryEn: 'Organization',
  categoryHe: 'ארגון',
  imageUrl: '',
  imageUrls: [],
  active: true,
  sortOrder: 0,
  hasPreview: false,
  previewKey: null,
  studio: defaultStudio(''),
});

export function ProductEditorPage({
  productId,
  products,
  loading,
  loadError,
  onSave,
}: {
  productId: string;
  products: Product[];
  loading: boolean;
  loadError: string | null;
  onSave: (product: Partial<Product>, isNew: boolean) => Promise<Product>;
}) {
  const { language } = useLanguage();
  const he = language === 'he';
  const {
    value: form,
    set: setForm,
    reset: resetForm,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useEditorHistory<Partial<Product> | null>(productId === 'new' ? blank() : null);
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify(productId === 'new' ? blank() : null),
  );
  const dirty = form !== null && JSON.stringify(form) !== savedSnapshot;
  const dirtyRef = useRef(false);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [editorVersion, setEditorVersion] = useState(0);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [studioOpened, setStudioOpened] = useState(false);
  useEffect(() => {
    if (form) return;
    const product = products.find((p) => p.id === productId);
    if (product) {
      const loaded = {
        ...structuredClone(product),
        studio: { ...defaultStudio(product.slug), ...structuredClone(product.studio) },
      };
      resetForm(loaded);
      // The initial product received from the server establishes the saved draft.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSavedSnapshot(JSON.stringify(loaded));
    }
  }, [products, productId, form, resetForm]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);
  const set = (key: keyof Product, value: unknown) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!form || saving || uploadingImage || event.defaultPrevented || event.isComposing) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      const input = target?.closest('input,textarea,[contenteditable="true"],[role="textbox"]');
      const editingText =
        input instanceof HTMLInputElement
          ? ['text', 'search', 'email', 'url', 'tel', 'password'].includes(input.type)
          : Boolean(input);
      const action = historyShortcut(event, editingText);
      if (!action) return;
      event.preventDefault();
      if (action === 'undo') undo();
      else redo();
      setSaved(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [form, saving, uploadingImage, undo, redo]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form || saving || uploadingImage) return;
    if (!form.nameEn?.trim() || !form.nameHe?.trim() || !form.slug?.trim()) {
      setError(he ? 'נדרשים שם בעברית, שם באנגלית וכתובת מוצר.' : 'Enter both names and a product URL.');
      window.scrollTo({ top: 0 });
      return;
    }
    setSaving(true);
    setError('');
    try {
      const product = await onSave(form, productId === 'new');
      dirtyRef.current = false;
      setSavedSnapshot(JSON.stringify(form));
      setSaved(true);
      if (productId === 'new')
        window.location.assign(`/management/products/${encodeURIComponent(product.id)}/edit`);
    } catch (e) {
      window.scrollTo({ top: 0 });
      setError(e instanceof Error ? e.message : 'Unable to save product');
    } finally {
      setSaving(false);
    }
  }
  if (!form)
    return (
      <Box sx={{ py: 6 }}>
        {loading ? (
          <CircularProgress />
        ) : (
          <Alert severity="error">{loadError || (he ? 'המוצר לא נמצא' : 'Product not found')}</Alert>
        )}
        <Button href="/management/products">{he ? 'חזרה למוצרים' : 'Back to products'}</Button>
      </Box>
    );

  const title =
    productId === 'new'
      ? he
        ? 'מוצר חדש'
        : 'New product'
      : (he ? form.nameHe : form.nameEn) || (he ? 'עריכת מוצר' : 'Edit product');
  return (
    <form onSubmit={submit} className="product-editor-page" dir={he ? 'rtl' : 'ltr'}>
      <header className="product-editor-heading">
        <div className="editor-heading-main">
          <a className="editor-back-link" href="/management/products">
            <ArrowLeft size={15} />
            {he ? 'חזרה למוצרים' : 'Products'}
          </a>
          <div className="editor-title-row">
            <div className="editor-title-mark">
              <Package size={21} strokeWidth={1.7} />
            </div>
            <div>
              <Typography component="h1" variant="h4">
                {title}
              </Typography>
              {productId === 'new' && (
                <p>
                  {he
                    ? 'מלאו את שמות המוצר. הכתובת תיווצר אוטומטית מהשם באנגלית.'
                    : 'The English name generates the product URL. You can edit it below.'}
                </p>
              )}
            </div>
          </div>
        </div>
        <div className="editor-heading-tools">
          <Button
            type="button"
            aria-label="Undo"
            title="Undo (⌘Z / Ctrl+Z)"
            disabled={!canUndo || saving || uploadingImage}
            onClick={() => {
              undo();
              setSaved(false);
            }}
          >
            <Undo2 size={16} /> <span>{he ? 'ביטול' : 'Undo'}</span>
          </Button>
          <Button
            type="button"
            aria-label="Redo"
            title="Redo (⌘⇧Z / Ctrl+Shift+Z)"
            disabled={!canRedo || saving || uploadingImage}
            onClick={() => {
              redo();
              setSaved(false);
            }}
          >
            <Redo2 size={16} /> <span>{he ? 'חזרה' : 'Redo'}</span>
          </Button>
          {form.slug && productId !== 'new' && (
            <Button
              className="editor-preview-button"
              href={`/products/${encodeURIComponent(form.slug)}`}
              target="_blank"
              rel="noopener"
            >
              <Eye size={16} /> <span>{he ? 'תצוגה בחנות' : 'Preview shop'}</span>
              <ArrowUpRight size={13} />
            </Button>
          )}
        </div>
      </header>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      <div className="product-flow">
        <section className="editor-section editor-basics">
          <h2>{he ? 'פרטי המוצר' : 'Product details'}</h2>
          <Grid container spacing={2}>
            {((he ? ['nameHe', 'nameEn'] : ['nameEn', 'nameHe']) as ('nameHe' | 'nameEn')[]).map((key) => (
              <Grid key={key} size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  label={key === 'nameHe' ? 'שם המוצר בעברית' : 'Product name in English'}
                  value={form[key] || ''}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      ...productNamePatch(prev || {}, key, name, productId === 'new'),
                    }));
                    setSaved(false);
                  }}
                />
              </Grid>
            ))}
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label={he ? 'מחיר התחלתי (לא חובה)' : 'Starting price (optional)'}
                value={form.studio?.price || ''}
                onChange={(e) =>
                  set('studio', { ...(form.studio || defaultStudio('')), price: e.target.value })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                label={he ? 'כתובת המוצר' : 'Product URL slug'}
                value={form.slug || ''}
                onChange={(e) => set('slug', e.target.value)}
                helperText={'/products/' + (form.slug || '…')}
                slotProps={{ htmlInput: { dir: 'ltr' } }}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <PhotoPicker
                item={form}
                busy={uploadingImage}
                disabled={saving}
                setBusy={setUploadingImage}
                update={(patch) => {
                  setForm((prev) => ({ ...prev, ...patch }));
                  setSaved(false);
                }}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <div className="editor-visibility-row">
                <FormControlLabel
                  control={
                    <Switch
                      checked={Boolean(form.active)}
                      onChange={(e) => set('active', e.target.checked)}
                    />
                  }
                  label={he ? 'מוצג בחנות' : 'Visible in store'}
                />
                <TextField
                  className="sort-order-field"
                  type="number"
                  size="small"
                  label={he ? 'סדר תצוגה' : 'Display order'}
                  value={form.sortOrder ?? 0}
                  onChange={(e) => set('sortOrder', Number(e.target.value))}
                />
              </div>
            </Grid>
          </Grid>
        </section>
        <details className="editor-section">
          <summary>
            {he ? 'תיאור וקטגוריה' : 'Descriptions & categories'}
            <small>{he ? form.categoryHe : form.categoryEn}</small>
          </summary>
          <Grid container spacing={2}>
            {(['categoryHe', 'categoryEn', 'descriptionHe', 'descriptionEn'] as const).map((key) => (
              <Grid size={{ xs: 12, sm: 6 }} key={key}>
                <TextField
                  fullWidth
                  label={
                    {
                      categoryHe: 'קטגוריה בעברית',
                      categoryEn: 'English category',
                      descriptionHe: 'תיאור בעברית',
                      descriptionEn: 'English description',
                    }[key]
                  }
                  multiline={key.startsWith('description')}
                  minRows={key.startsWith('description') ? 3 : undefined}
                  value={form[key] || ''}
                  onChange={(e) => set(key, e.target.value)}
                />
              </Grid>
            ))}
          </Grid>
        </details>
        <details className="editor-section">
          <summary>
            {he ? 'מפרט נוסף' : 'Additional details'}
            <small>{form.studio?.sections?.length || 0}</small>
          </summary>
          <ProductSections
            value={form.studio || defaultStudio('')}
            onChange={(value) => set('studio', value)}
          />
        </details>
        <details
          className="editor-section editor-studio"
          onToggle={(e) => {
            if (e.currentTarget.open) setStudioOpened(true);
          }}
        >
          <summary>
            {he ? 'מודל תלת־ממד והתאמה אישית' : '3D model & customization'}
            <small>{form.studio?.model ? (he ? 'מחובר' : 'Connected') : he ? 'לא חובה' : 'Optional'}</small>
          </summary>
          {studioOpened && (
            <StudioEditor
              key={editorVersion}
              value={form.studio || defaultStudio('')}
              onChange={(value) => set('studio', value)}
            />
          )}
        </details>
        <details className="editor-section editor-story">
          <summary>
            {he ? 'סיפור מוצר' : 'Product story'}
            <small>{form.hasPreview ? (he ? 'פעיל' : 'Enabled') : he ? 'כבוי' : 'Off'}</small>
          </summary>
          <FormControlLabel
            control={
              <Switch
                checked={Boolean(form.hasPreview)}
                onChange={(e) => {
                  set('hasPreview', e.target.checked);
                  if (e.target.checked && !form.previewKey) set('previewKey', 'magic-box');
                }}
              />
            }
            label={he ? 'הצגת תצוגה מקדימה במסך מלא' : 'Show a full-screen product story'}
          />
          {form.hasPreview && (
            <TextField
              select
              fullWidth
              label={he ? 'רכיב סיפור' : 'Story component'}
              value={form.previewKey || 'magic-box'}
              onChange={(e) => set('previewKey', e.target.value)}
            >
              <MenuItem value="magic-box">MagicBox</MenuItem>
            </TextField>
          )}
        </details>
      </div>

      <footer className="editor-savebar">
        <div className="savebar-state" role="status">
          <span className={`save-state-dot ${dirty ? 'is-dirty' : ''}`} />
          <span>
            {saved
              ? he
                ? 'כל השינויים נשמרו'
                : 'All changes saved'
              : dirty
                ? he
                  ? 'יש שינויים שלא נשמרו'
                  : 'Unsaved changes'
                : he
                  ? 'הכל מעודכן'
                  : 'All changes up to date'}
          </span>
        </div>
        <div className="savebar-actions">
          {dirty && (
            <Button
              type="button"
              disabled={saving || uploadingImage}
              onClick={() => {
                const original = products.find((p) => p.id === productId);
                const restored = original
                  ? {
                      ...structuredClone(original),
                      studio: { ...defaultStudio(original.slug), ...structuredClone(original.studio) },
                    }
                  : blank();
                resetForm(restored);
                setSavedSnapshot(JSON.stringify(restored));
                dirtyRef.current = false;
                setSaved(false);
                setError('');
                setEditorVersion((v) => v + 1);
              }}
            >
              {he ? 'ביטול שינויים' : 'Discard changes'}
            </Button>
          )}
          <Button
            type="submit"
            variant="contained"
            disabled={saving || uploadingImage}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save size={16} />}
          >
            {saving ? (he ? 'שומר…' : 'Saving…') : he ? 'שמירת מוצר' : 'Save product'}
            {dirty ? ' ·' : ''}
          </Button>
        </div>
      </footer>
    </form>
  );
}
