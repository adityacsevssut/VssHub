import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import {
  CartModel,
  ProductModel,
  UserModel,
  UserProductModel,
  WishlistModel,
} from '../models/index.js';
import AuthService from '../services/auth.service.js';
import {
  createSignedProductZipDownloadUrl,
  deletePrivateStudentIdObject,
  deleteUserStorageObjects,
} from '../services/storage.service.js';
import { deleteSupabaseAuthUser } from '../services/supabaseAuth.service.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  getClearCookieOptions,
} from '../utils/tokens.js';

function clearSessionCookies(res) {
  res.set('Cache-Control', 'private, no-store');
  res.clearCookie(ACCESS_COOKIE_NAME, getClearCookieOptions('/'));
  res.clearCookie(
    REFRESH_COOKIE_NAME,
    getClearCookieOptions(`${env.API_PREFIX}/auth`)
  );
}

export const getMyProfile = asyncHandler(async (req, res) => {
  const user = await AuthService.getCurrentUser(req.user.id);
  sendSuccess(res, {
    message: 'Profile loaded',
    data: { user },
  });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const user = await AuthService.updateCurrentUserProfile(req.user.id, req.body);
  sendSuccess(res, {
    message: 'Profile updated successfully',
    data: { user },
  });
});

export const getMyWishlist = asyncHandler(async (req, res) => {
  const data = await WishlistModel.listByUser(req.user.id);
  sendSuccess(res, {
    message: 'Wishlist loaded',
    data,
  });
});

export const addWishlistItem = asyncHandler(async (req, res) => {
  const data = await WishlistModel.addItem(
    req.user.id,
    req.params.productId,
    req.body && Object.keys(req.body).length > 0 ? req.body : null
  );
  sendSuccess(res, {
    message: 'Item saved to wishlist',
    data,
  });
});

export const removeWishlistItem = asyncHandler(async (req, res) => {
  const data = await WishlistModel.removeItem(req.user.id, req.params.productId);
  sendSuccess(res, {
    message: 'Item removed from wishlist',
    data,
  });
});

export const getMyCart = asyncHandler(async (req, res) => {
  const items = await CartModel.listByUser(req.user.id);
  sendSuccess(res, {
    message: 'Cart loaded',
    data: { items },
  });
});

export const upsertMyCartItem = asyncHandler(async (req, res) => {
  const product = await ProductModel.findById(req.params.productId, {
    includeDrafts: false,
  });
  if (!product) {
    throw new AppError('Template not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  if (Number(product.price) === 0) {
    throw new AppError(
      'Free items do not need to be added to cart. Download directly from the product page.',
      400,
      'FREE_PRODUCT_NO_CART'
    );
  }

  // Persist authoritative server-side product snapshot (never trust client-sent prices)
  const items = await CartModel.upsertItem(req.user.id, product.id, {
    title: product.title,
    categoryId: product.category_id,
    format: product.format,
    price: Number(product.price),
    originalPrice:
      product.original_price !== null && product.original_price !== undefined
        ? Number(product.original_price)
        : undefined,
    image: product.image_url,
    demoUrl: product.category_id === 'personal-portfolio' ? product.demo_url || '' : '',
  });
  sendSuccess(res, {
    message: 'Item added to cart',
    data: { items },
  });
});

export const removeMyCartItem = asyncHandler(async (req, res) => {
  const items = await CartModel.removeItem(req.user.id, req.params.productId);
  sendSuccess(res, {
    message: 'Item removed from cart',
    data: { items },
  });
});

export const clearMyCart = asyncHandler(async (req, res) => {
  const items = await CartModel.clearByUser(req.user.id);
  sendSuccess(res, {
    message: 'Cart cleared',
    data: { items },
  });
});

export const getMyProducts = asyncHandler(async (req, res) => {
  const items = await UserProductModel.listByUser(req.user.id);
  sendSuccess(res, {
    message: 'My products loaded',
    data: { items },
  });
});

export const getMyProductDownloadLink = asyncHandler(async (req, res) => {
  const owned = await UserProductModel.findOwnership(
    req.user.id,
    req.params.productId
  );
  if (!owned) {
    throw new AppError(
      'Add this item to My Product first to download its ZIP file.',
      403,
      'PRODUCT_NOT_OWNED'
    );
  }
  if (!owned.zip_storage_path) {
    throw new AppError(
      'The ZIP file for this resource has not been uploaded yet.',
      404,
      'ZIP_NOT_AVAILABLE'
    );
  }

  const signed = await createSignedProductZipDownloadUrl({
    storagePath: owned.zip_storage_path,
    fileName: owned.zip_file_name || `${owned.title || 'fyvora-resource'}.zip`,
    expiresIn: 600,
  });

  sendSuccess(res, {
    message: 'Download link ready',
    data: {
      downloadUrl: signed.downloadUrl,
      fileName: signed.fileName,
      expiresIn: signed.expiresIn,
    },
  });
});

export const deleteMyAccount = asyncHandler(async (req, res) => {
  if (req.user.role === 'admin') {
    throw new AppError(
      'Administrator accounts cannot be deleted from this page.',
      403,
      'ADMIN_ACCOUNT_PROTECTED'
    );
  }

  // Note: When Phase 5 moves project_requests to PostgreSQL, replace this with a
  // server-side query checking active student/freelancer project rows.
  if (req.body?.hasActiveProjects === true) {
    throw new AppError(
      'You cannot delete your account while a project is still in progress.',
      409,
      'ACTIVE_PROJECTS_EXIST'
    );
  }

  const deletedResult = await UserModel.deleteById(req.user.id);
  if (!deletedResult) {
    throw new AppError('Account not found.', 404, 'USER_NOT_FOUND');
  }

  const [storageCleanup, authCleanup] = await Promise.all([
    deleteUserStorageObjects({
      userId: req.user.id,
      extraPaths: deletedResult.storagePaths,
    }),
    deleteSupabaseAuthUser(deletedResult.user.supabase_user_id),
    deletePrivateStudentIdObject(deletedResult.studentIdStoragePath),
  ]);

  logger.info(
    {
      userId: req.user.id,
      role: deletedResult.user.role,
      deletedCounts: deletedResult.deletedCounts,
      storageDeletedCount: storageCleanup.deletedCount,
      authDeleted: authCleanup.deleted,
    },
    'Account and associated data permanently deleted'
  );

  clearSessionCookies(res);
  sendSuccess(res, {
    message: 'Your Fyvora account and all associated data have been permanently deleted.',
    data: {
      deleted: true,
      deletedCounts: deletedResult.deletedCounts,
      storageDeletedCount: storageCleanup.deletedCount,
      authDeleted: authCleanup.deleted,
    },
  });
});
