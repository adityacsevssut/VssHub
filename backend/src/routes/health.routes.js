import { Router } from 'express';
import { getReadiness } from '../controllers/health.controller.js';

const router = Router();

router.get('/', getReadiness);

export default router;
