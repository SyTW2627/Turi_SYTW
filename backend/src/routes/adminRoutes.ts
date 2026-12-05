import { Router } from 'express';
import { 
  createReward, 
  getAllRewardsAdmin, 
  updateReward, 
  validateCoupon,
  getBusinessStats,
  getAllBusinesses
} from '../controllers/adminController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = Router();

// Proteger todas las rutas de admin con autenticación
router.use(authenticate);

// Panel y Comercios
router.get('/business/stats', getBusinessStats);
router.get('/businesses', getAllBusinesses);

// Gestión de Recompensas
router.post('/rewards', createReward);
router.get('/rewards', getAllRewardsAdmin);
router.put('/rewards/:id', updateReward);

// Validar Cupón por QR
router.post('/coupons/validate', validateCoupon);

export default router;