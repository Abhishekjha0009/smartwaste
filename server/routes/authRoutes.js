import express from 'express';
import { registerUser, loginUser, getMe, bootstrapAdmin } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/bootstrap-admin', bootstrapAdmin);
router.get('/me', protect, getMe);

export default router;
