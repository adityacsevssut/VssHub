import { z } from 'zod';

const emailSchema = z
  .string({ required_error: 'Email is required' })
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')
  .max(254);

const passwordSchema = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters');

export const googleAuthSchema = {
  body: z.object({
    supabaseAccessToken: z
      .string({ required_error: 'Supabase access token is required' })
      .trim()
      .min(20, 'Invalid Supabase access token'),
    accountType: z.enum(['student', 'user']).optional(),
  }),
};

export const loginSchema = {
  body: z.object({
    email: emailSchema,
    password: z
      .string({ required_error: 'Password is required' })
      .min(1, 'Password is required')
      .max(128),
    accountType: z.enum(['student', 'user']).optional(),
  }),
};

export const requestResetOtpSchema = {
  body: z.object({
    email: emailSchema,
  }),
};

export const verifyResetOtpSchema = {
  body: z.object({
    email: emailSchema,
    otp: z
      .string({ required_error: 'OTP is required' })
      .trim()
      .regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
  }),
};

export const confirmResetPasswordSchema = {
  body: z.object({
    email: emailSchema,
    resetToken: z
      .string({ required_error: 'Reset token is required' })
      .trim()
      .min(20, 'Invalid reset token'),
    newPassword: passwordSchema,
  }),
};

export const setPasswordSchema = {
  body: z.object({
    newPassword: passwordSchema,
  }),
};

export const updateProfileSchema = {
  body: z
    .object({
      name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120).optional(),
      isStudent: z.boolean().optional(),
      stream: z.string().trim().min(1, 'Stream is required').max(80).optional(),
      college: z.string().trim().min(2, 'College name is too short').max(200).optional(),
      branch: z.string().trim().min(1, 'Branch is required').max(120).optional(),
      year: z.string().trim().min(1, 'Academic year is required').max(60).optional(),
      admissionYear: z.coerce.number().int().min(1990).max(2100).optional(),
      passoutYear: z.coerce.number().int().min(1990).max(2110).optional(),
      organizationName: z.string().trim().max(140).optional(),
      yearsOfExperience: z.coerce
        .number()
        .finite()
        .min(0, 'Years of experience cannot be negative')
        .max(60, 'Years of experience cannot exceed 60')
        .optional(),
      studentCompleted: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one profile field to update',
    }),
};

const safeProductUrlSchema = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((v) => v || '')
  .refine(
    (v) => !v || v.startsWith('/') || /^https?:\/\//i.test(v),
    'URL must start with https://, http://, or /'
  );

export const wishlistProductParamSchema = {
  params: z.object({
    productId: z
      .string({ required_error: 'Product ID is required' })
      .trim()
      .min(1, 'Product ID is required')
      .max(120, 'Product ID is too long')
      .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid product ID format'),
  }),
  body: z
    .object({
      title: z.string().trim().max(240).optional(),
      categoryId: z.string().trim().max(80).optional(),
      format: z.string().trim().max(80).optional(),
      price: z.coerce.number().min(0).max(1000000).optional(),
      originalPrice: z.coerce.number().min(0).max(1000000).optional(),
      image: safeProductUrlSchema,
      demoUrl: safeProductUrlSchema,
    })
    .optional(),
};

export const cartProductParamSchema = {
  params: z.object({
    productId: z
      .string({ required_error: 'Product ID is required' })
      .trim()
      .min(1, 'Product ID is required')
      .max(120, 'Product ID is too long')
      .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid product ID format'),
  }),
};

export const upsertCartItemSchema = {
  params: cartProductParamSchema.params,
  body: z.object({
    title: z
      .string({ required_error: 'Item title is required' })
      .trim()
      .min(1, 'Item title is required')
      .max(240),
    categoryId: z.string().trim().max(80).optional().default(''),
    format: z.string().trim().max(80).optional().default('Digital File'),
    price: z.coerce.number().min(0, 'Price cannot be negative').max(1000000),
    originalPrice: z.coerce.number().min(0).max(1000000).optional(),
    image: safeProductUrlSchema,
    demoUrl: safeProductUrlSchema,
  }),
};

export const deleteAccountSchema = {
  body: z.object({
    confirmText: z
      .string({ required_error: 'Please type DELETE to confirm account deletion.' })
      .trim()
      .refine((v) => v.toUpperCase() === 'DELETE', {
        message: 'Please type DELETE to confirm account deletion.',
      }),
    hasActiveProjects: z.boolean().optional(),
  }),
};
