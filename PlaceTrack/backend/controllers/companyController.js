const Company = require('../models/Company');
const PlacementDrive = require('../models/PlacementDrive');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');

const getCompanies = asyncHandler(async (req, res) => {
  const { q, includeArchived } = req.query;
  const filter = {};

  if (req.user?.role === 'recruiter') {
    filter.recruiterIds = req.user._id;
    filter.isArchived = false;
  } else if (req.user?.role !== 'admin' || includeArchived !== 'true') {
    filter.isArchived = false;
  }

  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ companyName: regex }, { industry: regex }, { location: regex }];
  }

  const companies = await Company.find(filter)
    .populate('recruiterIds', 'fullName email isActive')
    .sort({ createdAt: -1 });

  const driveCounts = await PlacementDrive.aggregate([
    { $group: { _id: '$companyId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(driveCounts.map((d) => [d._id.toString(), d.count]));

  const data = companies.map((c) => ({
    ...c.toObject(),
    drivesCount: countMap.get(c._id.toString()) || 0,
  }));

  return sendResponse(res, 200, 'Companies fetched.', { companies: data });
});

const getCompanyById = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id).populate(
    'recruiterIds',
    'fullName email isActive'
  );
  if (!company) {
    throw new ApiError(404, 'Company not found.');
  }

  if (
    req.user.role === 'recruiter' &&
    !company.recruiterIds.some((r) => r._id.toString() === req.user._id.toString())
  ) {
    throw new ApiError(403, 'You do not have access to this company.');
  }

  const drives = await PlacementDrive.find({ companyId: company._id }).sort({ createdAt: -1 });
  return sendResponse(res, 200, 'Company details fetched.', { company, drives });
});

const createCompany = asyncHandler(async (req, res) => {
  const {
    companyName,
    logo,
    industry,
    website,
    location,
    description,
    recruiterName,
    recruiterIds,
    contactEmail,
    contactNumber,
    createRecruiterAccount,
    recruiterPassword,
  } = req.body;

  let finalRecruiterIds = Array.isArray(recruiterIds) ? [...recruiterIds] : [];

  if (createRecruiterAccount && contactEmail) {
    const emailLower = String(contactEmail).trim().toLowerCase();
    let recruiterUser = await User.findOne({ email: emailLower });
    if (!recruiterUser) {
      if (!recruiterPassword || recruiterPassword.length < 8) {
        throw new ApiError(
          400,
          'Recruiter account password (min 8 characters) is required when creating a recruiter login.'
        );
      }
      const passwordHash = await bcrypt.hash(recruiterPassword, 12);
      recruiterUser = await User.create({
        fullName: (recruiterName || `${companyName} Recruiter`).trim(),
        email: emailLower,
        passwordHash,
        role: 'recruiter',
        isActive: true,
      });
    } else if (recruiterUser.role !== 'recruiter') {
      throw new ApiError(
        409,
        `Email ${emailLower} is already used by a ${recruiterUser.role} account.`
      );
    }
    if (!finalRecruiterIds.some((id) => id.toString() === recruiterUser._id.toString())) {
      finalRecruiterIds.push(recruiterUser._id);
    }
  }

  const company = await Company.create({
    companyName: companyName.trim(),
    logo: logo || '',
    industry: industry.trim(),
    website: website ? website.trim() : '',
    location: location.trim(),
    description: description ? description.trim() : '',
    recruiterName: recruiterName ? recruiterName.trim() : '',
    recruiterIds: finalRecruiterIds,
    contactEmail: contactEmail.trim().toLowerCase(),
    contactNumber: contactNumber ? contactNumber.trim() : '',
  });

  const populated = await Company.findById(company._id).populate(
    'recruiterIds',
    'fullName email isActive'
  );

  return sendResponse(res, 201, 'Company created successfully.', { company: populated });
});

const updateCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) {
    throw new ApiError(404, 'Company not found.');
  }

  const updatableFields = [
    'companyName',
    'logo',
    'industry',
    'website',
    'location',
    'description',
    'recruiterName',
    'recruiterIds',
    'contactEmail',
    'contactNumber',
    'isArchived',
  ];

  for (const field of updatableFields) {
    if (req.body[field] !== undefined) {
      company[field] = req.body[field];
    }
  }

  await company.save();
  const populated = await Company.findById(company._id).populate(
    'recruiterIds',
    'fullName email isActive'
  );

  return sendResponse(res, 200, 'Company updated successfully.', { company: populated });
});

const deleteCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) {
    throw new ApiError(404, 'Company not found.');
  }

  const dependentDrivesCount = await PlacementDrive.countDocuments({ companyId: company._id });
  if (dependentDrivesCount > 0) {
    company.isArchived = true;
    await company.save();
    return sendResponse(
      res,
      200,
      'Company has existing placement drives and has been archived instead of deleted.',
      { archived: true, deleted: false, company }
    );
  }

  await Company.findByIdAndDelete(company._id);
  return sendResponse(res, 200, 'Company deleted permanently.', {
    archived: false,
    deleted: true,
  });
});

module.exports = {
  getCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  deleteCompany,
};
