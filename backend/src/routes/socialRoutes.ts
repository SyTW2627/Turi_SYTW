import { Router } from 'express';
import { uploadCloud } from '../config/cloudinary.js';
import { createPublication, getFeed, LikeSystem, getComments, addComment } from '../controllers/socialController.js';
import { authenticate, checkRole } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/feed', authenticate, getFeed);
router.post('/publications', authenticate, checkRole(['tourist']), uploadCloud.single('image'), createPublication);
router.post('/publications/:id/like', authenticate, LikeSystem);
router.get('/publications/:id/comments', authenticate, getComments);
router.post('/publications/:id/comments', authenticate, addComment);

export default router;