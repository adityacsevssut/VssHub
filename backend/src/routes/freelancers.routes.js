import { Router } from 'express';
import {
  getFreelancerById,
  getMyFreelancerProfile,
  getMyRatings,
  listFreelancers,
  listPublicReviews,
  removeMyAvatar,
  removeMyStudentId,
  removeMyThumbnail,
  submitFreelancerRating,
  updateMyResponseTime,
  uploadMyAvatar,
  uploadMyStudentId,
  uploadMyThumbnail,
  upsertMyFreelancerProfile,
} from '../controllers/freelancers.controller.js';
import { authenticate, optionalAuth } from '../middlewares/auth.middleware.js';
import { writeLimiter } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  avatarUploadSchema,
  getFreelancerByIdSchema,
  listFreelancersQuerySchema,
  responseTimeSchema,
  studentIdUploadSchema,
  submitRatingSchema,
  thumbnailUploadSchema,
  upsertFreelancerSchema,
} from '../validators/freelancer.validator.js';

const router = Router();

// Public freelancer directory & real verified student reviews (zero private emails exposed)
router.get('/', optionalAuth, validate(listFreelancersQuerySchema), listFreelancers);
router.get('/reviews', listPublicReviews);

// Authenticated owner endpoints (strictly scoped to req.user.id)
router.get('/me', authenticate, getMyFreelancerProfile);
router.put(
  '/me',
  authenticate,
  writeLimiter,
  validate(upsertFreelancerSchema),
  upsertMyFreelancerProfile
);
router.patch(
  '/me/response-time',
  authenticate,
  writeLimiter,
  validate(responseTimeSchema),
  updateMyResponseTime
);
router.post(
  '/me/avatar',
  authenticate,
  writeLimiter,
  validate(avatarUploadSchema),
  uploadMyAvatar
);
router.delete('/me/avatar', authenticate, writeLimiter, removeMyAvatar);
router.post(
  '/me/thumbnail',
  authenticate,
  writeLimiter,
  validate(thumbnailUploadSchema),
  uploadMyThumbnail
);
router.delete('/me/thumbnail', authenticate, writeLimiter, removeMyThumbnail);
router.post(
  '/me/student-id',
  authenticate,
  writeLimiter,
  validate(studentIdUploadSchema),
  uploadMyStudentId
);
router.delete('/me/student-id', authenticate, writeLimiter, removeMyStudentId);

// Authenticated student rating endpoints
router.get('/ratings/mine', authenticate, getMyRatings);
router.post(
  '/:freelancerId/ratings',
  authenticate,
  writeLimiter,
  validate(submitRatingSchema),
  submitFreelancerRating
);

// Public single freelancer details endpoint (kept after static paths /reviews, /me, /ratings/mine)
router.get(
  '/:freelancerId',
  optionalAuth,
  validate(getFreelancerByIdSchema),
  getFreelancerById
);

export default router;
