import { Router } from 'express';
import {
  getMissions,
  getMissionById,
  createMission,
  updateMission,
  deleteMission,
  completeMission,
} from '../controllers/missionsController.js';
import { authenticate, checkRole } from '../middlewares/authMiddleware.js';

const router = Router();

// Rutas públicas / usuarios
router.get('/', authenticate, getMissions);
router.get('/:id', getMissionById);
router.post('/:id/complete', authenticate, checkRole(['tourist']), completeMission);

// Rutas protegidas (Solo Admin)
router.post('/', authenticate, checkRole(['admin']), createMission);
router.put('/:id', authenticate, checkRole(['admin']), updateMission);
router.delete('/:id', authenticate, checkRole(['admin']), deleteMission);

export default router;