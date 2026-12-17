import { legacyPriceToIls } from '../../utils/quoteCurrency';
import type { ProductStudio } from '../../types/productStudio';
import type { ManagementTab } from '../../routes';
export interface Order {
  id: string;
  customer: {
    name: string;
    email: string;
    manualId?: string;
    phone?: string;
    comments: string;
  };
  models: {
    name: string;
    size: number;
    material: string;
    color: string;
    infill: number;
    layerHeight: number;
    quantity: number;
    weightg: number;
    timeSeconds: number;
    price: number;
    fileKey?: string;
  }[];
  currency?: 'ILS' | 'USD';
  subtotal: number;
  vatAmount: number;
  totalWithVat: number;
  status: 'pending' | 'slicing' | 'printing' | 'completed' | 'shipped';
  createdAt: string;
  thingiverseUrl?: string;
  thingiverseName?: string;
}

// The current API requires a unique email as its customer key. Keep the
// reserved, non-deliverable address confined to the API boundary.
const manualAddress = /^manual-([\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12})@no-email\.invalid$/i;

export function customerKey(customer: Order['customer']) {
  return customer.email.toLowerCase() || `manual:${customer.manualId}`;
}

export function apiCustomer({ manualId, email, ...details }: Order['customer']) {
  return { ...details, email: email.trim() || `manual-${manualId ?? crypto.randomUUID()}@no-email.invalid` };
}

export function normalizeOrder(order: Order): Order {
  const { customer } = order;
  const manualId = manualAddress.exec(customer.email)?.[1];
  if (manualId || !customer.email) {
    order = {
      ...order,
      customer: { ...customer, email: '', manualId: manualId ?? customer.manualId ?? crypto.randomUUID() },
    };
  }
  if (order.currency === 'ILS') return order;
  return {
    ...order,
    currency: 'ILS',
    models: order.models.map(model => ({ ...model, price: legacyPriceToIls(model.price) })),
    subtotal: legacyPriceToIls(order.subtotal),
    vatAmount: legacyPriceToIls(order.vatAmount),
    totalWithVat: legacyPriceToIls(order.totalWithVat),
  };
}

export interface ModelingRequest {
  id: string;
  name: string;
  email: string;
  phone?: string;
  projectName: string;
  description: string;
  dimensions: string;
  notes: string;
  status: 'new' | 'reviewing' | 'quoted' | 'in_progress' | 'completed';
  createdAt: string;
}

export interface Filament {
  id: string;
  material: ('PLA' | 'PETG' | 'TPU')[];
  nameEn: string;
  nameHe: string;
  hex: string;
  stock: boolean;
  active: boolean;
  isDefault?: boolean;
}

export interface GalleryItem {
  id: string;
  titleEn: string;
  titleHe: string;
  descEn: string;
  descHe: string;
  material: string;
  layerHeight: string;
  infill: string;
  weight: string;
  time: string;
  imageUrl: string;
  /** Additional gallery photos; imageUrl remains the legacy/cover image. */
  imageUrls?: string[];
  category: 'fdm' | 'flexible' | 'mechanical' | 'artistic';
  createdAt: string;
}

export interface Article {
  id: string;
  slug: string;
  titleEn: string;
  titleHe: string;
  excerptEn: string;
  excerptHe: string;
  bodyEn: string;
  bodyHe: string;
  coverImageUrl: string;
  status: 'draft' | 'published';
  isSample: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  hasPreview?: boolean;
  previewKey?: 'magic-box' | null;
  studio?: ProductStudio;
  id: string;
  slug: string;
  nameEn: string;
  nameHe: string;
  descriptionEn: string;
  descriptionHe: string;
  categoryEn: string;
  categoryHe: string;
  imageUrl: string;
  imageUrls?: string[];
  active: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface ManagementProps {
  productId?: string;
  initialTab?: ManagementTab;
  setCurrentPage: (page: string) => void;
}
