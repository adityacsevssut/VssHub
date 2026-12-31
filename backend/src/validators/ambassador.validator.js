import { z } from 'zod';

const uuidSchema = z.string().uuid('Invalid identifier');

export const createAmbassadorSchema = {
  body: z.object({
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
    college: z
      .string({ required_error: 'College name is required' })
      .trim()
      .min(2, 'Please select or enter a college name')
      .max(180, 'College name is too long'),
  }),
};

export const deleteAmbassadorParamsSchema = {
  params: z.object({
    ambassadorId: uuidSchema,
  }),
};

export const listApplicationsQuerySchema = {
  query: z.object({
    status: z.enum(['all', 'pending', 'verified', 'rejected']).optional().default('all'),
  }),
};

export const applicationParamsSchema = {
  params: z.object({
    freelancerId: uuidSchema,
  }),
};

export const reviewApplicationSchema = {
  params: z.object({
    freelancerId: uuidSchema,
  }),
  body: z.object({
    action: z.enum(['verify', 'reject']),
    note: z.string().trim().max(400, 'Note must be 400 characters or fewer').optional().default(''),
  }),
};
