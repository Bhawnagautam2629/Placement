const express = require('express');
const {
  getProfile,
  updateProfile,
  uploadResume,
  getResume,
  deleteResume,
  getDashboard,
} = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { pdfUpload, verifyPdfBuffer } = require('../middleware/uploadMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { updateProfileValidation } = require('../validators/studentValidator');

const router = express.Router();

router.get('/dashboard', protect, authorize('student'), getDashboard);
router.get('/profile', protect, authorize('student'), getProfile);
router.put(
  '/profile',
  protect,
  authorize('student'),
  updateProfileValidation,
  handleValidation,
  updateProfile
);

router.post(
  '/resume',
  protect,
  authorize('student'),
  pdfUpload.single('resume'),
  verifyPdfBuffer,
  uploadResume
);
router.get('/resume', protect, authorize('student'), getResume);
router.delete('/resume', protect, authorize('student'), deleteResume);
router.get('/:studentId/resume', protect, authorize('admin', 'recruiter'), getResume);

module.exports = router;
