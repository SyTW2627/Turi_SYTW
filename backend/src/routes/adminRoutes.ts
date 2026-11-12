import { Router } from 'express';
import { 
  createReward, 
  getAllRewardsAdmin, 
  updateReward, 
  validateCoupon 
} from '../controllers/adminController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = Router();

// Proteger todas las rutas de admin con autenticación
router.use(authenticate);

// Gestión de Recompensas
router.post('/rewards', createReward);
router.get('/rewards', getAllRewardsAdmin);
router.put('/rewards/:id', updateReward);

// Validar Cupón por QR
router.post('/coupons/validate', validateCoupon);

export default router;