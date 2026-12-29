import { z } from 'zod';

export const createFeedbackSchema = {
  body: z.object({
    rating: z.coerce
      .number()
      .int('Rating must be between 1 and 5')
      .min(1, 'Rating must be between 1 and 5')
      .max(5, 'Rating must be between 1 and 5'),
    message: z
      .string()
      .trim()
      .max(500, 'Feedback must be at most 500 characters.')
      .optional()
      .transform((val) => (val && val.length > 0 ? val : null))
      .refine((val) => val === null || val.length >= 5, {
        message: 'Feedback must be at least 5 characters.',
      }),
  }),
};
