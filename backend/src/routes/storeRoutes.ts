import { Router } from 'express';
import { redeemReward, getMyCoupons } from '../controllers/storeController.js';
import { mockAuthenticate } from '../middlewares/authMiddleware.js'; // <-- Tu middleware oficial

const router = Router();

// Usamos tu middleware de autenticación simulada para pruebas
router.use(mockAuthenticate);

// Endpoints del monedero y canje de la tienda
router.post('/redeem', redeemReward);
router.get('/my-coupons', getMyCoupons);

export default router;
