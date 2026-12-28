import { Router } from 'express';
import { getPlatformStats } from '../controllers/stats.controller.js';

const router = Router();

// Public aggregate platform statistics (zero PII exposed)
router.get('/overview', getPlatformStats);

export default router;
