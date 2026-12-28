import { z } from 'zod';

const productIdParam = z
  .string({ required_error: 'Product ID is required' })
  .trim()
  .min(1, 'Product ID is required')
  .max(120, 'Product ID is too long')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid product ID format');

export const productRatingParamsSchema = {
  params: z.object({
    productId: productIdParam,
  }),
};

export const submitProductRatingSchema = {
  params: z.object({
    productId: productIdParam,
  }),
  body: z.object({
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
