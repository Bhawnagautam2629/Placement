const express = require('express');
const {
  getDashboard,
  getStudents,
  getStudentByIdAdmin,
  createStudentByAdmin,
  updateStudentByAdmin,
  getAnalytics,
  exportReportCsv,
  getRecruiters,
  createRecruiter,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { createStudentValidation } = require('../validators/studentValidator');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboard);
router.get('/students', getStudents);
router.post('/students', createStudentValidation, handleValidation, createStudentByAdmin);
router.get('/students/:id', getStudentByIdAdmin);
router.put('/students/:id', updateStudentByAdmin);
router.get('/analytics', getAnalytics);
router.get('/reports/export', exportReportCsv);
router.get('/recruiters', getRecruiters);
router.post('/recruiters', createRecruiter);

module.exports = router;
