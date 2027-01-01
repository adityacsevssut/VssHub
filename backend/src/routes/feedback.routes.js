import { Router } from 'express';
import {
  createFeedback,
  getMyFeedback,
  listDevFeedback,
  listFeedback,
} from '../controllers/feedback.controller.js';
import {
  authenticate,
  authorizeDeveloper,
} from '../middlewares/auth.middleware.js';
import { writeLimiter } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { createFeedbackSchema } from '../validators/feedback.validator.js';

const router = Router();

// Public list of real verified student feedback (zero emails or images exposed)
router.get('/', listFeedback);

// Developer-only full feedback feed (written reviews + rating-only votes)
router.get('/dev', authenticate, authorizeDeveloper, listDevFeedback);

// Authenticated check whether the signed-in user has already rated Fyvora
router.get('/mine', authenticate, getMyFeedback);

// Authenticated one-time Fyvora feedback submission (author strictly derived from req.user.id)
router.post('/', authenticate, writeLimiter, validate(createFeedbackSchema), createFeedback);

export default router;
