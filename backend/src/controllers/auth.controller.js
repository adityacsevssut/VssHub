import { env } from '../config/env.js';
import AuthService from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  getAccessCookieOptions,
  getClearCookieOptions,
  getRefreshCookieOptions,
} from '../utils/tokens.js';

function setAuthCookies(res, { accessToken, refreshToken }) {
  res.set('Cache-Control', 'private, no-store');
  res.cookie(ACCESS_COOKIE_NAME, accessToken, getAccessCookieOptions());
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
}

function clearAuthCookies(res) {
  res.set('Cache-Control', 'private, no-store');
  res.clearCookie(ACCESS_COOKIE_NAME, getClearCookieOptions('/'));
  res.clearCookie(
    REFRESH_COOKIE_NAME,
    getClearCookieOptions(`${env.API_PREFIX}/auth`)
  );
}

export const googleLogin = asyncHandler(async (req, res) => {
  const result = await AuthService.loginWithGoogle({
    supabaseAccessToken: req.body.supabaseAccessToken,
    accountType: req.body.accountType,
    userAgent: req.get('user-agent'),
    ipAddress: req.ip,
  });

  setAuthCookies(res, result);
  sendSuccess(res, {
    message: 'Signed in with Google successfully',
    data: { user: result.user },
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await AuthService.loginWithPassword({
    email: req.body.email,
    password: req.body.password,
    accountType: req.body.accountType,
    userAgent: req.get('user-agent'),
    ipAddress: req.ip,
  });

  setAuthCookies(res, result);
  sendSuccess(res, {
    message: 'Signed in successfully',
    data: { user: result.user },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  const result = await AuthService.refreshSession({
    rawRefreshToken,
    userAgent: req.get('user-agent'),
    ipAddress: req.ip,
  });

  setAuthCookies(res, result);
  sendSuccess(res, {
    message: 'Session refreshed',
    data: { user: result.user },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  await AuthService.logout({ rawRefreshToken });
  clearAuthCookies(res);
  sendSuccess(res, { message: 'Logged out successfully' });
});

export const logoutAll = asyncHandler(async (req, res) => {
  await AuthService.logoutAll({ userId: req.user.id });
  clearAuthCookies(res);
  sendSuccess(res, { message: 'Logged out from all devices' });
});

export const setPassword = asyncHandler(async (req, res) => {
  const user = await AuthService.setInitialPassword({
    userId: req.user.id,
    newPassword: req.body.newPassword,
  });
  sendSuccess(res, {
    message: 'Password saved. You can now sign in with Google or email & password.',
    data: { user },
  });
});

export const me = asyncHandler(async (req, res) => {
  const user = await AuthService.getCurrentUser(req.user.id);
  sendSuccess(res, {
    message: 'Authenticated user',
    data: { user },
  });
});

export const requestForgotPasswordOtp = asyncHandler(async (req, res) => {
  const result = await AuthService.requestPasswordResetOtp({
    email: req.body.email,
    ipAddress: req.ip,
  });
  sendSuccess(res, {
    message: result.message,
    data: {
      expiresInMinutes: result.expiresInMinutes,
      resendCooldownSeconds: result.resendCooldownSeconds,
    },
  });
});

export const verifyForgotPasswordOtp = asyncHandler(async (req, res) => {
  const result = await AuthService.verifyPasswordResetOtp({
    email: req.body.email,
    otp: req.body.otp,
  });
  sendSuccess(res, {
    message: 'OTP verified successfully. You can now set your new password.',
    data: result,
  });
});

export const confirmResetPassword = asyncHandler(async (req, res) => {
  await AuthService.resetPasswordWithToken({
    email: req.body.email,
    resetToken: req.body.resetToken,
    newPassword: req.body.newPassword,
  });
  clearAuthCookies(res);
  sendSuccess(res, {
    message: 'Password updated successfully. Please sign in with your new password.',
  });
});
