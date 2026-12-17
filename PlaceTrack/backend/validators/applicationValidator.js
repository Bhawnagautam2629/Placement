const { body } = require('express-validator');

const applyValidation = [
  body('driveId')
    .notEmpty().withMessage('Placement drive ID is required')
    .isMongoId().withMessage('Invalid placement drive ID'),
];

const updateStatusValidation = [
  body('status')
    .notEmpty().withMessage('Application status is required')
    .isIn(['Applied', 'Shortlisted', 'Assessment', 'Interview', 'Selected', 'Rejected'])
    .withMessage('Invalid application status'),
  body('remarks')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Remarks cannot exceed 500 characters'),
];

module.exports = { applyValidation, updateStatusValidation };
