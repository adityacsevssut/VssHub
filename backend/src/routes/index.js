import { Router } from 'express';
import { env } from '../config/env.js';
import { sendSuccess } from '../utils/apiResponse.js';
import ambassadorsRoutes from './ambassadors.routes.js';
import authRoutes from './auth.routes.js';
import coDevelopersRoutes from './coDevelopers.routes.js';
import collegesRoutes from './colleges.routes.js';
import feedbackRoutes from './feedback.routes.js';
import freelancersRoutes from './freelancers.routes.js';
import healthRoutes from './health.routes.js';
import productsRoutes from './products.routes.js';
import projectsRoutes from './projects.routes.js';
import statsRoutes from './stats.routes.js';
import usersRoutes from './users.routes.js';

const router = Router();

router.get('/', (_req, res) => {
  sendSuccess(res, {
    message: 'FYVORA API is ready',
    data: {
      service: env.APP_NAME,
      version: '1.0.0',
      apiPrefix: env.API_PREFIX,
    },
  });
});

router.use('/health', healthRoutes);
router.use('/co-developers', coDevelopersRoutes);
router.use('/ambassadors', ambassadorsRoutes);
router.use('/auth', authRoutes);
router.use('/colleges', collegesRoutes);
router.use('/feedback', feedbackRoutes);
router.use('/freelancers', freelancersRoutes);
router.use('/products', productsRoutes);
router.use('/projects', projectsRoutes);
router.use('/stats', statsRoutes);
router.use('/users', usersRoutes);

export default router;
