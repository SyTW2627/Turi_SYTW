import { Router } from 'express';
import { 
  createReward, 
  getAllRewardsAdmin, 
  updateReward, 
  validateCoupon 
} from '../controllers/adminController.js';
import { authenticate, checkRole } from '../middlewares/authMiddleware.js';

const router = Router();

// Solo administradores y comercios pueden gestionar recompensas y validar cupones
router.use(authenticate, checkRole(['admin', 'business']));

// Gestión de Recompensas
router.post('/rewards', createReward);
router.get('/rewards', getAllRewardsAdmin);
router.put('/rewards/:id', updateReward);

// Validar Cupón por QR
router.post('/coupons/validate', validateCoupon);

export default router;