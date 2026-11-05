import { Router } from 'express';
import { getUserProfile } from '../controllers/userController.js';
import { mockAuthenticate } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/:id', mockAuthenticate, getUserProfile);

export default router;