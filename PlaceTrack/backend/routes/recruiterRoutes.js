const express = require('express');
const {
  getDashboard,
  getRecruiterDrives,
  getRecruiterApplications,
} = require('../controllers/recruiterController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('recruiter'));

router.get('/dashboard', getDashboard);
router.get('/drives', getRecruiterDrives);
router.get('/applications', getRecruiterApplications);

module.exports = router;
