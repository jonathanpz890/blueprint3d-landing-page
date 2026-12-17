import './quote/quote.css';
import {PageIntro} from '../components/PageIntro';
import { useFilamentPalette, type FilamentColor } from '../hooks/useFilamentPalette';
import React, { useState, useRef, useEffect, useEffectEvent, useMemo, lazy, Suspense } from 'react';
import { Upload, Trash2, Box, CheckCircle2, RefreshCw, Send, Plus } from 'lucide-react';
import { parseSTLAsync, type STLModelData } from '../components/STLParser';
import { useLanguage } from '../context/LanguageContext';
import { trackEvent } from '../utils/analytics';
import { API_BASE } from '../utils/api';
import { DEFAULT_VAT_RATE, densities, LEGACY_USD_TO_ILS, orderReceipt, slicePriceInIls } from '../utils/quoteCurrency';
import { requestSlice, submitPrintRequest } from './quote/checkout';
import { OrderContactForm, type ContactDetails } from './quote/OrderContactForm';
import { orderModelsAreReady, type SliceResult } from '../utils/order-readiness';

const ModelViewer = lazy(() => import('../components/ModelViewer').then(module => ({ default: module.ModelViewer })));

const materials = ['PLA', 'PETG', 'TPU'] as const;
type MaterialType = typeof materials[number];
const maxFileBytes = 100 * 1024 * 1024;
type LayerHeightType = 0.12 | 0.20 | 0.28;

export interface QuoteNavigation {
  preloadUrl?: string;
  preloadName?: string;
  preloadFiles?: { name: string; url: string }[];
  thingiverseUrl?: string;
  thingiverseName?: string;
  thingiverseImages?: string[];
  thingiverseDescription?: string;
}

interface QuoteProps {
  pageParams?: QuoteNavigation | null;
  clearPageParams?: () => void;
  setCurrentPage?: (page: string) => void;
}

