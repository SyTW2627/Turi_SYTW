import { Router } from 'express';
import { getMyProfile, getUserProfile } from '../controllers/userController.js';
import { authenticate, checkRole } from '../middlewares/authMiddleware.js';

const router = Router();

// '/me' debe ir antes de '/:id', o Express lo trataría como un id
router.get('/me', authenticate, getMyProfile);
router.get('/:id', authenticate, getUserProfile);

export default router;