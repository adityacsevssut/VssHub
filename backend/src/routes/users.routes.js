import { Router } from 'express';
import {
  addWishlistItem,
  clearMyCart,
  deleteMyAccount,
  getMyCart,
  getMyProductDownloadLink,
  getMyProducts,
  getMyProfile,
  getMyWishlist,
  removeMyCartItem,
  removeWishlistItem,
  updateMyProfile,
  upsertMyCartItem,
} from '../controllers/users.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { writeLimiter } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  cartProductParamSchema,
  deleteAccountSchema,
  updateProfileSchema,
  upsertCartItemSchema,
  wishlistProductParamSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.use(authenticate);

router.get('/me', getMyProfile);
router.patch('/me', writeLimiter, validate(updateProfileSchema), updateMyProfile);
router.delete('/me', writeLimiter, validate(deleteAccountSchema), deleteMyAccount);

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

router.get('/me/cart', getMyCart);
router.put(
  '/me/cart/:productId',
  writeLimiter,
  validate(upsertCartItemSchema),
  upsertMyCartItem
);
router.delete(
  '/me/cart/:productId',
  writeLimiter,
  validate(cartProductParamSchema),
  removeMyCartItem
);
router.delete('/me/cart', writeLimiter, clearMyCart);

router.get('/me/products', getMyProducts);
router.get(
  '/me/products/:productId/download',
  writeLimiter,
  validate(cartProductParamSchema),
  getMyProductDownloadLink
);

export default router;