export const Quote: React.FC<QuoteProps> = ({ pageParams, clearPageParams, setCurrentPage }) => {
  const { t, language, direction, formatPrice } = useLanguage();
  const didPreloadRef = useRef(false);

  interface ConfiguredModel {
    id: string;
    file: File;
    name: string;
    size: number;
    modelData: STLModelData;
    slicedData: SliceResult | null;
    slicing: boolean;
    material: MaterialType;
    color: string;
    infill: number;
    layerHeight: LayerHeightType;
    quantity: number;
    error: string | null;
  }

  const [models, setModels] = useState<ConfiguredModel[]>([]);
  const [activeModelId, setActiveModelId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);

  // Thingiverse source metadata (when navigated from Explore)
  const [thingiverseUrl, setThingiverseUrl] = useState<string>('');
  const [thingiverseName, setThingiverseName] = useState<string>('');

  // Submission Flow
  const [form, setForm] = useState<ContactDetails>({ name: '', email: '', phone: '', comments: '' });
  const [submitting, setSubmitting] = useState<boolean>(false);
  const submittingRef = useRef(false);
  const [receipt, setReceipt] = useState<ReturnType<typeof orderReceipt>>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Track if quote was started (first file uploaded)
  const quoteStartedRef = useRef(false);
  // Track if a quote was priced (slicing completed) but not yet ordered
  const quotePricedRef = useRef(false);
  const quotePriceRef = useRef(0);

  const { colors, loading: refreshing, error: catalogError, reload } = useFilamentPalette();
  const { materialColors, defaultFilament } = useMemo(() => {
    const grouped: Record<MaterialType, FilamentColor[]> = { PLA: [], PETG: [], TPU: [] };
    let first: { material: MaterialType; hex: string } | undefined;
    for (const color of colors) {
      for (const name of color.material) {
        const material = materials.find(m => m === name);
        if (!material || grouped[material].some(c => c.hex === color.hex)) continue;
        grouped[material].push(color);
        first ??= { material, hex: color.hex };
      }
    }
    return { materialColors: grouped, defaultFilament: first };
  }, [colors]);
  const unavailable = models.find(m => !materialColors[m.material].some(c => c.hex === m.color));

  const translatePreloadError = useEffectEvent(t);

  // Load preloaded models from Explore page redirection
  useEffect(() => {
    if (!defaultFilament) return;
    
    // Check if we have anything to preload
    const hasSingle = !!(pageParams?.preloadUrl && pageParams?.preloadName);
    const hasMultiple = !!(pageParams?.preloadFiles && pageParams.preloadFiles.length > 0);
    
    if (!hasSingle && !hasMultiple) return;
    if (didPreloadRef.current) return;
    didPreloadRef.current = true;

    // Copy the initial navigation metadata into this checkout before clearing it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (pageParams?.thingiverseUrl) setThingiverseUrl(pageParams.thingiverseUrl);
    if (pageParams?.thingiverseName) setThingiverseName(pageParams.thingiverseName);

    // Clear params immediately so reload doesn't trigger it again
    if (clearPageParams) {
      clearPageParams();
    }

    setLoading(true);
    setError(null);

    // Build the list of files to download
    const filesToLoad: { name: string; url: string }[] = [];
    if (hasMultiple && pageParams?.preloadFiles) {
      filesToLoad.push(...pageParams.preloadFiles);
    } else if (hasSingle && pageParams?.preloadUrl && pageParams?.preloadName) {
      filesToLoad.push({
        name: pageParams.preloadName,
        url: pageParams.preloadUrl
      });
    }

    if (filesToLoad.length > 100) {
      setError(translatePreloadError('quoteErrCount'));
      setLoading(false);
      return;
    }

    const fetchModel = async (fileInfo: { name: string; url: string }): Promise<ConfiguredModel> => {
      const isLocal = fileInfo.url.startsWith('/');
      const fetchUrl = isLocal 
        ? fileInfo.url 
        : `${API_BASE}/models/download?url=${encodeURIComponent(fileInfo.url)}`;

      const res = await fetch(fetchUrl, { signal: AbortSignal.timeout(120000) });
      if (!res.ok) throw new Error(translatePreloadError('quoteErrRead'));
      if (Number(res.headers.get('Content-Length')) > maxFileBytes)
        throw new Error(translatePreloadError('quoteErrSize'));
      const buffer = await res.arrayBuffer();
      if (buffer.byteLength > maxFileBytes) throw new Error(translatePreloadError('quoteErrSize'));
      const parsed = await parseSTLAsync(buffer);
      if (!parsed.triangleCount) throw new Error(translatePreloadError('quoteErrEmpty'));
      return {
        id: crypto.randomUUID(),
        file: new File([buffer], fileInfo.name, { type: 'application/octet-stream' }),
        name: fileInfo.name,
        size: buffer.byteLength,
        modelData: parsed,
        slicedData: null,
        slicing: false,
        material: defaultFilament.material,
        color: defaultFilament.hex,
        infill: 20,
        layerHeight: 0.2,
        quantity: 1,
        error: null,
      };
    };

    const downloadAll = async () => {
      const batch: ConfiguredModel[] = [];
      for (const info of filesToLoad) batch.push(await fetchModel(info));
      return batch;
    };
    downloadAll()
      .then(newModels => {
        setModels(prev => [...prev, ...newModels]);
        if (newModels.length > 0) {
          setActiveModelId(newModels[0].id);
        }
      })
      .catch(err => {
        const messages = ['quoteErrSize', 'quoteErrEmpty'] as const;
        const message = messages.find(key => err instanceof Error && err.message === translatePreloadError(key));
        setError(translatePreloadError(message ?? 'quoteErrRead'));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [defaultFilament, pageParams, clearPageParams]);

  const infillLabels = [
    { value: 10, pct: '10%', left: '0%', descEn: 'Draft', descHe: 'טיוטה' },
    { value: 20, pct: '20%', left: '11.1%', descEn: 'Std', descHe: 'סטנדרט' },
    { value: 50, pct: '50%', left: '44.4%', descEn: 'Strong', descHe: 'חזק' },
    { value: 100, pct: '100%', left: '100%', descEn: 'Solid', descHe: 'מלא' },
  ];

  const addFiles = async (files: File[]) => {
    if (!defaultFilament || !files.length || loading || submitting || receipt) return;
    if (models.length + files.length > 100) return setError(t('quoteErrCount'));
    if (files.some(file => !file.name.toLowerCase().endsWith('.stl'))) return setError(t('quoteErrFormat'));
    if (files.some(file => file.size > maxFileBytes)) return setError(t('quoteErrSize'));

    setError(null);
    setLoading(true);
    try {
      // Parse sequentially so no order can be submitted with a partially loaded batch.
      const batch: ConfiguredModel[] = [];
      for (const file of files) {
        const modelData = await parseSTLAsync(await file.arrayBuffer());
        if (!modelData.triangleCount) return setError(t('quoteErrEmpty'));
        batch.push({
          id: crypto.randomUUID(),
          file,
          name: file.name,
          size: file.size,
          modelData,
          slicedData: null,
          slicing: false,
          material: defaultFilament.material,
          color: defaultFilament.hex,
          infill: 20,
          layerHeight: 0.2,
          quantity: 1,
          error: null,
        });
      }
      setModels(prev => [...prev, ...batch]);
      setActiveModelId(batch[0].id);
      if (!quoteStartedRef.current) {
        quoteStartedRef.current = true;
        trackEvent('quote_started', { source: 'direct' }, 'quote');
      }
    } catch {
      setError(t('quoteErrRead'));
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    void addFiles(Array.from(e.target.files ?? []));
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      void addFiles(Array.from(e.dataTransfer.files));
    }
  };

  const removeFile = (id: string) => {
    setModels(prev => {
      const filtered = prev.filter(m => m.id !== id);
      if (activeModelId === id) {
        setActiveModelId(filtered.length > 0 ? filtered[0].id : null);
      }
      return filtered;
    });
  };

  const handleMaterialChange = (modelId: string, newMat: MaterialType) => {
    const first = materialColors[newMat][0];
    if (!first) return;
    setModels(prev => prev.map(m => {
      if (m.id === modelId) {
        return {
          ...m,
          material: newMat,
          color: first.hex,
          slicedData: null,
          error: null
        };
      }
      return m;
    }));
  };

  const handleColorChange = (modelId: string, newColor: string) => {
    setModels(prev => prev.map(m => m.id === modelId ? { ...m, color: newColor } : m));
  };

  const handleInfillChange = (modelId: string, newInfill: number) => {
    setModels(prev => prev.map(m => {
      if (m.id === modelId) {
        return {
          ...m,
          infill: newInfill,
          slicedData: null,
          error: null
        };
      }
      return m;
    }));
  };

  const handleLayerHeightChange = (modelId: string, newHeight: LayerHeightType) => {
    setModels(prev => prev.map(m => {
      if (m.id === modelId) {
        return {
          ...m,
          layerHeight: newHeight,
          slicedData: null,
          error: null
        };
      }
      return m;
    }));
  };

  const handleQuantityChange = (modelId: string, newQty: number) => {
    setModels(prev => prev.map(m => m.id === modelId ? { ...m, quantity: Math.min(100, Math.max(1, Math.floor(newQty))) } : m));
  };

  const sliceModel = async (modelId: string, mat: MaterialType, inf: number, lh: LayerHeightType) => {
    const targetModel = models.find(m => m.id === modelId);
    if (!targetModel) return;

    setModels(prev => prev.map(m => m.id === modelId ? { ...m, slicing: true, error: null } : m));

    try {
      const data = await requestSlice(API_BASE, targetModel);
      setModels(prev => prev.map(m => m.id === modelId ? {
        ...m,
        slicing: false,
        slicedData: m.material === mat && m.infill === inf && m.layerHeight === lh ? data : null,
      } : m));
      quotePricedRef.current = true;
    } catch (err) {
      const he = language === 'he';
      const message = err instanceof Error ? err.message : '';
      const errMsg = message === 'Model Too Large'
        ? (he ? 'הדגם גדול מדי. הקטינו או פצלו אותו לפני ההעלאה.' : 'This model is too large. Scale or split it before uploading again.')
        : message === 'Invalid STL File' ? t('quoteErrEmpty')
        : (he ? 'חישוב המחיר נכשל. נסו שוב.' : 'Could not calculate the price. Please retry.');
      setModels(prev => prev.map(m => m.id === modelId ? {
        ...m,
        slicing: false,
        error: m.material === mat && m.infill === inf && m.layerHeight === lh ? errMsg : null,
        slicedData: null
      } : m));
    }
  };

  // Track quote_abandoned on page unload if priced but not ordered
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (quotePricedRef.current) {
        trackEvent('quote_abandoned', { totalEstimatedPrice: quotePriceRef.current }, 'quote');
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      // Also fire on SPA navigation away (component unmount)
      if (quotePricedRef.current) {
        trackEvent('quote_abandoned', { totalEstimatedPrice: quotePriceRef.current }, 'quote');
      }
    };
  }, []);

  const getMeasurements = (m: ConfiguredModel) => {
    if (m.slicedData) return m.slicedData;

    const { surfaceArea, volume } = m.modelData;
    const shellFraction = volume > 0 ? Math.min(1, (surfaceArea * 0.05) / volume) : 0;
    const plasticVolume = volume * (shellFraction + (1 - shellFraction) * (m.infill / 100));
    const minutesPerCm3 = m.layerHeight === 0.12 ? 3 : m.layerHeight === 0.28 ? 1.2 : 1.8;
    return {
      weightg: plasticVolume * densities[m.material],
      timeSeconds: plasticVolume * minutesPerCm3 * 60,
    };
  };

  const getModelPricing = (m: ConfiguredModel) => {
    const { weightg, timeSeconds } = getMeasurements(m);
    const price = m.slicedData?.pricing ?? slicePriceInIls(m.material, weightg, timeSeconds);
    const currencyMultiplier = price.currency === 'ILS' ? 1 : LEGACY_USD_TO_ILS;
    return {
      setupCost: price.setupCost * currencyMultiplier * m.quantity,
      materialCost: price.materialCost * currencyMultiplier * m.quantity,
      printTimeCost: price.printTimeCost * currencyMultiplier * m.quantity,
      total: Number((price.total * currencyMultiplier * m.quantity).toFixed(2)),
    };
  };

  const syncSlices = useEffectEvent((models: ConfiguredModel[]) => {
    const modelToSlice = models.some(m => m.slicing) ? undefined : models.find(m => !m.slicedData && !m.error);
    if (modelToSlice) {
      sliceModel(modelToSlice.id, modelToSlice.material, modelToSlice.infill, modelToSlice.layerHeight);
    }
    // Update the current total price ref for abandonment tracking
    const pricedModels = models.filter(m => m.slicedData);
    if (pricedModels.length > 0) {
      let total = 0;
      pricedModels.forEach(m => {
        const p = getModelPricing(m);
        total += p.total;
      });
      quotePriceRef.current = total;
    }
  });

  useEffect(() => {
    // The slice request claims the model immediately so it cannot start twice.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    syncSlices(models);
  }, [models]);

  const getPricing = () => {
    let totalSetup = 0;
    let totalMaterial = 0;
    let totalPrintTime = 0;
    let total = 0;

    models.forEach(m => {
      const p = getModelPricing(m);
      totalSetup += p.setupCost;
      totalMaterial += p.materialCost;
      totalPrintTime += p.printTimeCost;
      total += p.total;
    });

    return {
      setupCost: Number(totalSetup.toFixed(2)),
      materialCost: Number(totalMaterial.toFixed(2)),
      printTimeCost: Number(totalPrintTime.toFixed(2)),
      total: Number(total.toFixed(2)),
    };
  };

  const getWeight = (m: ConfiguredModel) => Number(getMeasurements(m).weightg.toFixed(1));

  const getPrintTime = (m: ConfiguredModel) => {
    const prepMinutes = 6.5;
    const totalMinutes = Math.round(prepMinutes + getMeasurements(m).timeSeconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    
    if (language === 'he') {
      if (hours === 0) return `${mins} דק׳`;
      return `${hours} שעות ו-${mins} דק׳`;
    }
    if (hours === 0) return `${mins}m`;
    return `${hours}h ${mins}m`;
  };

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || receipt || loading || refreshing || unavailable) return;
    if (!form.name.trim() || !form.email.trim()) {
      setError(t('quoteFormAlert'));
      return;
    }

    if (!orderModelsAreReady(models)) {
      setError(language === 'he'
        ? 'יש להמתין עד שכל הקבצים יסיימו חישוב לפני שליחת ההזמנה.'
        : 'Please wait until every model has finished slicing before submitting.');
      setModels(prev => prev.map(m => !m.slicing && !m.slicedData?.fileKey
        ? { ...m, error: null }
        : m));
      return;
    }

    submittingRef.current = true;
    setError(null);
    setSubmitting(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const result = await submitPrintRequest(
        API_BASE, form, models, thingiverseUrl ? { thingiverseUrl, thingiverseName } : undefined,
      );
      if (result.status === 'expired') {
        setModels(prev => prev.map(m => ({ ...m, slicedData: null, slicing: false, error: null })));
        setError(language === 'he'
          ? 'תוקף ההצעה פג. בדקו את המחיר החדש לפני שליחה חוזרת.'
          : 'Your quote expired. Review the updated price before submitting again.');
        return;
      }
      if (result.status === 'unavailable') {
        reload();
        setError(language === 'he'
          ? 'המלאי השתנה. בדקו את בחירת החומר והצבע לפני שליחה חוזרת.'
          : 'Stock has changed. Check the material and color before submitting again.');
        return;
      }
      if (result.status === 'conflict') {
        setError(language === 'he'
          ? 'כבר התקבלה בקשה לקבצים האלה. צרו איתנו קשר לפני שליחה נוספת.'
          : 'A request already exists for these files. Contact us before submitting again.');
        return;
      }
      const saved = result.receipt;
      quotePricedRef.current = false;
      setReceipt(saved);
      trackEvent('quote_ordered', { orderId: saved.id, totalWithVat: saved.totalIls ?? totalWithVat }, 'quote');
    } catch {
      setError(language === 'he'
          ? 'לא התקבל אישור. נסו שוב עם אותם קבצים ופרטים או צרו איתנו קשר.'
          : 'We couldn’t confirm your request. Retry with the same files and details or contact us.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const startNewEstimate = () => {
    setModels([]);
    setActiveModelId(null);
    setReceipt(null);
    setError(null);
    quoteStartedRef.current = false;
    setForm({ name: '', email: '', phone: '', comments: '' });
    setThingiverseUrl('');
    setThingiverseName('');
    didPreloadRef.current = false;
  };

  const he = language === 'he';
  const canSubmitOrder = orderModelsAreReady(models);
  const pricing = canSubmitOrder ? getPricing() : null;
  const subtotal = pricing?.total ?? 0;
  const vatRate = models.find(model => model.slicedData?.pricing)?.slicedData?.pricing?.vatRate ?? DEFAULT_VAT_RATE;
  const vatAmount = Number((subtotal * vatRate).toFixed(2));
  const totalWithVat = Number((subtotal + vatAmount).toFixed(2));
  const failedModel = models.find(m => m.error);
  const duplicateSlices = !canSubmitOrder && models.length > 0 && models.every(m => m.slicedData);
  const hasSliceErrors = Boolean(failedModel || duplicateSlices);
  const alert = (failedModel && `${failedModel.name} — ${failedModel.error}`) || error ||
    (duplicateSlices && (language === 'he' ? 'נדרש חישוב חדש לקבצים.' : 'Please recalculate these files.'));

  const activeModel = models.find((m) => m.id === activeModelId) || null;

  const getMaterialVisualPreset = (mat: MaterialType) => {
    if (mat === 'TPU') return 'matte';
    if (mat === 'PETG') return 'glossy';
    return 'glossy';
  };

  return (
    <div className="relative quote-page pb-20 pt-8" style={{ direction: direction }}>
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept=".stl" 
        className="hidden" 
        multiple
      />
      <div className="bg-glow-purple" />
      <div className="bg-glow-pink" />

      <div className="container mx-auto px-6">
        {/* --- HEADER --- */}
        {models.length === 0 && (
          <PageIntro art="quote" title={t('quoteTitle')} description={t('quoteDesc')}/>
        )}

        {/* --- ERROR MESSAGE --- */}
        {alert && (
          <div role="alert"
            className="max-w-2xl mx-auto mb-6 p-4 rounded-xl border text-sm flex items-center justify-between"
            style={{ borderColor: 'rgba(239, 68, 68, 0.2)', backgroundColor: 'rgba(239, 68, 68, 0.05)', color: '#ef4444' }}
          >
            <span>{alert}</span>
            <div className="flex items-center gap-3">
              {hasSliceErrors && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setModels(prev => prev.map(m => m.error || duplicateSlices
                      ? { ...m, slicedData: null, slicing: false, error: null }
                      : m));
                  }}
                  className="font-semibold bg-transparent border-none cursor-pointer underline"
                  style={{ color: '#ef4444' }}
                >
                  {language === 'he' ? 'נסו לחשב שוב' : 'Retry slicing'}
                </button>
              )}
              {error && !failedModel && <button aria-label={language === 'he' ? 'סגירה' : 'Dismiss'} onClick={() => setError(null)} className="font-bold bg-transparent border-none cursor-pointer" style={{ color: '#ef4444' }}>×</button>}
            </div>
          </div>
        )}

        {!receipt && !submitting && !defaultFilament && (
          <div className="card-glass max-w-lg mx-auto text-center" role="status">
            {refreshing ? (language === 'he' ? 'בודקים זמינות חומרים…' : 'Checking materials…') : (
              <>
                <p>{catalogError
                  ? (language === 'he' ? 'לא הצלחנו לטעון את מלאי הצבעים.' : 'We couldn’t load the available colors.')
                  : (language === 'he' ? 'אין כרגע חומרים זמינים להדפסה.' : 'No materials are currently available.')}</p>
                <button type="button" className="btn-secondary mt-2" onClick={reload}>
                  {language === 'he' ? 'בדיקה חוזרת' : 'Check again'}
                </button>
              </>
            )}
          </div>
        )}

        {/* --- LOADING --- */}
        {loading && (
          <div className="card-glass max-w-lg mx-auto py-16 text-center flex flex-col items-center gap-4" style={{ backgroundColor: '#ffffff' }}>
            <RefreshCw className="h-10 w-10 animate-spin" style={{ color: 'var(--primary)' }} />
            <h3 className="text-lg font-heading">{t('quoteLoading')}</h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{t('quoteLoadingSub')}</p>
          </div>
        )}

        {/* --- STEP 1: UPLOAD ZONE --- */}
        {models.length === 0 && defaultFilament && !loading && (
          <div 
            className="max-w-2xl mx-auto dropzone"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            <div className="flex flex-col items-center gap-4">
              <div 
                className="flex h-16 w-16 items-center justify-center rounded-2xl border" 
                style={{ backgroundColor: 'rgba(249, 115, 22, 0.08)', borderColor: 'rgba(249, 115, 22, 0.2)', color: 'var(--primary)' }}
              >
                <Upload className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-lg font-heading font-bold" style={{ color: 'var(--text-primary)' }}>{t('quoteUploadTitle')}</h3>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{t('quoteUploadSub')}</p>
              </div>
              <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-secondary mt-2 py-2 px-5 text-sm">
                {t('quoteUploadBtn')}
              </button>
            </div>
          </div>
        )}

        {/* --- STEP 2: DETAILS, ESTIMATION & CONFIG --- */}
        {models.length > 0 && activeModel && !loading && !receipt && !submitting && (
          <div className="quote-workspace">
            <div className="quote-preview">
              <div className="quote-heading">
                <h1>{he ? 'הצעת מחיר להדפסה' : 'Print quote'}</h1>
                <button type="button" onClick={() => fileInputRef.current?.click()}>
                  <Plus size={18}/>{he ? 'הוספת קובץ' : 'Add file'}
                </button>
              </div>
              <div className="quote-files">
                {models.map(m => (
                  <div key={m.id} className="quote-file" data-selected={m.id === activeModel.id}>
                    <button type="button" onClick={() => setActiveModelId(m.id)} aria-pressed={m.id === activeModel.id}>
                      <Box size={22} color={m.color} fill={m.color} fillOpacity={0.22}/>
                      <span><bdi dir="ltr" title={m.name}>{m.name}</bdi>
                        <small dir="ltr">{(m.size / 1048576).toFixed(2)} MB · {m.material} · ×{m.quantity}</small>
                      </span>
                    </button>
                    <button type="button" aria-label={t('quoteRemoveModel') + ' ' + m.name} onClick={() => removeFile(m.id)}>
                      <Trash2 size={16}/>
                    </button>
                  </div>
                ))}
              </div>

              {/* Model Canvas */}
              <div className="responsive-canvas">
                <Suspense fallback={<p role="status">{language === 'he' ? 'טוען מודל…' : 'Loading 3D model…'}</p>}>
                <ModelViewer 
                  data={activeModel.modelData} 
                  color={activeModel.color} 
                  materialType={getMaterialVisualPreset(activeModel.material)}
                  autoRotate={autoRotate}
                />
                </Suspense>
                
                {/* Auto Rotate Control */}
                <button
                  onClick={() => setAutoRotate(!autoRotate)}
                  className="absolute top-4 py-1.5 px-3 rounded-lg border text-xs font-semibold backdrop-blur-md transition-colors cursor-pointer"
                  style={{
                    right: language === 'he' ? 'auto' : '1rem',
                    left: language === 'he' ? '1rem' : 'auto',
                    backgroundColor: autoRotate ? 'rgba(249, 115, 22, 0.1)' : 'rgba(255,255,255,0.85)',
                    borderColor: autoRotate ? 'rgba(249, 115, 22, 0.3)' : 'rgba(0, 0, 0, 0.06)',
                    color: autoRotate ? 'var(--primary)' : 'var(--text-secondary)'
                  }}
                >
                  {autoRotate ? t('quoteRotateOn') : t('quoteRotateOff')}
                </button>
              </div>

              {/* Specs Breakdown */}
              <div className="quote-specs">
                <div className="p-4 rounded-xl border text-center" style={{ backgroundColor: '#ffffff', borderColor: 'rgba(0, 0, 0, 0.05)' }}>
                  <span className="block text-[10px] uppercase font-semibold" style={{ color: 'var(--text-muted)' }}>{t('quoteSpecVolume')}</span>
                  <span className="text-lg font-bold font-heading" style={{ color: 'var(--text-primary)' }}>{activeModel.modelData.volume} <span className="text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>cm³</span></span>
                </div>
                <div className="p-4 rounded-xl border text-center" style={{ backgroundColor: '#ffffff', borderColor: 'rgba(0, 0, 0, 0.05)' }}>
                  <span className="block text-[10px] uppercase font-semibold" style={{ color: 'var(--text-muted)' }}>{t('quoteSpecWeight')}</span>
                  {activeModel.slicing ? (
                    <span className="flex items-center justify-center gap-1.5 text-sm font-semibold mt-1" style={{ color: 'var(--primary)', height: '28px' }}>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" /> {language === 'he' ? 'מחשב...' : 'Slicing...'}
                    </span>
                  ) : (
                    <span className="text-lg font-bold font-heading" style={{ color: 'var(--text-primary)' }}>{getWeight(activeModel)} <span className="text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>g</span></span>
                  )}
                </div>
                <div className="p-4 rounded-xl border text-center col-span-1" style={{ backgroundColor: '#ffffff', borderColor: 'rgba(0, 0, 0, 0.05)' }}>
                  <span className="block text-[10px] uppercase font-semibold" style={{ color: 'var(--text-muted)' }}>{t('quoteSpecTime')}</span>
                  {activeModel.slicing ? (
                    <span className="flex items-center justify-center gap-1.5 text-sm font-semibold mt-1" style={{ color: 'var(--primary)', height: '28px' }}>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" /> {language === 'he' ? 'מחשב...' : 'Slicing...'}
                    </span>
                  ) : (
                    <span className="text-lg font-bold font-heading" style={{ color: 'var(--text-primary)' }}>{getPrintTime(activeModel)}</span>
                  )}
                </div>
                <div className="p-4 rounded-xl border text-center" style={{ backgroundColor: '#ffffff', borderColor: 'rgba(0, 0, 0, 0.05)' }}>
                  <span className="block text-[10px] uppercase font-semibold" style={{ color: 'var(--text-muted)' }}>{t('quoteSpecBounding')}</span>
                  <span className="text-xs font-bold font-mono block mt-1" style={{ color: 'var(--text-secondary)', direction: 'ltr' }}>
                    {activeModel.modelData.boundingBox ? (
                      `${activeModel.modelData.boundingBox.width.toFixed(0)} × ${activeModel.modelData.boundingBox.depth.toFixed(0)} × ${activeModel.modelData.boundingBox.height.toFixed(0)} mm`
                    ) : (
                      'N/A'
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="quote-sidebar">
              <section className="quote-settings">
                <header><h2>{he ? 'הגדרות הדפסה' : 'Print settings'}</h2>
                  <bdi dir="ltr" title={activeModel.name}>{activeModel.name}</bdi>
                </header>
                <div className="form-group">
                  <span className="form-label">{t('quoteConfigMaterial')}</span>
                  <div className="quote-choices">
                    {materials.map(mat => (
                      <button key={mat} disabled={!materialColors[mat].length}
                        aria-pressed={activeModel.material === mat}
                        onClick={() => mat !== activeModel.material && handleMaterialChange(activeModel.id, mat)}>
                        {mat}
                      </button>
                    ))}
                  </div>
                </div>
                {/* Color Selector */}
                <div className="form-group">
                  <label className="form-label">{t('quoteConfigColor')}</label>
                  <div className="quote-swatches">
                    {(materialColors[activeModel.material] || []).map((c) => (
                      <button
                        key={c.hex}
                        aria-pressed={activeModel.color === c.hex}
                        aria-label={language === 'he' ? c.nameHe : c.nameEn}
                        onClick={() => c.stock && handleColorChange(activeModel.id, c.hex)}
                        disabled={!c.stock}
                        className="group relative h-9 w-9 rounded-full border transition-transform hover:scale-110"
                        style={{ 
                          backgroundColor: c.hex,
                          borderColor: activeModel.color === c.hex ? 'var(--primary)' : 'rgba(0,0,0,0.1)',
                          boxShadow: activeModel.color === c.hex ? '0 0 10px rgba(249, 115, 22, 0.4)' : 'none',
                          opacity: c.stock ? 1 : 0.25,
                          cursor: c.stock ? 'pointer' : 'not-allowed'
                        }}
                        title={`${language === 'he' ? c.nameHe : c.nameEn}${!c.stock ? (language === 'he' ? ' (חסר במלאי)' : ' (Out of Stock)') : ''}`}
                      >
                        {activeModel.color === c.hex && (
                          <span className="absolute inset-0 m-auto h-2 w-2 rounded-full bg-white shadow-sm border border-slate-900" />
                        )}
                      </button>
                    ))}
                  </div>
                  <span className="text-[10px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                    {t('quoteConfigColorSel')}{' '}
                    {language === 'he' 
                      ? (materialColors[activeModel.material].find(c => c.hex === activeModel.color)?.nameHe || 'מותאם אישית') 
                      : (materialColors[activeModel.material].find(c => c.hex === activeModel.color)?.nameEn || 'Custom')}
                  </span>
                </div>

                {/* Infill slider */}
                <div className="form-group">
                  <div className="flex justify-between items-center">
                    <label className="form-label">{t('quoteConfigInfill')}</label>
                    <span className="text-xs font-bold font-heading" style={{ color: 'var(--primary)' }}>{activeModel.infill}%</span>
                  </div>
                  <input 
                    type="range" aria-label={t('quoteConfigInfill')} 
                    min="10" 
                    max="100" 
                    step="5"
                    value={activeModel.infill}
                    onChange={(e) => handleInfillChange(activeModel.id, parseInt(e.target.value))}
                    className="w-full h-1.5 rounded-lg cursor-pointer"
                    style={{ accentColor: 'var(--primary)', backgroundColor: 'var(--bg-dark)' }}
                  />
                  <div className="quote-choices" style={{ direction: 'ltr' }}>
                    {infillLabels.map((lbl) => (
                      <button
                        key={lbl.value}
                        type="button"
                        aria-pressed={activeModel.infill === lbl.value}
                        onClick={() => activeModel.infill !== lbl.value && handleInfillChange(activeModel.id, lbl.value)}
                        className="py-2 px-1 text-center rounded-lg border text-xs font-semibold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5"
                      >
                        <span className="block font-heading text-[11px] leading-none">{lbl.pct}</span>
                        <span className="block text-[8px] font-normal leading-none" >
                          {language === 'he' ? lbl.descHe : lbl.descEn}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quality options */}
                <div className="form-group">
                  <label className="form-label">{t('quoteConfigQuality')}</label>
                  <div className="quote-choices">
                    {[0.12, 0.20, 0.28].map((h) => (
                      <button
                        key={h}
                        aria-pressed={activeModel.layerHeight === h}
                        onClick={() => activeModel.layerHeight !== h && handleLayerHeightChange(activeModel.id, h as LayerHeightType)}
                        className="py-2.5 px-2 text-center rounded-lg border text-xs font-semibold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5"
                      >
                        <span className="block font-heading" style={{ direction: 'ltr' }}>{h.toFixed(2)} mm</span>
                        <span className="block text-[8px] font-normal uppercase" style={{ color: 'var(--text-muted)' }}>
                          {h === 0.12 ? t('quoteConfigQualityFine') : h === 0.28 ? t('quoteConfigQualityDraft') : t('quoteConfigQualityStd')}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quantity and Counter */}
                <div className="flex justify-between items-center border-t pt-4" style={{ borderTopColor: 'rgba(0, 0, 0, 0.05)' }}>
                  <span className="form-label">{t('quoteConfigQuantity')}</span>
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => handleQuantityChange(activeModel.id, Math.max(1, activeModel.quantity - 1))}
                      className="h-8 w-8 rounded-lg border text-xl font-bold flex items-center justify-center transition-colors cursor-pointer"
                      style={{ backgroundColor: 'var(--bg-dark)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    >
                      -
                    </button>
                    <span className="text-sm font-bold font-heading min-w-[20px] text-center" style={{ color: 'var(--text-primary)' }}>{activeModel.quantity}</span>
                    <button 
                      onClick={() => handleQuantityChange(activeModel.id, activeModel.quantity + 1)}
                      disabled={activeModel.quantity >= 100}
                      aria-label={language === 'he' ? 'הגדלת כמות' : 'Increase quantity'}
                      className="h-8 w-8 rounded-lg border text-xl font-bold flex items-center justify-center transition-colors cursor-pointer"
                      style={{ backgroundColor: 'var(--bg-dark)', borderColor: 'var(--border-color)', color: 'var(--text-primary)', opacity: activeModel.quantity >= 100 ? 0.5 : 1 }}
                    >
                      +
                    </button>
                  </div>
                </div>
              </section>
              <section className="quote-price" aria-live="polite" aria-atomic="true">
                <div className="quote-total">
                  <div><h2>{he ? 'סה״כ כולל מע״מ' : 'Total incl. VAT'}</h2>
                    <small>{t('quoteSummaryExcl')}</small>
                  </div>
                  {pricing ? <strong dir="ltr">{formatPrice(totalWithVat)}</strong> :
                    <span role="status">{hasSliceErrors ? (he ? 'החישוב נכשל' : 'Calculation failed') :
                      <><RefreshCw size={16} className="animate-spin"/>{he ? 'מחשבים מחיר…' : 'Calculating…'}</>}
                    </span>}
                </div>
                {pricing && (
                  <details>
                    <summary>{he ? 'פירוט המחיר' : 'Price breakdown'}</summary>
                    <div className="flex flex-col gap-2">
                  {models.map((m, index) => {
                    const mp = getModelPricing(m);
                    return (
                      <div key={m.id} className="flex justify-between items-center py-1.5 border-b border-dashed border-slate-100 last:border-0">
                        <div className="flex flex-col min-w-0 flex-1">
                          <span className="font-bold truncate max-w-[180px]">
                            {language === 'he' ? `מודל ${index + 1}` : `Model ${index + 1}`}: {m.name}
                          </span>
                          <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            {m.quantity}x {m.material} ({m.layerHeight}mm, {m.infill}%)
                          </span>
                        </div>
                        <span className="font-semibold shrink-0">{formatPrice(mp.total)}</span>
                      </div>
                    );
                  })}
                  
                  <div className="flex justify-between border-t border-dashed pt-2 mt-1 text-[10px]" style={{ borderTopColor: 'rgba(0,0,0,0.06)' }}>
                    <span>{t('quoteSummarySetup')}</span>
                    <span>{formatPrice(pricing.setupCost)}</span>
                  </div>
                  <div className="flex justify-between text-[10px]">
                    <span>{t('quoteSummaryMaterial')}</span>
                    <span>{formatPrice(pricing.materialCost)}</span>
                  </div>
                  <div className="flex justify-between text-[10px]">
                    <span>{t('quoteSummaryRuntime')}</span>
                    <span>{formatPrice(pricing.printTimeCost)}</span>
                  </div>
                  <div className="flex justify-between border-t border-dashed pt-1.5 mt-1.5 text-[10px] font-semibold" style={{ borderTopColor: 'rgba(0,0,0,0.06)' }}>
                    <span>{language === 'he' ? 'סה"כ לפני מע"מ' : 'Subtotal (excl. VAT)'}</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>{language === 'he' ? 'מע״מ' : 'VAT'} ({Math.round(vatRate * 100)}%)</span>
                    <span>{formatPrice(vatAmount)}</span>
                  </div>
                </div>

                  </details>
                )}
                {!pricing && <div className="quote-progress">{hasSliceErrors
                  ? (he ? 'נסו לחשב שוב בראש העמוד' : 'Retry at the top of the page')
                  : (he ? 'קבצים מוכנים' : 'Files ready') + ' ' + models.filter(m => m.slicedData).length + '/' + models.length}</div>}
              </section>

              {/* Checkout Form */}
              <div className="quote-contact">
                <h3 className="text-base font-bold font-heading mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                  <Send className="h-4.5 w-4.5" style={{ color: 'var(--primary)' }} /> {t('quoteFormTitle')}
                </h3>
                <p className="text-sm mb-4">{t('quoteFormNote')}</p>
                {unavailable && defaultFilament && (
                  <button type="button" className="btn-secondary mb-4" onClick={() => setActiveModelId(unavailable.id)}>
                    {language === 'he' ? 'הצבע אזל. בחרו צבע או חומר אחר עבור' : 'Color unavailable. Choose another material or color for'} {unavailable.name}
                  </button>
                )}
                <OrderContactForm
                  form={form}
                  onChange={(field, value) => setForm(previous => ({ ...previous, [field]: value }))}
                  onSubmit={handleOrderSubmit}
                  canSubmitOrder={canSubmitOrder}
                  inventoryPending={refreshing || Boolean(unavailable)}
                  hasSliceErrors={hasSliceErrors}
                  submitting={submitting}
                />
              </div>

            </div>

          </div>
        )}

        {submitting && (
          <div role="status" className="max-w-md mx-auto card-glass py-12 text-center flex flex-col gap-4 items-center">
            <RefreshCw aria-hidden="true" className="h-8 w-8 animate-spin" />
            <p className="font-semibold">{t('quoteSubmitTitle')}</p>
            <p className="text-sm">{t('quoteSubmitStep1')}</p>
          </div>
        )}

        {/* --- STEP 4: SUCCESS BOARD --- */}
        {receipt && (
          <div role="status" className="max-w-lg mx-auto card-glass p-8 text-center flex flex-col items-center gap-6 animate-fadeInUp" style={{ backgroundColor: '#ffffff' }}>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <CheckCircle2 className="h-10 w-10" />
            </div>

            <div>
              <h3 className="text-2xl font-bold font-heading" style={{ color: 'var(--text-primary)' }}>{t('quoteSuccessTitle')}</h3>
              <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>
                {t('quoteSuccessDesc1')}{' '}
                <bdi dir="ltr" style={{ overflowWrap: 'anywhere' }}>{form.email.trim()}</bdi>.
              </p>
            </div>

            <div className="w-full rounded-xl p-4 border text-left text-xs flex flex-col gap-2" style={{ backgroundColor: 'var(--bg-dark)', borderColor: 'var(--border-color)', direction: direction }}>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>{t('quoteSuccessRef')}</span>
                <span className="font-bold font-mono" dir="ltr" style={{ color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>{receipt.id}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>{t('quoteSuccessMat')}</span>
                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                  {models.map(m => m.material).filter((v, i, a) => a.indexOf(v) === i).join(', ')}
                </span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>{t('quoteSuccessRes')}</span>
                <span className="font-medium" style={{ color: 'var(--text-primary)', direction: 'ltr' }}>
                  {models.map(m => `${m.layerHeight.toFixed(2)}mm`).filter((v, i, a) => a.indexOf(v) === i).join(', ')}
                </span>
              </div>
              <div className="flex justify-between border-t pt-2 mt-2" style={{ borderTopColor: 'rgba(0,0,0,0.06)' }}>
                <span className="font-bold">{receipt.totalIls == null ? t('quoteSuccessCost') : language === 'he' ? 'סה״כ כולל מע״מ' : 'Total incl. VAT'}</span>
                <span className="text-emerald-600 font-extrabold text-sm font-heading">{formatPrice(receipt.totalIls ?? totalWithVat)}</span>
              </div>
            </div>

            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {t('quoteSummaryExcl')}. {t('quoteSuccessNotice')}
            </p>

            {thingiverseUrl && (
              <div className="w-full rounded-xl p-3 border text-xs flex items-start gap-3" style={{ backgroundColor: 'rgba(249,115,22,0.05)', borderColor: 'rgba(249,115,22,0.2)' }}>
                <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 mt-0.5" fill="currentColor" style={{ color: 'var(--primary)' }}><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                <div className="min-w-0">
                  <span className="font-bold block" style={{ color: 'var(--text-primary)' }}>{language === 'he' ? 'מקור מ-Thingiverse' : 'Sourced from Thingiverse'}</span>
                  <a href={thingiverseUrl} target="_blank" rel="noreferrer" className="underline truncate block" style={{ color: 'var(--primary)', direction: 'ltr' }}>{thingiverseName || thingiverseUrl}</a>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 w-full">
              {setCurrentPage && (
                <button
                  onClick={() => setCurrentPage('home')}
                  className="btn-secondary flex-1 justify-center"
                >
                  {language === 'he' ? '← חזרה לדף הבית' : '← Back to Home'}
                </button>
              )}
              <button 
                onClick={startNewEstimate} 
                className="btn-primary flex-1 justify-center"
              >
                {t('quoteSuccessBtn')}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
