import { Router } from 'express';
import { getUserProfile } from '../controllers/userController.js';
import { authenticate, checkRole } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/:id', authenticate, getUserProfile);

export default router;