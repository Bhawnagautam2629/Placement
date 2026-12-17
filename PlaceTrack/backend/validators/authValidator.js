const { body } = require('express-validator');

const registerValidation = [
  body('fullName')
    .trim()
    .notEmpty().withMessage('Full name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Full name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email address is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('rollNumber')
    .trim()
    .notEmpty().withMessage('Roll number is required')
    .isLength({ min: 3, max: 40 }).withMessage('Roll number must be between 3 and 40 characters'),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long'),
  body('course')
    .optional()
    .trim()
    .isLength({ max: 60 }).withMessage('Course name too long'),
  body('department')
    .optional()
    .trim()
    .isLength({ max: 80 }).withMessage('Department name too long'),
  body('graduationYear')
    .optional()
    .isInt({ min: 2000, max: 2100 }).withMessage('Invalid graduation year'),
];

const loginValidation = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email address is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('password')
    .notEmpty().withMessage('Password is required'),
  body('role')
    .optional()
    .isIn(['student', 'admin', 'recruiter']).withMessage('Invalid role selected'),
];

const changePasswordValidation = [
  body('currentPassword')
    .notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 8 }).withMessage('New password must be at least 8 characters long'),
];

module.exports = {
  registerValidation,
  loginValidation,
  changePasswordValidation,
};
