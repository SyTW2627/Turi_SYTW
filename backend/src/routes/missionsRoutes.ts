import { Router } from 'express';
import { getMissions, getMissionById } from '../controllers/missionsController.js';

const router = Router();

// GET /api/missions
router.get('/', getMissions);

// GET /api/missions/:id
router.get('/:id', getMissionById);

export default router;