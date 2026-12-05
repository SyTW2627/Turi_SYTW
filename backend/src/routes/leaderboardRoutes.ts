import { Router } from 'express';
import { getLeaderboard, getMyRank } from '../controllers/leaderboardController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/', getLeaderboard);
router.get('/me', authenticate, getMyRank);

export default router;