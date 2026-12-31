import { z } from 'zod';

export const ALLOWED_STORE_CATEGORIES = [
  'resume-cv',
  'ppt-templates',
  'personal-portfolio',
  'dsa-coding',
];

const safeUrlSchema = z
  .string()
  .trim()
  .max(600)
  .optional()
  .transform((v) => v || '')
  .refine(
    (v) => !v || v.startsWith('/') || /^https?:\/\//i.test(v),
    'URL must start with https://, http://, or /'
  );

const requiredSafeUrlSchema = z
  .string({ required_error: 'Cover image is required' })
  .trim()
  .min(1, 'Cover image is required')
  .max(600)
  .refine(
    (v) => v.startsWith('/') || /^https?:\/\//i.test(v),
    'Image URL must start with https://, http://, or /'
  );

const productIdParam = z
  .string({ required_error: 'Product ID is required' })
  .trim()
  .min(2, 'Invalid product ID')
  .max(120, 'Invalid product ID')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid product ID format');

const notesDetailsSchema = z
  .object({
    totalNotes: z.string().trim().max(120).optional().default(''),
    notesCategory: z.string().trim().max(160).optional().default(''),
    visualsIncluded: z.string().trim().max(240).optional().default(''),
    topicsCovered: z.string().trim().max(500).optional().default(''),
  })
  .nullable()
  .optional()
  .transform((obj) => {
    if (!obj) return null;
    const hasAny = Object.values(obj).some((v) => Boolean(v && v.trim()));
    return hasAny ? obj : null;
  });

const whatYouGetSchema = z
  .object({
    totalQuestions: z.string().trim().max(120).optional().default(''),
    questionCategory: z.string().trim().max(160).optional().default(''),
    solutionsAvailable: z.string().trim().max(240).optional().default(''),
    topicsCovered: z.string().trim().max(500).optional().default(''),
  })
  .nullable()
  .optional()
  .transform((obj) => {
    if (!obj) return null;
    const hasAny = Object.values(obj).some((v) => Boolean(v && v.trim()));
    return hasAny ? obj : null;
  });

const productBodySchema = z.object({
  categoryId: z.enum(ALLOWED_STORE_CATEGORIES, {
    errorMap: () => ({ message: 'Please choose a valid category.' }),
  }),
  subDomain: z
    .string({ required_error: 'Please choose a sub-domain.' })
    .trim()
    .min(1, 'Please choose a sub-domain.')
    .max(120),
  dsaMainFilter: z.string().trim().max(80).optional().default(''),
  dsaSubFilter: z.string().trim().max(80).optional().default(''),
  dsaResourceType: z
    .enum(['practice', 'notes', ''])
    .optional()
    .default('')
    .transform((v) => v || ''),
  title: z
    .string({ required_error: 'Product title is required.' })
    .trim()
    .min(2, 'Title must be at least 2 characters.')
    .max(240),
  description: z
    .string({ required_error: 'Description is required.' })
    .trim()
    .min(5, 'Description must be at least 5 characters.')
    .max(4000),
  format: z
    .string({ required_error: 'Format label is required.' })
    .trim()
    .min(2, 'Format must be at least 2 characters.')
    .max(120),
  badge: z.string().trim().max(40).optional().default(''),
  price: z.coerce
    .number()
    .min(0, 'Price cannot be negative.')
    .max(100000, 'Price is too high.'),
  originalPrice: z
    .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(0).max(100000)])
    .transform((v) => (v === '' || v === null || v === undefined ? null : Number(v))),
  imageUrl: requiredSafeUrlSchema,
  images: z
    .array(requiredSafeUrlSchema)
    .max(4, 'Maximum 4 preview images allowed.')
    .optional()
    .default([]),
  imageStoragePaths: z
    .array(z.string().trim().max(300))
    .max(6)
    .optional()
    .default([]),
  demoUrl: safeUrlSchema,
  downloadUrl: safeUrlSchema,
  zipStoragePath: z
    .string()
    .trim()
    .max(300)
    .optional()
    .default('')
    .refine(
      (v) => !v || (v.startsWith('products/') && !v.includes('..') && /\.zip$/i.test(v)),
      'Invalid ZIP storage path'
    ),
  zipFileName: z.string().trim().max(160).optional().default(''),
  zipSizeBytes: z
    .union([z.null(), z.undefined(), z.coerce.number().int().min(0).max(25 * 1024 * 1024)])
    .transform((v) => (v === null || v === undefined ? null : Number(v))),
  techStack: z
    .array(z.string().trim().min(1).max(60))
    .max(16)
    .optional()
    .default([]),
  notesDetails: notesDetailsSchema,
  whatYouGet: whatYouGetSchema,
  isPublished: z.boolean().optional().default(true),
});

export const listProductsQuerySchema = {
  query: z.object({
    category: z.enum(ALLOWED_STORE_CATEGORIES).optional(),
    limit: z.coerce.number().int().min(1).max(50).optional().default(10),
    offset: z.coerce.number().int().min(0).max(10000).optional().default(0),
  }),
};

export const productIdParamsSchema = {
  params: z.object({
    productId: productIdParam,
  }),
};

export const createProductSchema = {
  body: productBodySchema,
};

export const updateProductSchema = {
  params: z.object({
    productId: productIdParam,
  }),
  body: productBodySchema,
};

export const uploadProductImageSchema = {
  body: z.object({
    dataUrl: z
      .string({ required_error: 'Image data is required' })
      .trim()
      .min(30, 'Invalid image data')
      .max(280000, 'Compressed image payload is too large (max 200 KB)'),
  }),
};

export const zipUploadUrlSchema = {
  body: z.object({
    fileName: z
      .string({ required_error: 'ZIP file name is required' })
      .trim()
      .min(1, 'ZIP file name is required')
      .max(160),
    sizeBytes: z.coerce
      .number()
      .int()
      .min(1, 'ZIP file cannot be empty.')
      .max(25 * 1024 * 1024, 'Compressed ZIP must be 25 MB or smaller.'),
  }),
};
