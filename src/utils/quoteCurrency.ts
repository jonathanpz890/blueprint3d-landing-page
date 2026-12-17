// Fixed shop pricing conversion for quotes and orders from older API versions.
export const LEGACY_USD_TO_ILS = 3.7;
export const DEFAULT_VAT_RATE = 0.18;
export const ilsPerGram = { PLA: 0.10, PETG: 0.10, TPU: 0.15 } as const;
export const setupFeeIls = 7 * LEGACY_USD_TO_ILS;
export const hourlyRateIls = 0.9 * LEGACY_USD_TO_ILS;
export const densities = { PLA: 1.24, PETG: 1.27, TPU: 1.21 };

// Some slicers return the completed job and measurements without a price.
// Match checkout's unit costs and round only after multiplying by quantity.
export function slicePriceInIls(material: keyof typeof ilsPerGram, weightg: number, timeSeconds: number) {
  const setupCost = setupFeeIls;
  const materialCost = weightg * ilsPerGram[material];
  const printTimeCost = (timeSeconds / 3600) * hourlyRateIls;
  return {
    currency: 'ILS' as const,
    vatRate: DEFAULT_VAT_RATE,
    setupCost,
    materialCost,
    printTimeCost,
    total: setupCost + materialCost + printTimeCost,
  };
}

export function legacyPriceToIls(amount: number): number {
  return Number((amount * LEGACY_USD_TO_ILS).toFixed(2));
}

// A saved request is valid even when an older API returns only its reference.
// In that case keep the estimate explicitly labelled and never invite a duplicate.
export function orderReceipt(result: {
  success?: boolean;
  data?: { id?: string; currency?: string; totalWithVat?: number };
} | null) {
  const data = result?.data;
  if (result?.success !== true || typeof data?.id !== 'string' || !data.id.trim()) return null;
  const total = data.totalWithVat;
  const totalIls = typeof total !== 'number' || !Number.isFinite(total) || total < 0
    ? null
    : data.currency === 'ILS' ? total
    : data.currency === 'USD' ? legacyPriceToIls(total) : null;
  return { id: data.id.trim(), totalIls };
}
