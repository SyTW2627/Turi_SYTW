import { Router } from 'express';
import { redeemReward, getMyCoupons, getRewards } from '../controllers/storeController.js';
import { authenticate, checkRole } from '../middlewares/authMiddleware.js';

const router = Router();

router.use(authenticate, checkRole(['tourist']));

router.post('/rewards', getRewards);
router.post('/redeem', redeemReward);
router.get('/my-coupons', getMyCoupons);

export default router;