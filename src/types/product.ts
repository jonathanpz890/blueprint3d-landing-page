import type { ProductStudio } from './productStudio';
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
