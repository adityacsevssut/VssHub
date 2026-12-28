import { Router } from 'express';
import {
  getMyProductRatings,
  getProductRatings,
  submitProductRating,
} from '../controllers/productRatings.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { writeLimiter } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  productRatingParamsSchema,
  submitProductRatingSchema,
} from '../validators/productRating.validator.js';

const router = Router();

// Authenticated list of current user's rated store products
router.get('/ratings/mine', authenticate, getMyProductRatings);

// Public product ratings summary (zero private emails or images exposed)
router.get(
  '/:productId/ratings',
  validate(productRatingParamsSchema),
  getProductRatings
);

// Authenticated one-time store product rating
router.post(
  '/:productId/ratings',
  authenticate,
  writeLimiter,
  validate(submitProductRatingSchema),
  submitProductRating
);

export default router;
