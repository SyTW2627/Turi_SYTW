import { Router } from 'express';
import { getMyProfile, getUserProfile, updateMyProfile } from '../controllers/userController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/me', authenticate, getMyProfile);
router.put('/me', authenticate, updateMyProfile);
router.get('/:id', authenticate, getUserProfile);

export default router;