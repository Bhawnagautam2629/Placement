const express = require('express');
const {
  getCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  deleteCompany,
} = require('../controllers/companyController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { companyValidation } = require('../validators/companyValidator');

const router = express.Router();

router.get('/', protect, getCompanies);
router.get('/:id', protect, getCompanyById);
router.post('/', protect, authorize('admin'), companyValidation, handleValidation, createCompany);
router.put('/:id', protect, authorize('admin'), companyValidation, handleValidation, updateCompany);
router.delete('/:id', protect, authorize('admin'), deleteCompany);

module.exports = router;
