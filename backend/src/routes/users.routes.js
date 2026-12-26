import { Router } from 'express';
import { getMyProfile, updateMyProfile } from '../controllers/users.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { writeLimiter } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { updateProfileSchema } from '../validators/auth.validator.js';

const router = Router();

router.use(authenticate);

router.get('/me', getMyProfile);
router.patch('/me', writeLimiter, validate(updateProfileSchema), updateMyProfile);

export default router;
