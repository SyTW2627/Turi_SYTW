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
import {
  getAllUsersAdmin,
  createUserAdmin,
  updateUserAdmin,
  deleteUserAdmin,
  createBusinessAdmin,
  updateBusinessAdmin,
  deleteBusinessAdmin,
  getAdminDashboardStats,
} from '../controllers/adminManagementController.js';
import { authenticate, checkRole } from '../middlewares/authMiddleware.js';

const router = Router();

// Administradores y comercios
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

// Rutas exclusivas de Administrador
router.get('/dashboard/stats', checkRole(['admin']), getAdminDashboardStats);

router.get('/users', checkRole(['admin']), getAllUsersAdmin);
router.post('/users', checkRole(['admin']), createUserAdmin);
router.put('/users/:id', checkRole(['admin']), updateUserAdmin);
router.delete('/users/:id', checkRole(['admin']), deleteUserAdmin);

router.post('/businesses', checkRole(['admin']), createBusinessAdmin);
router.put('/businesses/:id', checkRole(['admin']), updateBusinessAdmin);
router.delete('/businesses/:id', checkRole(['admin']), deleteBusinessAdmin);

export default router;