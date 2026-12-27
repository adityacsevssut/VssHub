import { z } from 'zod';

export const createFeedbackSchema = {
  body: z.object({
    rating: z.coerce
      .number()
      .int('Rating must be between 1 and 5')
      .min(1, 'Rating must be between 1 and 5')
      .max(5, 'Rating must be between 1 and 5'),
    message: z
      .string({ required_error: 'Please write your feedback before submitting.' })
      .trim()
      .min(5, 'Feedback must be at least 5 characters.')
      .max(500, 'Feedback must be at most 500 characters.'),
  }),
};
