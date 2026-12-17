import {
  CATEGORIES,
  CUSTOM_TEMPLATE_CATEGORIES,
  findStoreCategory,
} from '@/data/categories';

/**
 * Clean REST/Backend integration boundary for catalog queries.
 * Connect fetch('/api/...') calls here when wiring PostgreSQL/NestJS.
 */

export function getAllStoreCategories() {
  return CATEGORIES;
}

export function getStoreCategoryBySlug(slugOrId) {
  return findStoreCategory(slugOrId);
}

export function getCustomServiceById(serviceId) {
  const key = String(serviceId || '').trim().toLowerCase();
  return CUSTOM_TEMPLATE_CATEGORIES.find((c) => c.id === key) || null;
}

export function getProductById(productId, items = []) {
  const key = String(productId || '').trim();
  return items.find((p) => p.id === key) || null;
}

export function getProductUrl(product, currentPathname = '/') {
  if (!product) return '/shop';
  if (currentPathname.startsWith('/shop')) {
    return `/shop/product/${product.id}`;
  }
  const storeMatch = currentPathname.match(/^\/store\/([^/]+)/);
  const cat = findStoreCategory(product.categoryId);
  const categorySegment = storeMatch?.[1] || cat?.slug || product.categoryId;
  return `/store/${categorySegment}/product/${product.id}`;
}
