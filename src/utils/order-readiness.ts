export interface OrderSliceState {
  slicing: boolean;
  error: string | null;
  slicedData: { fileKey?: string } | null;
}

export function orderModelsAreReady(models: OrderSliceState[]): boolean {
  const keys = new Set<string>();
  return models.length > 0 && models.length <= 100 && models.every(model => {
    const key = model.slicedData?.fileKey?.trim();
    if (model.slicing || model.error || !key || keys.has(key)) return false;
    keys.add(key);
    return true;
  });
}

interface SliceResult {
  fileKey: string;
  weightg: number;
  timeSeconds: number;
  material?: string;
  pricing?: {
    currency?: 'USD' | 'ILS';
    setupCost: number;
    materialCost: number;
    printTimeCost: number;
    total: number;
    vatRate: number;
  };
}

export function validSlice(data: SliceResult | null, material: string): data is SliceResult {
  if (typeof data?.fileKey !== 'string' || !data.fileKey.trim() ||
      (data.material != null && data.material !== material) ||
      !Number.isFinite(data.weightg) || data.weightg < 0 ||
      !Number.isFinite(data.timeSeconds) || data.timeSeconds < 0) return false;
  const price = data.pricing;
  if (price == null) return true;
  return (price.currency == null || price.currency === 'ILS' || price.currency === 'USD') &&
    [price.setupCost, price.materialCost, price.printTimeCost, price.total, price.vatRate]
      .every(amount => Number.isFinite(amount) && amount >= 0) && price.vatRate <= 1;
}

export type { SliceResult };
