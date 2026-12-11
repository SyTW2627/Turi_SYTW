import { Router } from 'express';
import {
  createReward,
  getAllRewardsAdmin,
  updateReward,
  deleteReward,
  validateCoupon,
  getBusinessStats,
  getAllBusinesses,
} from '../controllers/adminController.js';
import { authenticate, checkRole } from '../middlewares/authMiddleware.js';

const router = Router();

// Solo administradores y comercios pueden gestionar recompensas y validar cupones
router.use(authenticate, checkRole(['admin', 'business']));

// Panel y Comercios
router.get('/business/stats', getBusinessStats);
router.get('/businesses', getAllBusinesses);

// Gestión de Recompensas
router.post('/rewards', createReward);
router.get('/rewards', getAllRewardsAdmin);
router.put('/rewards/:id', updateReward);
router.delete('/rewards/:id', deleteReward);

// Validar Cupón por QR
router.post('/coupons/validate', validateCoupon);

export default router;