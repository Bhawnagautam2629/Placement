const { body } = require('express-validator');

const updateProfileValidation = [
  body('fullName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Full name must be between 2 and 100 characters'),
  body('phone')
    .optional()
    .trim()
    .isLength({ max: 20 }).withMessage('Phone number cannot exceed 20 characters'),
  body('course')
    .optional()
    .trim()
    .notEmpty().withMessage('Course cannot be empty'),
  body('department')
    .optional()
    .trim()
    .notEmpty().withMessage('Department cannot be empty'),
  body('cgpa')
    .optional({ values: 'null' })
    .isFloat({ min: 0, max: 10 }).withMessage('CGPA must be between 0.00 and 10.00'),
  body('graduationYear')
    .optional({ values: 'null' })
    .isInt({ min: 2000, max: 2100 }).withMessage('Invalid graduation year'),
  body('activeBacklogs')
    .optional({ values: 'null' })
    .isInt({ min: 0, max: 50 }).withMessage('Active backlogs must be 0 or greater'),
  body('skills')
    .optional()
    .isArray().withMessage('Skills must be a list of strings'),
  body('address')
    .optional()
    .trim()
    .isLength({ max: 300 }).withMessage('Address cannot exceed 300 characters'),
  body('theme')
    .optional()
    .isIn(['light', 'dark']).withMessage('Theme must be light or dark'),
];

const createStudentValidation = [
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
    .notEmpty().withMessage('Initial password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long'),
  body('course').optional().trim(),
  body('department').optional().trim(),
  body('phone').optional().trim(),
  body('cgpa')
    .optional({ values: 'null' })
    .isFloat({ min: 0, max: 10 }).withMessage('CGPA must be between 0.00 and 10.00'),
  body('graduationYear')
    .optional({ values: 'null' })
    .isInt({ min: 2000, max: 2100 }).withMessage('Invalid graduation year'),
  body('activeBacklogs')
    .optional({ values: 'null' })
    .isInt({ min: 0, max: 50 }).withMessage('Active backlogs must be 0 or greater'),
];

module.exports = { updateProfileValidation, createStudentValidation };
