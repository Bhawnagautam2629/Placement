const { body } = require('express-validator');

const companyValidation = [
  body('companyName')
    .trim()
    .notEmpty().withMessage('Company name is required')
    .isLength({ max: 150 }).withMessage('Company name cannot exceed 150 characters'),
  body('industry')
    .trim()
    .notEmpty().withMessage('Industry is required'),
  body('location')
    .trim()
    .notEmpty().withMessage('Location is required'),
  body('contactEmail')
    .trim()
    .notEmpty().withMessage('Contact email is required')
    .isEmail().withMessage('Please enter a valid contact email'),
  body('website')
    .optional({ values: 'falsy' })
    .trim()
    .isURL({ require_protocol: false }).withMessage('Please enter a valid website URL'),
  body('contactNumber')
    .optional()
    .trim()
    .isLength({ max: 25 }).withMessage('Contact number is too long'),
];

module.exports = { companyValidation };
