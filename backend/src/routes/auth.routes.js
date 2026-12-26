import { Router } from 'express';
import {
  confirmResetPassword,
  googleLogin,
  login,
  logout,
  logoutAll,
  me,
  refresh,
  requestForgotPasswordOtp,
  setPassword,
  verifyForgotPasswordOtp,
} from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import {
  authLimiter,
  otpRequestLimiter,
  otpVerifyLimiter,
  writeLimiter,
} from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  confirmResetPasswordSchema,
  googleAuthSchema,
  loginSchema,
  requestResetOtpSchema,
  setPasswordSchema,
  verifyResetOtpSchema,
} from '../validators/auth.validator.js';

const router = Router();

// Google-first login (no separate sign-up endpoint; Supabase Auth verified server-side)
router.post('/google', authLimiter, validate(googleAuthSchema), googleLogin);

// Email + password login (available after user sets a password via Forgot Password OTP)
router.post('/login', authLimiter, validate(loginSchema), login);

// Cookie-based session management
router.post('/refresh', authLimiter, refresh);
router.post('/logout', logout);
router.post('/logout-all', authenticate, logoutAll);
router.get('/me', authenticate, me);
router.post(
  '/set-password',
  authenticate,
  writeLimiter,
  validate(setPasswordSchema),
  setPassword
);

// Forgot / Set Password via 6-digit email OTP (Brevo)
router.post(
  '/forgot-password/request-otp',
  otpRequestLimiter,
  validate(requestResetOtpSchema),
  requestForgotPasswordOtp
);
router.post(
  '/forgot-password/verify-otp',
  otpVerifyLimiter,
  validate(verifyResetOtpSchema),
  verifyForgotPasswordOtp
);
router.post(
  '/forgot-password/reset',
  otpVerifyLimiter,
  validate(confirmResetPasswordSchema),
  confirmResetPassword
);

export default router;
