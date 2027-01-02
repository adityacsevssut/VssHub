import { Router } from 'express';
import {
  getMyProductRatings,
  getProductRatings,
  submitProductRating,
} from '../controllers/productRatings.controller.js';
import {
  createDevProduct,
  createDevZipUploadUrl,
  createManagerProduct,
  deleteDevProduct,
  deleteManagerProduct,
  downloadFreeProductFile,
  getPublishedProductById,
  listDevProducts,
  listManagerProducts,
  listPublishedProducts,
  updateDevProduct,
  updateManagerProduct,
  uploadDevProductImage,
} from '../controllers/products.controller.js';
import {
  authenticate,
  authorizeDeveloper,
  authorizeRoles,
} from '../middlewares/auth.middleware.js';
import { writeLimiter } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamsSchema,
  updateProductSchema,
  uploadProductImageSchema,
  zipUploadUrlSchema,
} from '../validators/product.validator.js';
import {
  productRatingParamsSchema,
  submitProductRatingSchema,
} from '../validators/productRating.validator.js';

const router = Router();

// Public storefront catalog listing
router.get('/', validate(listProductsQuerySchema), listPublishedProducts);

// Authenticated list of current user's rated store products
router.get('/ratings/mine', authenticate, getMyProductRatings);

// Strictly protected Developer Portal routes (env-allowlisted email only)
router.get(
  '/dev/all',
  authenticate,
  authorizeDeveloper,
  validate(listProductsQuerySchema),
  listDevProducts
);
router.post(
  '/dev/upload-image',
  authenticate,
  authorizeDeveloper,
  writeLimiter,
  validate(uploadProductImageSchema),
  uploadDevProductImage
);
router.post(
  '/dev/zip-upload-url',
  authenticate,
  authorizeDeveloper,
  writeLimiter,
  validate(zipUploadUrlSchema),
  createDevZipUploadUrl
);
router.post(
  '/dev',
  authenticate,
  authorizeDeveloper,
  writeLimiter,
  validate(createProductSchema),
  createDevProduct
);
router.put(
  '/dev/:productId',
  authenticate,
  authorizeDeveloper,
  writeLimiter,
  validate(updateProductSchema),
  updateDevProduct
);
router.delete(
  '/dev/:productId',
  authenticate,
  authorizeDeveloper,
  writeLimiter,
  validate(productIdParamsSchema),
  deleteDevProduct
);

// Store Manager routes (created by Co-Developer; edit/delete strictly own items only)
router.get(
  '/manager/all',
  authenticate,
  authorizeRoles('manager'),
  validate(listProductsQuerySchema),
  listManagerProducts
);
router.post(
  '/manager/upload-image',
  authenticate,
  authorizeRoles('manager'),
  writeLimiter,
  validate(uploadProductImageSchema),
  uploadDevProductImage
);
router.post(
  '/manager/zip-upload-url',
  authenticate,
  authorizeRoles('manager'),
  writeLimiter,
  validate(zipUploadUrlSchema),
  createDevZipUploadUrl
);
router.post(
  '/manager',
  authenticate,
  authorizeRoles('manager'),
  writeLimiter,
  validate(createProductSchema),
  createManagerProduct
);
router.put(
  '/manager/:productId',
  authenticate,
  authorizeRoles('manager'),
  writeLimiter,
  validate(updateProductSchema),
  updateManagerProduct
);
router.delete(
  '/manager/:productId',
  authenticate,
  authorizeRoles('manager'),
  writeLimiter,
  validate(productIdParamsSchema),
  deleteManagerProduct
);

// Public single product & product ratings (kept below static /ratings/mine and /dev/*)
router.get(
  '/:productId/ratings',
  validate(productRatingParamsSchema),
  getProductRatings
);
router.post(
  '/:productId/ratings',
  authenticate,
  writeLimiter,
  validate(submitProductRatingSchema),
  submitProductRating
);
router.get(
  '/:productId/download',
  authenticate,
  writeLimiter,
  validate(productIdParamsSchema),
  downloadFreeProductFile
);
router.get(
  '/:productId',
  validate(productIdParamsSchema),
  getPublishedProductById
);

export default router;
