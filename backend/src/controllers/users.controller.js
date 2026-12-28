import { env } from '../config/env.js';
import { CartModel, FreelancerModel, UserModel, WishlistModel } from '../models/index.js';
import AuthService from '../services/auth.service.js';
import { deleteFreelancerAvatarObject } from '../services/storage.service.js';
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
  const items = await CartModel.upsertItem(
    req.user.id,
    req.params.productId,
    req.body
  );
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

  const fp = await FreelancerModel.findByUserId(req.user.id);
  if (fp?.avatar_storage_path) {
    await deleteFreelancerAvatarObject(fp.avatar_storage_path);
  }
  if (fp?.thumbnail_storage_path) {
    await deleteFreelancerAvatarObject(fp.thumbnail_storage_path);
  }

  const deleted = await UserModel.deleteById(req.user.id);
  if (!deleted) {
    throw new AppError('Account not found.', 404, 'USER_NOT_FOUND');
  }

  clearSessionCookies(res);
  sendSuccess(res, {
    message: 'Your Fyvora account has been permanently deleted.',
    data: { deleted: true },
  });
});
