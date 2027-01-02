import { z } from 'zod';

const uuidSchema = z.string().uuid('Invalid identifier');

const staffAccountBody = z.object({
  fullName: z
    .string({ required_error: 'Full name is required' })
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name is too long'),
  email: z
    .string({ required_error: 'Email address is required' })
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address')
    .max(160),
  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password is too long'),
});

export const createCoDeveloperSchema = {
  body: staffAccountBody,
};

export const deleteCoDeveloperParamsSchema = {
  params: z.object({
    coDeveloperId: uuidSchema,
  }),
};

export const createStoreManagerSchema = {
  body: staffAccountBody,
};

export const deleteStoreManagerParamsSchema = {
  params: z.object({
    managerId: uuidSchema,
  }),
};

export const listCoDeveloperApplicationsQuerySchema = {
  query: z.object({
    status: z.enum(['all', 'pending', 'verified', 'rejected']).optional().default('all'),
  }),
};

export const coDeveloperApplicationParamsSchema = {
  params: z.object({
    freelancerId: uuidSchema,
  }),
};

export const reviewCoDeveloperApplicationSchema = {
  params: z.object({
    freelancerId: uuidSchema,
  }),
  body: z.object({
    action: z.enum(['verify', 'reject']),
    note: z
      .string()
      .trim()
      .max(400, 'Note must be 400 characters or fewer')
      .optional()
      .default(''),
  }),
};
