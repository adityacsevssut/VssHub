import { WishlistModel } from '../models/index.js';
import AuthService from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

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
  const productIds = await WishlistModel.listProductIdsByUser(req.user.id);
  sendSuccess(res, {
    message: 'Wishlist loaded',
    data: { productIds },
  });
});

export const addWishlistItem = asyncHandler(async (req, res) => {
  const productIds = await WishlistModel.addItem(req.user.id, req.params.productId);
  sendSuccess(res, {
    message: 'Item saved to wishlist',
    data: { productIds },
  });
});

export const removeWishlistItem = asyncHandler(async (req, res) => {
  const productIds = await WishlistModel.removeItem(req.user.id, req.params.productId);
  sendSuccess(res, {
    message: 'Item removed from wishlist',
    data: { productIds },
  });
});
