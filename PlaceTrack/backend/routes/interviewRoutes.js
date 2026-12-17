const express = require('express');
const {
  getMyInterviews,
  getInterviews,
  scheduleInterview,
  updateInterview,
  deleteInterview,
} = require('../controllers/interviewController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { interviewValidation } = require('../validators/interviewValidator');

const router = express.Router();

router.get('/my', protect, authorize('student'), getMyInterviews);
router.get('/', protect, authorize('admin', 'recruiter'), getInterviews);
router.post(
  '/',
  protect,
  authorize('admin', 'recruiter'),
  interviewValidation,
  handleValidation,
  scheduleInterview
);
router.put('/:id', protect, authorize('admin', 'recruiter'), updateInterview);
router.delete('/:id', protect, authorize('admin', 'recruiter'), deleteInterview);

module.exports = router;
