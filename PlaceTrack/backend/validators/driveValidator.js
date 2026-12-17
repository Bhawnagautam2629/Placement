const { body } = require('express-validator');

const driveValidation = [
  body('companyId')
    .notEmpty().withMessage('Company is required')
    .isMongoId().withMessage('Invalid company identifier'),
  body('jobTitle')
    .trim()
    .notEmpty().withMessage('Job title is required')
    .isLength({ max: 150 }).withMessage('Job title cannot exceed 150 characters'),
  body('jobDescription')
    .trim()
    .notEmpty().withMessage('Job description is required'),
  body('salaryPackage')
    .notEmpty().withMessage('Salary package is required')
    .isFloat({ min: 0, max: 500 }).withMessage('Salary package must be a valid positive number (LPA)'),
  body('jobLocation')
    .trim()
    .notEmpty().withMessage('Job location is required'),
  body('employmentType')
    .optional()
    .isIn(['Full-Time', 'Internship', 'PPO', 'Contract']).withMessage('Invalid employment type'),
  body('eligibleCourses')
    .isArray({ min: 1 }).withMessage('At least one eligible course must be selected'),
  body('minimumCGPA')
    .notEmpty().withMessage('Minimum CGPA is required')
    .isFloat({ min: 0, max: 10 }).withMessage('Minimum CGPA must be between 0 and 10'),
  body('maximumBacklogs')
    .notEmpty().withMessage('Maximum allowed active backlogs is required')
    .isInt({ min: 0, max: 50 }).withMessage('Maximum backlogs must be 0 or greater'),
  body('graduationYear')
    .notEmpty().withMessage('Graduation year is required')
    .isInt({ min: 2000, max: 2100 }).withMessage('Invalid graduation year'),
  body('applicationDeadline')
    .notEmpty().withMessage('Application deadline is required')
    .isISO8601().withMessage('Invalid application deadline date'),
  body('interviewDate')
    .optional({ values: 'falsy' })
    .isISO8601().withMessage('Invalid interview date'),
  body('status')
    .optional()
    .isIn(['Active', 'Pending', 'Closed', 'Archived']).withMessage('Invalid drive status'),
];

module.exports = { driveValidation };
