const express = require('express');
const {
  applyToDrive,
  getMyApplications,
  getApplicationById,
  getAllApplications,
  updateApplicationStatus,
} = require('../controllers/applicationController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const {
  applyValidation,
  updateStatusValidation,
} = require('../validators/applicationValidator');

const router = express.Router();

router.post('/', protect, authorize('student'), applyValidation, handleValidation, applyToDrive);
router.get('/my', protect, authorize('student'), getMyApplications);
router.get('/', protect, authorize('admin', 'recruiter'), getAllApplications);
router.get('/:id', protect, getApplicationById);
router.put(
  '/:id/status',
  protect,
  authorize('admin', 'recruiter'),
  updateStatusValidation,
  handleValidation,
  updateApplicationStatus
);

module.exports = router;
