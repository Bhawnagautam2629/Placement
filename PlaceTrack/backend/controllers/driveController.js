const PlacementDrive = require('../models/PlacementDrive');
const Company = require('../models/Company');
const Student = require('../models/Student');
const Application = require('../models/Application');
const { checkStudentEligibility } = require('../services/eligibilityService');
const { createBulkNotifications } = require('../services/notificationService');
const { parseEndOfDayIfDateOnly } = require('../utils/sanitize');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');

async function isRecruiterAuthorizedForDrive(userId, drive) {
  if (
    Array.isArray(drive.assignedRecruiterIds) &&
    drive.assignedRecruiterIds.some((id) => id.toString() === userId.toString())
  ) {
    return true;
  }
  const company = await Company.findById(drive.companyId).select('recruiterIds');
  if (
    company &&
    Array.isArray(company.recruiterIds) &&
    company.recruiterIds.some((id) => id.toString() === userId.toString())
  ) {
    return true;
  }
  return false;
}

const getDrives = asyncHandler(async (req, res) => {
  const { q, status, eligibility, minPackage, maxPackage, location, role, course } = req.query;

  const filter = {};
  if (req.user?.role === 'recruiter') {
    const recruiterCompanies = await Company.find({ recruiterIds: req.user._id }).select('_id');
    const companyIds = recruiterCompanies.map((c) => c._id);
    filter.$or = [{ assignedRecruiterIds: req.user._id }, { companyId: { $in: companyIds } }];
  } else if (!req.user || req.user.role === 'student') {
    // Public and student listings exclude Archived drives by default unless explicitly requested
    filter.status = status && status !== 'All' ? status : { $ne: 'Archived' };
  }

  if (status && status !== 'All' && (req.user?.role === 'admin' || req.user?.role === 'recruiter')) {
    filter.status = status;
  }

  if (location && location.trim() && location !== 'All') {
    filter.jobLocation = new RegExp(location.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }

  if (role && role.trim() && role !== 'All') {
    filter.jobTitle = new RegExp(role.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }

  if (course && course.trim() && course !== 'All') {
    filter.eligibleCourses = course.trim();
  }

  if (minPackage !== undefined && minPackage !== '') {
    filter.salaryPackage = { ...(filter.salaryPackage || {}), $gte: Number(minPackage) };
  }
  if (maxPackage !== undefined && maxPackage !== '') {
    filter.salaryPackage = { ...(filter.salaryPackage || {}), $lte: Number(maxPackage) };
  }

  const drives = await PlacementDrive.find(filter)
    .populate('companyId', 'companyName logo industry location website')
    .populate('assignedRecruiterIds', 'fullName email')
    .sort({ createdAt: -1 });

  let filtered = drives;
  if (q && q.trim()) {
    const needle = q.trim().toLowerCase();
    filtered = drives.filter(
      (d) =>
        d.jobTitle.toLowerCase().includes(needle) ||
        (d.companyId?.companyName || '').toLowerCase().includes(needle) ||
        (d.jobLocation || '').toLowerCase().includes(needle)
    );
  }

  let student = null;
  let appliedMap = new Map();
  if (req.user?.role === 'student') {
    student = await Student.findOne({ userId: req.user._id });
    if (student) {
      const apps = await Application.find({ studentId: student._id }).select('driveId status');
      appliedMap = new Map(apps.map((a) => [a.driveId.toString(), a.status]));
    }
  }

  const applicantCounts = await Application.aggregate([
    { $group: { _id: '$driveId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(applicantCounts.map((c) => [c._id.toString(), c.count]));

  const now = new Date();
  let enriched = filtered.map((d) => {
    const obj = d.toObject();
    obj.applicantCount = countMap.get(d._id.toString()) || 0;
    if (student) {
      obj.eligibility = checkStudentEligibility(student, d, now);
      obj.hasApplied = appliedMap.has(d._id.toString());
      obj.applicationStatus = appliedMap.get(d._id.toString()) || null;
    }
    return obj;
  });

  if (student && eligibility === 'eligible') {
    enriched = enriched.filter((d) => d.eligibility?.eligible);
  } else if (student && eligibility === 'not_eligible') {
    enriched = enriched.filter((d) => d.eligibility && !d.eligibility.eligible);
  }

  return sendResponse(res, 200, 'Placement drives fetched.', { drives: enriched });
});

const getDriveById = asyncHandler(async (req, res) => {
  const drive = await PlacementDrive.findById(req.params.id)
    .populate('companyId', 'companyName logo industry location website description')
    .populate('assignedRecruiterIds', 'fullName email');

  if (!drive) {
    throw new ApiError(404, 'Placement drive not found.');
  }

  if (req.user?.role === 'recruiter') {
    const authorized = await isRecruiterAuthorizedForDrive(req.user._id, drive);
    if (!authorized) {
      throw new ApiError(403, 'You do not have access to this placement drive.');
    }
  }

  const obj = drive.toObject();
  obj.applicantCount = await Application.countDocuments({ driveId: drive._id });

  if (req.user?.role === 'student') {
    const student = await Student.findOne({ userId: req.user._id });
    obj.eligibility = checkStudentEligibility(student, drive);
    if (student) {
      const app = await Application.findOne({ studentId: student._id, driveId: drive._id });
      obj.hasApplied = Boolean(app);
      obj.applicationStatus = app ? app.status : null;
    }
  }

  return sendResponse(res, 200, 'Placement drive details fetched.', { drive: obj });
});

const checkDriveEligibility = asyncHandler(async (req, res) => {
  const drive = await PlacementDrive.findById(req.params.id);
  if (!drive) {
    throw new ApiError(404, 'Placement drive not found.');
  }
  const student = await Student.findOne({ userId: req.user._id });
  const result = checkStudentEligibility(student, drive);
  return sendResponse(res, 200, 'Eligibility checked.', result);
});

const createDrive = asyncHandler(async (req, res) => {
  const {
    companyId,
    jobTitle,
    jobDescription,
    requiredSkills,
    salaryPackage,
    jobLocation,
    employmentType,
    eligibleCourses,
    minimumCGPA,
    maximumBacklogs,
    graduationYear,
    applicationDeadline,
    interviewDate,
    status,
    assignedRecruiterIds,
  } = req.body;

  const company = await Company.findById(companyId);
  if (!company) {
    throw new ApiError(404, 'Selected company does not exist.');
  }

  if (req.user.role === 'recruiter') {
    const belongs = company.recruiterIds.some(
      (id) => id.toString() === req.user._id.toString()
    );
    if (!belongs) {
      throw new ApiError(403, 'You can only create drives for your assigned company.');
    }
  }

  const deadlineDate = parseEndOfDayIfDateOnly(applicationDeadline);
  const parsedInterviewDate = interviewDate ? new Date(interviewDate) : null;
  if (parsedInterviewDate && deadlineDate && parsedInterviewDate < new Date(applicationDeadline)) {
    throw new ApiError(400, 'Interview date cannot be earlier than the application deadline.');
  }

  const finalRecruiters = Array.isArray(assignedRecruiterIds) && assignedRecruiterIds.length > 0
    ? assignedRecruiterIds
    : company.recruiterIds;

  const drive = await PlacementDrive.create({
    companyId: company._id,
    jobTitle: jobTitle.trim(),
    jobDescription: jobDescription.trim(),
    requiredSkills: Array.isArray(requiredSkills)
      ? requiredSkills.map((s) => String(s).trim()).filter(Boolean)
      : [],
    salaryPackage: Number(salaryPackage),
    jobLocation: jobLocation.trim(),
    employmentType: employmentType || 'Full-Time',
    eligibleCourses,
    minimumCGPA: Number(minimumCGPA),
    maximumBacklogs: Number(maximumBacklogs),
    graduationYear: Number(graduationYear),
    applicationDeadline: deadlineDate,
    interviewDate: parsedInterviewDate,
    status: status || 'Active',
    createdBy: req.user._id,
    assignedRecruiterIds: finalRecruiters,
  });

  // Notify matching batch students when a drive is published as Active
  if (drive.status === 'Active') {
    const students = await Student.find({}).select('userId course cgpa activeBacklogs graduationYear');
    const recipientIds = students
      .filter((s) => checkStudentEligibility(s, drive).eligible)
      .map((s) => s.userId);

    if (recipientIds.length > 0) {
      await createBulkNotifications(recipientIds, {
        title: `New Placement Drive: ${company.companyName}`,
        message: `${company.companyName} is hiring for ${drive.jobTitle} (${drive.salaryPackage} LPA). You are eligible to apply!`,
        type: 'drive',
        relatedEntityId: drive._id,
      });
    }
  }

  const populated = await PlacementDrive.findById(drive._id)
    .populate('companyId', 'companyName logo industry location')
    .populate('assignedRecruiterIds', 'fullName email');

  return sendResponse(res, 201, 'Placement drive published successfully.', { drive: populated });
});

const updateDrive = asyncHandler(async (req, res) => {
  const drive = await PlacementDrive.findById(req.params.id);
  if (!drive) {
    throw new ApiError(404, 'Placement drive not found.');
  }

  if (req.user.role === 'recruiter') {
    const authorized = await isRecruiterAuthorizedForDrive(req.user._id, drive);
    if (!authorized) {
      throw new ApiError(403, 'You are not authorized to update this placement drive.');
    }
  }

  const previousStatus = drive.status;
  const fields = [
    'companyId',
    'jobTitle',
    'jobDescription',
    'requiredSkills',
    'salaryPackage',
    'jobLocation',
    'employmentType',
    'eligibleCourses',
    'minimumCGPA',
    'maximumBacklogs',
    'graduationYear',
    'status',
    'assignedRecruiterIds',
  ];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      drive[field] = req.body[field];
    }
  }
  if (req.body.applicationDeadline !== undefined) {
    drive.applicationDeadline = parseEndOfDayIfDateOnly(req.body.applicationDeadline);
  }
  if (req.body.interviewDate !== undefined) {
    drive.interviewDate = req.body.interviewDate ? new Date(req.body.interviewDate) : null;
  }

  await drive.save();

  if (previousStatus !== 'Active' && drive.status === 'Active') {
    const company = await Company.findById(drive.companyId).select('companyName');
    const students = await Student.find({}).select('userId course cgpa activeBacklogs graduationYear');
    const recipientIds = students
      .filter((s) => checkStudentEligibility(s, drive).eligible)
      .map((s) => s.userId);
    if (recipientIds.length > 0) {
      await createBulkNotifications(recipientIds, {
        title: `New Placement Drive: ${company?.companyName || 'Company'}`,
        message: `${company?.companyName || 'A company'} opened ${drive.jobTitle} (${drive.salaryPackage} LPA).`,
        type: 'drive',
        relatedEntityId: drive._id,
      });
    }
  }

  const populated = await PlacementDrive.findById(drive._id)
    .populate('companyId', 'companyName logo industry location')
    .populate('assignedRecruiterIds', 'fullName email');

  return sendResponse(res, 200, 'Placement drive updated successfully.', { drive: populated });
});

const deleteDrive = asyncHandler(async (req, res) => {
  const drive = await PlacementDrive.findById(req.params.id);
  if (!drive) {
    throw new ApiError(404, 'Placement drive not found.');
  }

  if (req.user.role === 'recruiter') {
    const authorized = await isRecruiterAuthorizedForDrive(req.user._id, drive);
    if (!authorized) {
      throw new ApiError(403, 'You are not authorized to delete this placement drive.');
    }
  }

  const appCount = await Application.countDocuments({ driveId: drive._id });
  if (appCount > 0) {
    drive.status = 'Archived';
    await drive.save();
    return sendResponse(
      res,
      200,
      'Placement drive has existing applications and has been archived.',
      { archived: true, deleted: false, drive }
    );
  }

  await PlacementDrive.findByIdAndDelete(drive._id);
  return sendResponse(res, 200, 'Placement drive deleted permanently.', {
    archived: false,
    deleted: true,
  });
});

module.exports = {
  getDrives,
  getDriveById,
  checkDriveEligibility,
  createDrive,
  updateDrive,
  deleteDrive,
  isRecruiterAuthorizedForDrive,
};
