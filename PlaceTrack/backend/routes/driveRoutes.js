const express = require('express');
const {
  getDrives,
  getDriveById,
  checkDriveEligibility,
  createDrive,
  updateDrive,
  deleteDrive,
} = require('../controllers/driveController');
const { protect, authorize, optionalProtect } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { driveValidation } = require('../validators/driveValidator');

const router = express.Router();

router.get('/', optionalProtect, getDrives);
router.get('/:id', optionalProtect, getDriveById);
router.get('/:id/eligibility', protect, authorize('student'), checkDriveEligibility);
router.post(
  '/',
  protect,
  authorize('admin', 'recruiter'),
  driveValidation,
  handleValidation,
  createDrive
);
router.put(
  '/:id',
  protect,
  authorize('admin', 'recruiter'),
  driveValidation,
  handleValidation,
  updateDrive
);
router.delete('/:id', protect, authorize('admin', 'recruiter'), deleteDrive);

module.exports = router;
