const { body } = require('express-validator');

const interviewValidation = [
  body('applicationId')
    .notEmpty().withMessage('Application ID is required')
    .isMongoId().withMessage('Invalid application ID'),
  body('roundName')
    .trim()
    .notEmpty().withMessage('Interview round name is required'),
  body('interviewDate')
    .notEmpty().withMessage('Interview date is required')
    .isISO8601().withMessage('Invalid interview date'),
  body('interviewTime')
    .trim()
    .notEmpty().withMessage('Interview time is required'),
  body('interviewMode')
    .optional()
    .isIn(['Online', 'Offline', 'Hybrid']).withMessage('Invalid interview mode'),
  body('status')
    .optional()
    .isIn(['Scheduled', 'Completed', 'Cancelled', 'Rescheduled']).withMessage('Invalid interview status'),
  body('result')
    .optional()
    .isIn(['Pending', 'Passed', 'Failed']).withMessage('Invalid interview result'),
];

module.exports = { interviewValidation };
