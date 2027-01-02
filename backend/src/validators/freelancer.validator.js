import { z } from 'zod';

export const ALLOWED_FREELANCER_DOMAINS = [
  'Graphic Design',
  'Website Design',
  'Video Editing',
  'Design Your Own AI Model',
  'App Development',
];

export const DOMAIN_TO_CATEGORY_MAP = {
  'Graphic Design': 'graphic-design',
  'Website Design': 'website-design',
  'Video Editing': 'video-editing',
  'Design Your Own AI Model': 'ai-models',
  'App Development': 'app-development',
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

function isValidLinkedInProfileUrl(raw) {
  const val = String(raw || '').trim();
  if (!val) return true;
  try {
    const candidate = /^https?:\/\//i.test(val) ? val : `https://${val}`;
    const parsed = new URL(candidate);
    if (!['https:', 'http:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    if (host !== 'linkedin.com' && host !== 'www.linkedin.com') return false;
    return /^\/in\/[a-zA-Z0-9][a-zA-Z0-9._-]{1,99}\/?$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

function normalizeAndValidateTelegramInput(raw) {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (val.startsWith('@')) {
    return `https://t.me/${val.slice(1)}`;
  }
  return /^https?:\/\//i.test(val) ? val : `https://${val}`;
}

function isValidTelegramProfileUrl(raw) {
  const val = String(raw || '').trim();
  if (!val) return true;
  try {
    const normalized = normalizeAndValidateTelegramInput(val);
    const parsed = new URL(normalized);
    if (!['https:', 'http:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    if (host !== 't.me' && host !== 'www.t.me' && host !== 'telegram.me') {
      return false;
    }
    return /^\/[a-zA-Z0-9_]{3,32}\/?$/.test(parsed.pathname);
  } catch {
    return false;
  }
}

const linkedinUrlSchema = z
  .string()
  .trim()
  .max(400)
  .optional()
  .transform((v) => {
    const trimmed = String(v || '').trim();
    if (!trimmed) return '';
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  })
  .refine(isValidLinkedInProfileUrl, {
    message: 'Enter a valid LinkedIn profile URL (e.g. https://www.linkedin.com/in/username).',
  });

const telegramUrlSchema = z
  .string()
  .trim()
  .max(400)
  .optional()
  .transform((v) => normalizeAndValidateTelegramInput(v))
  .refine(isValidTelegramProfileUrl, {
    message: 'Enter a valid Telegram link or handle (e.g. https://t.me/username or @username).',
  });

export const listFreelancersQuerySchema = {
  query: z.object({
    category: z.enum(ALLOWED_CATEGORY_IDS).optional(),
    limit: z.coerce.number().int().min(1).max(50).optional().default(10),
    offset: z.coerce.number().int().min(0).max(10000).optional().default(0),
  }),
};

export const getFreelancerByIdSchema = {
  params: z.object({
    freelancerId: z.string().uuid('Invalid freelancer ID'),
  }),
};

const roleServiceItemSchema = z.object({
  name: z.string().trim().min(2, 'Service name is required').max(100),
  price: z.coerce
    .number()
    .int('Service price must be a whole number')
    .min(49, 'Minimum service price is ₹49')
    .max(100000, 'Service price is too high'),
});

const roleEntrySchema = z.object({
  domain: z.enum(ALLOWED_FREELANCER_DOMAINS, {
    errorMap: () => ({ message: 'Please select a valid service domain' }),
  }),
  role: z.string().trim().min(2, 'Role title is required').max(100),
  bio: z.string().trim().max(1000).optional().default(''),
  thumbnailUrl: z
    .string()
    .trim()
    .max(600)
    .optional()
    .transform((v) => v || '')
    .refine(
      (v) => !v || v.startsWith('/') || /^https:\/\//i.test(v),
      'Banner URL must be a valid HTTPS or relative URL'
    ),
  services: z
    .array(roleServiceItemSchema)
    .min(1, 'Select at least one service and enter its price')
    .max(12),
});

export const upsertFreelancerSchema = {
  body: z
    .object({
      roleCount: z.coerce.number().int().min(1).max(5).optional(),
      roleEntries: z.array(roleEntrySchema).min(1).max(5).optional(),
      // Legacy single-role fallbacks (used if roleEntries is omitted)
      role: z.string().trim().min(2, 'Role title is required').max(100).optional(),
      domain: z
        .enum(ALLOWED_FREELANCER_DOMAINS, {
          errorMap: () => ({ message: 'Please select a valid service domain' }),
        })
        .optional(),
      specialistIn: z.string().trim().max(300).optional().default(''),
      customCategories: z.array(z.string().trim().min(1).max(60)).max(6).optional().default([]),
      customCoreSkills: z.array(z.string().trim().min(1).max(100)).max(12).optional().default([]),
      portfolioUrl: safeUrlSchema,
      telegramUrl: telegramUrlSchema,
      linkedinUrl: linkedinUrlSchema,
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
        .max(100000, 'Starting price is too high')
        .optional(),
      bio: z.string().trim().min(10, 'Write a short bio (at least 10 characters)').max(1000),
      skills: z
        .array(z.string().trim().min(1).max(60))
        .min(3, 'Add at least 3 compulsory skills')
        .max(5),
      workExperiences: z
        .array(
          z
            .object({
              positionType: z.enum(['Internship', 'Job']),
              role: z
                .string()
                .trim()
                .min(2, 'Enter the role title for each work experience')
                .max(100, 'Role title is too long'),
              company: z.string().trim().max(100, 'Company name is too long').optional().default(''),
              startDate: z
                .string()
                .trim()
                .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Select a valid start month (YYYY-MM)'),
              isCurrent: z.boolean().optional().default(false),
              endDate: z
                .union([
                  z.string().trim().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Select a valid end month (YYYY-MM)'),
                  z.literal(''),
                  z.null(),
                ])
                .optional()
                .default(null),
            })
            .superRefine((item, itemCtx) => {
              if (!item.isCurrent) {
                if (!item.endDate) {
                  itemCtx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['endDate'],
                    message: 'Select an end date or choose "Present".',
                  });
                } else if (item.endDate < item.startDate) {
                  itemCtx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['endDate'],
                    message: 'End date cannot be before start date.',
                  });
                }
              }
            })
        )
        .max(10, 'You can add up to 10 work experience entries')
        .optional()
        .default([]),
    })
    .superRefine((data, ctx) => {
      if (Array.isArray(data.roleEntries) && data.roleEntries.length > 0) {
        if (data.roleCount && data.roleEntries.length !== data.roleCount) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['roleEntries'],
            message: `Please fill all ${data.roleCount} role sections.`,
          });
        }
        const seenDomains = new Set();
        data.roleEntries.forEach((entry, idx) => {
          if (seenDomains.has(entry.domain)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['roleEntries', idx, 'domain'],
              message: `Duplicate domain "${entry.domain}" selected. Choose a different domain for each role.`,
            });
          }
          seenDomains.add(entry.domain);

          const seenServices = new Set();
          entry.services.forEach((svc, sIdx) => {
            const key = svc.name.toLowerCase();
            if (seenServices.has(key)) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['roleEntries', idx, 'services', sIdx, 'name'],
                message: `Duplicate service "${svc.name}".`,
              });
            }
            seenServices.add(key);
          });
        });
      } else {
        if (!data.role || !data.domain) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['roleEntries'],
            message: 'Please configure at least 1 freelancer role with services and prices.',
          });
        }
      }
    }),
};

export const studentIdUploadSchema = {
  body: z.object({
    dataUrl: z
      .string({ required_error: 'ID card image is required' })
      .trim()
      .min(30, 'Invalid ID image data')
      .max(320000, 'Compressed ID image is too large (max 230 KB)'),
    govtIdType: z
      .enum(['Aadhaar', 'Voter ID', 'Driving Licence'])
      .optional(),
  }),
};

export const avatarUploadSchema = {
  body: z.object({
    dataUrl: z
      .string({ required_error: 'Image data is required' })
      .trim()
      .min(30, 'Invalid image data')
      .max(225000, 'Compressed image payload is too large (max 160 KB)'),
  }),
};

export const thumbnailUploadSchema = {
  body: z.object({
    dataUrl: z
      .string({ required_error: 'Thumbnail image data is required' })
      .trim()
      .min(30, 'Invalid thumbnail data')
      .max(280000, 'Compressed thumbnail payload is too large (max 200 KB)'),
    roleScoped: z.boolean().optional().default(false),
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
