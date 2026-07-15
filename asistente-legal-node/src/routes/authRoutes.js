// src/routes/authRoutes.js
import express from 'express';
import { login, refreshToken, getProfile } from '../controllers/authController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

// POST /api/auth/login
router.post('/login', login);

// POST /api/auth/refresh
router.post('/refresh', refreshToken);

// GET /api/auth/profile (protegido)
router.get('/profile', authenticateToken, getProfile);

export default router;