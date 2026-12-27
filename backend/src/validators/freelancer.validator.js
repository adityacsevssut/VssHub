import { z } from 'zod';

export const ALLOWED_FREELANCER_DOMAINS = [
  'Graphic Design',
  'Website Design',
  'Video Editing',
  'Design Your Own AI Model',
];

export const DOMAIN_TO_CATEGORY_MAP = {
  'Graphic Design': 'graphic-design',
  'Website Design': 'website-design',
  'Video Editing': 'video-editing',
  'Design Your Own AI Model': 'ai-models',
};

export const ALLOWED_CATEGORY_IDS = Object.values(DOMAIN_TO_CATEGORY_MAP);

const safeUrlSchema = z
  .string()
  .trim()
  .max(400)
  .optional()
  .transform((v) => v || '')
  .refine(
    (v) => !v || v.startsWith('/') || /^https?:\/\//i.test(v),
    'URL must start with https://, http://, or /'
  );

export const listFreelancersQuerySchema = {
  query: z.object({
    category: z.enum(ALLOWED_CATEGORY_IDS).optional(),
  }),
};

export const getFreelancerByIdSchema = {
  params: z.object({
    freelancerId: z.string().uuid('Invalid freelancer ID'),
  }),
};

export const upsertFreelancerSchema = {
  body: z.object({
    role: z.string().trim().min(2, 'Role title is required').max(100),
    domain: z.enum(ALLOWED_FREELANCER_DOMAINS, {
      errorMap: () => ({ message: 'Please select a valid service domain' }),
    }),
    specialistIn: z.string().trim().max(300).optional().default(''),
    customCategories: z.array(z.string().trim().min(1).max(60)).max(6).optional().default([]),
    customCoreSkills: z.array(z.string().trim().min(1).max(100)).max(12).optional().default([]),
    portfolioUrl: safeUrlSchema,
    telegramUrl: safeUrlSchema,
    linkedinUrl: safeUrlSchema,
    avatarUrl: z
      .string()
      .trim()
      .max(600)
      .optional()
      .transform((v) => v || '')
      .refine(
        (v) => !v || v.startsWith('/') || /^https:\/\//i.test(v),
        'Avatar URL must be a valid HTTPS or relative URL'
      ),
    thumbnailUrl: z
      .string()
      .trim()
      .max(600)
      .optional()
      .transform((v) => v || '')
      .refine(
        (v) => !v || v.startsWith('/') || /^https:\/\//i.test(v),
        'Thumbnail URL must be a valid HTTPS or relative URL'
      ),
    responseTime: z.enum(['~10m', '~15m', '~20m', '~30m']).optional().default('~15m'),
    startingPrice: z.coerce
      .number()
      .int('Starting price must be a whole number')
      .min(49, 'Minimum starting price is ₹49')
      .max(100000, 'Starting price is too high'),
    bio: z.string().trim().min(10, 'Write a short bio (at least 10 characters)').max(1000),
    skills: z
      .array(z.string().trim().min(1).max(60))
      .min(3, 'Add at least 3 compulsory skills')
      .max(5),
    achievements: z
      .array(z.string().trim().min(1).max(160))
      .min(3, 'Add at least 3 compulsory achievements')
      .max(5),
  }),
};

export const avatarUploadSchema = {
  body: z.object({
    dataUrl: z
      .string({ required_error: 'Image data is required' })
      .trim()
      .min(30, 'Invalid image data')
      .max(460000, 'Compressed image payload is too large'),
  }),
};

export const thumbnailUploadSchema = {
  body: z.object({
    dataUrl: z
      .string({ required_error: 'Thumbnail image data is required' })
      .trim()
      .min(30, 'Invalid thumbnail data')
      .max(520000, 'Compressed thumbnail payload is too large'),
  }),
};

export const responseTimeSchema = {
  body: z.object({
    responseTime: z.enum(['~10m', '~15m', '~20m', '~30m']),
  }),
};

export const submitRatingSchema = {
  params: z.object({
    freelancerId: z.string().uuid('Invalid freelancer ID'),
  }),
  body: z.object({
    projectRef: z
      .string({ required_error: 'Project reference is required' })
      .trim()
      .min(3, 'Invalid project reference')
      .max(120, 'Invalid project reference'),
    projectCompleted: z.literal(true, {
      errorMap: () => ({
        message: 'You can only rate a freelancer after project completion',
      }),
    }),
    rating: z.coerce
      .number()
      .int('Rating must be a whole number between 1 and 5')
      .min(1, 'Rating must be between 1 and 5')
      .max(5, 'Rating must be between 1 and 5'),
    reviewText: z
      .string()
      .trim()
      .max(500, 'Review must be at most 500 characters')
      .optional()
      .default(''),
  }),
};
