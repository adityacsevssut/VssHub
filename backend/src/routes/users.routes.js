import { Router } from 'express';
import {
  addWishlistItem,
  getMyProfile,
  getMyWishlist,
  removeWishlistItem,
  updateMyProfile,
} from '../controllers/users.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { writeLimiter } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  updateProfileSchema,
  wishlistProductParamSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.use(authenticate);

router.get('/me', getMyProfile);
router.patch('/me', writeLimiter, validate(updateProfileSchema), updateMyProfile);

router.get('/me/wishlist', getMyWishlist);
router.put(
  '/me/wishlist/:productId',
  writeLimiter,
  validate(wishlistProductParamSchema),
  addWishlistItem
);
router.delete(
  '/me/wishlist/:productId',
  writeLimiter,
  validate(wishlistProductParamSchema),
  removeWishlistItem
);

export default router;
