import { Router } from 'express';
import {
  createCoDeveloper,
  createStoreManager,
  deleteCoDeveloper,
  deleteStoreManager,
  getUserFreelancerApplicationById,
  listCoDevelopers,
  listStoreManagers,
  listUserFreelancerApplications,
  reviewUserFreelancerApplication,
} from '../controllers/coDevelopers.controller.js';
import {
  authenticate,
  authorizeDeveloper,
  authorizeRoles,
} from '../middlewares/auth.middleware.js';
import { writeLimiter } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  coDeveloperApplicationParamsSchema,
  createCoDeveloperSchema,
  createStoreManagerSchema,
  deleteCoDeveloperParamsSchema,
  deleteStoreManagerParamsSchema,
  listCoDeveloperApplicationsQuerySchema,
  reviewCoDeveloperApplicationSchema,
} from '../validators/coDeveloper.validator.js';

const router = Router();

// Developer-only Co-Developer account management
router.get('/dev', authenticate, authorizeDeveloper, listCoDevelopers);
router.post(
  '/dev',
  authenticate,
  authorizeDeveloper,
  writeLimiter,
  validate(createCoDeveloperSchema),
  createCoDeveloper
);
router.delete(
  '/dev/:coDeveloperId',
  authenticate,
  authorizeDeveloper,
  writeLimiter,
  validate(deleteCoDeveloperParamsSchema),
  deleteCoDeveloper
);

// Co-Developer: Manage Store Managers (1 or more)
router.get(
  '/managers',
  authenticate,
  authorizeRoles('co_developer'),
  listStoreManagers
);
router.post(
  '/managers',
  authenticate,
  authorizeRoles('co_developer'),
  writeLimiter,
  validate(createStoreManagerSchema),
  createStoreManager
);
router.delete(
  '/managers/:managerId',
  authenticate,
  authorizeRoles('co_developer'),
  writeLimiter,
  validate(deleteStoreManagerParamsSchema),
  deleteStoreManager
);

// Co-Developer: User Govt ID Freelancer Verification Portal (strictly u.is_student = FALSE)
router.get(
  '/applications',
  authenticate,
  authorizeRoles('co_developer'),
  validate(listCoDeveloperApplicationsQuerySchema),
  listUserFreelancerApplications
);
router.get(
  '/applications/:freelancerId',
  authenticate,
  authorizeRoles('co_developer'),
  validate(coDeveloperApplicationParamsSchema),
  getUserFreelancerApplicationById
);
router.patch(
  '/applications/:freelancerId/review',
  authenticate,
  authorizeRoles('co_developer'),
  writeLimiter,
  validate(reviewCoDeveloperApplicationSchema),
  reviewUserFreelancerApplication
);

export default router;
