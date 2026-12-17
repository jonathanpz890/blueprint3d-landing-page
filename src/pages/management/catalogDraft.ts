import type { Product } from './types';

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function productNamePatch(
  draft: Partial<Product>,
  key: 'nameEn' | 'nameHe',
  name: string,
  isNew: boolean,
): Partial<Product> {
  if (key === 'nameEn' && isNew && (!draft.slug || draft.slug === slugify(draft.nameEn || ''))) {
    return { nameEn: name, slug: slugify(name) };
  }
  return { [key]: name };
}

// Older clients read just imageUrl. Keep it aligned with the gallery's first photo.
export function photoPatch(imageUrls: string[]) {
  return { imageUrl: imageUrls[0] || '', imageUrls };
}

export function isPhotoUrl(value: string) {
  if (!value || value.length > 2048 || /[\s\\]/.test(value)) return false;
  if (value.startsWith('/')) return value.length > 1 && !value.startsWith('//');
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}
