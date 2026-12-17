const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  register,
  login,
  logout,
  getMe,
  getCsrf,
  changePassword,
  updatePreferences,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const {
  registerValidation,
  loginValidation,
  changePasswordValidation,
} = require('../validators/authValidator');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
});

router.post('/register', authLimiter, registerValidation, handleValidation, register);
router.post('/login', authLimiter, loginValidation, handleValidation, login);
router.post('/logout', logout);
router.get('/csrf', getCsrf);
router.get('/me', protect, getMe);
router.put('/change-password', protect, changePasswordValidation, handleValidation, changePassword);
router.put('/preferences', protect, updatePreferences);

module.exports = router;
