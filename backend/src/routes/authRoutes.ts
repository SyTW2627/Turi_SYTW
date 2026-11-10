import { Router } from 'express';
import { registerUser, loginUser, logoutUser } from '../controllers/authController.js';

const router = Router();

router.post('/register', registerUser); // <-- Debe existir esto
router.post('/login', loginUser);
router.post('/logout', logoutUser);

export default router;