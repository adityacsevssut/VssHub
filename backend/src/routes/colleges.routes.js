import { Router } from 'express';
import { searchCollegesHandler } from '../controllers/colleges.controller.js';

const router = Router();

router.get('/search', searchCollegesHandler);

export default router;
