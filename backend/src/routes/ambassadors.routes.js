import { Router } from 'express';
import {
  createAmbassador,
  deleteAmbassador,
  getCollegeApplicationById,
  listAmbassadors,
  listCollegeApplications,
  reviewCollegeApplication,
} from '../controllers/ambassadors.controller.js';
import {
  authenticate,
  authorizeDeveloper,
  authorizeRoles,
} from '../middlewares/auth.middleware.js';
import { writeLimiter } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  applicationParamsSchema,
  createAmbassadorSchema,
  deleteAmbassadorParamsSchema,
  listApplicationsQuerySchema,
  reviewApplicationSchema,
} from '../validators/ambassador.validator.js';

const router = Router();

// Developer-only Student Ambassador management
router.get('/dev', authenticate, authorizeDeveloper, listAmbassadors);
router.post(
  '/dev',
  authenticate,
  authorizeDeveloper,
  writeLimiter,
  validate(createAmbassadorSchema),
  createAmbassador
);
router.delete(
  '/dev/:ambassadorId',
  authenticate,
  authorizeDeveloper,
  writeLimiter,
  validate(deleteAmbassadorParamsSchema),
  deleteAmbassador
);

// Student Ambassador verification portal (strictly scoped to own assigned college)
router.get(
  '/applications',
  authenticate,
  authorizeRoles('ambassador'),
  validate(listApplicationsQuerySchema),
  listCollegeApplications
);
router.get(
  '/applications/:freelancerId',
  authenticate,
  authorizeRoles('ambassador'),
  validate(applicationParamsSchema),
  getCollegeApplicationById
);
router.patch(
  '/applications/:freelancerId/review',
  authenticate,
  authorizeRoles('ambassador'),
  writeLimiter,
  validate(reviewApplicationSchema),
  reviewCollegeApplication
);

export default router;
