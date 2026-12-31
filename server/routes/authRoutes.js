import express from 'express';
import { body } from 'express-validator';
import passport from 'passport';
import {
  register,
  login,
  getMe,
  updateProfile,
  googleAuth,
  googleCallback,
  refreshSession,
  logout,
  logoutAll,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validation.js';

const router = express.Router();

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters'),
    body('email').trim().isEmail().isLength({ max: 320 }).withMessage('Please provide a valid email'),
    body('password').isLength({ min: 8, max: 128 }).withMessage('Password must be 8–128 characters'),
  ],
  handleValidationErrors,
  register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please provide a valid email'),
    body('password').isLength({ min: 1, max: 128 }).withMessage('Password is required'),
  ],
  handleValidationErrors,
  login
);

router.post('/refresh', refreshSession);
router.post('/logout', logout);
router.post('/logout-all', protect, logoutAll);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

// Google OAuth routes
router.get('/google', googleAuth, passport.authenticate('google', { scope: ['profile', 'email'] }));
router.get('/google/callback', passport.authenticate('google', { session: false }), googleCallback);

export default router;

