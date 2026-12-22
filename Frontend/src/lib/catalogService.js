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
  if (!product) return '/#services-section';
  const storeMatch = currentPathname.match(/^\/store\/([^/]+)/);
  const cat = findStoreCategory(product.categoryId);
  const categorySegment = storeMatch?.[1] || cat?.slug || product.categoryId;
  return `/store/${categorySegment}/product/${product.id}`;
}

export const QUICK_SEARCH_TOPICS = [
  'Free',
  'Resume',
  'DSA Notes',
  'PPT',
  'React',
  'Portfolio',
  'Poster',
  'Video Editing',
];

/** Search across store products, categories, custom services, and freelancers dynamically. */
export function searchCatalog(
  rawQuery = '',
  { products = [], freelancers = [] } = {}
) {
  const query = String(rawQuery || '').trim().toLowerCase();
  if (!query) {
    return {
      products: [],
      categories: [],
      customServices: [],
      freelancers: [],
      totalCount: 0,
    };
  }

  const tokens = query.split(/\s+/).filter(Boolean);
  const matchesAllTokens = (haystack) => {
    const normalized = String(haystack || '').toLowerCase();
    return tokens.every((t) => normalized.includes(t));
  };

  const matchedProducts = products
    .filter((p) => {
      const cat = findStoreCategory(p.categoryId);
      const isFree = Number(p.price) === 0;
      const haystack = [
        p.title,
        p.description,
        p.format,
        p.badge,
        p.subType,
        p.mainCategory,
        p.subFilter,
        p.resourceType,
        p.seller,
        cat?.name,
        cat?.slug,
        isFree ? 'free' : '',
      ]
        .filter(Boolean)
        .join(' ');
      return matchesAllTokens(haystack);
    })
    .sort((a, b) => {
      const aTitle = a.title.toLowerCase().includes(query) ? 1 : 0;
      const bTitle = b.title.toLowerCase().includes(query) ? 1 : 0;
      if (aTitle !== bTitle) return bTitle - aTitle;
      return (b.reviews || 0) - (a.reviews || 0);
    })
    .slice(0, 5);

  const matchedCategories = CATEGORIES.filter((cat) =>
    matchesAllTokens(`${cat.name} ${cat.shortDesc} ${cat.slug}`)
  ).slice(0, 3);

  const matchedCustomServices = CUSTOM_TEMPLATE_CATEGORIES.filter((svc) =>
    matchesAllTokens(
      `${svc.name} ${svc.shortDesc} ${(svc.filters || []).join(' ')}`
    )
  ).slice(0, 3);

  const matchedFreelancers = freelancers
    .filter((f) =>
      matchesAllTokens(
        [
          f.name,
          f.role,
          f.domain,
          f.college,
          f.specialistIn,
          ...(f.customCoreSkills || []),
          ...(f.skills || []),
        ]
          .filter(Boolean)
          .join(' ')
      )
    )
    .slice(0, 3);

  return {
    products: matchedProducts,
    categories: matchedCategories,
    customServices: matchedCustomServices,
    freelancers: matchedFreelancers,
    totalCount:
      matchedProducts.length +
      matchedCategories.length +
      matchedCustomServices.length +
      matchedFreelancers.length,
  };
}
