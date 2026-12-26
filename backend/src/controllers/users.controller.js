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
