const Application = require('../models/Application');
const PlacementDrive = require('../models/PlacementDrive');
const Student = require('../models/Student');
const Interview = require('../models/Interview');
const Company = require('../models/Company');
const { checkStudentEligibility } = require('../services/eligibilityService');
const { canTransitionStatus } = require('../services/applicationService');
const { createNotification } = require('../services/notificationService');
const { isRecruiterAuthorizedForDrive } = require('./driveController');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');

const applyToDrive = asyncHandler(async (req, res) => {
  const { driveId } = req.body;

  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const drive = await PlacementDrive.findById(driveId).populate('companyId', 'companyName');
  if (!drive) {
    throw new ApiError(404, 'Placement drive not found.');
  }

  const eligibility = checkStudentEligibility(student, drive);
  if (!eligibility.eligible) {
    throw new ApiError(400, eligibility.primaryReason || 'You are not eligible for this drive.', eligibility.reasons);
  }

  const existing = await Application.findOne({ studentId: student._id, driveId: drive._id });
  if (existing) {
    throw new ApiError(409, 'You have already applied to this placement drive.');
  }

  const application = await Application.create({
    studentId: student._id,
    driveId: drive._id,
    status: 'Applied',
    statusHistory: [
      {
        status: 'Applied',
        changedBy: req.user._id,
        remark: 'Application submitted by student',
        changedAt: new Date(),
      },
    ],
    appliedAt: new Date(),
  });

  await createNotification({
    userId: req.user._id,
    title: `Application Submitted: ${drive.companyId?.companyName || 'Company'}`,
    message: `Your application for ${drive.jobTitle} at ${drive.companyId?.companyName || 'the company'} has been submitted.`,
    type: 'application',
    relatedEntityId: application._id,
  });

  const populated = await Application.findById(application._id).populate({
    path: 'driveId',
    populate: { path: 'companyId', select: 'companyName logo location' },
  });

  return sendResponse(res, 201, 'Application submitted successfully.', { application: populated });
});

const getMyApplications = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const applications = await Application.find({ studentId: student._id })
    .populate({
      path: 'driveId',
      populate: { path: 'companyId', select: 'companyName logo location industry' },
    })
    .sort({ appliedAt: -1 });

  const appIds = applications.map((a) => a._id);
  const interviews = await Interview.find({ applicationId: { $in: appIds } }).sort({
    interviewDate: 1,
  });

  const interviewMap = new Map();
  interviews.forEach((iv) => {
    const key = iv.applicationId.toString();
    if (!interviewMap.has(key)) interviewMap.set(key, []);
    interviewMap.get(key).push(iv);
  });

  const enriched = applications.map((app) => ({
    ...app.toObject(),
    interviews: interviewMap.get(app._id.toString()) || [],
  }));

  return sendResponse(res, 200, 'Applications fetched.', { applications: enriched });
});

const getApplicationById = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id)
    .populate({
      path: 'studentId',
      populate: { path: 'userId', select: 'fullName email' },
    })
    .populate({
      path: 'driveId',
      populate: { path: 'companyId', select: 'companyName logo location industry' },
    })
    .populate('statusHistory.changedBy', 'fullName role');

  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  if (req.user.role === 'student') {
    if (application.studentId?.userId?._id.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'You do not have access to this application.');
    }
  } else if (req.user.role === 'recruiter') {
    const authorized = await isRecruiterAuthorizedForDrive(req.user._id, application.driveId);
    if (!authorized) {
      throw new ApiError(403, 'You do not have access to this application.');
    }
  }

  const interviews = await Interview.find({ applicationId: application._id }).sort({
    interviewDate: 1,
  });

  return sendResponse(res, 200, 'Application details fetched.', {
    application,
    interviews,
  });
});

const getAllApplications = asyncHandler(async (req, res) => {
  const { companyId, driveId, status, q } = req.query;

  const filter = {};
  if (status && status !== 'All') {
    filter.status = status;
  }

  if (req.user.role === 'recruiter') {
    const recruiterCompanies = await Company.find({ recruiterIds: req.user._id }).select('_id');
    const cIds = recruiterCompanies.map((c) => c._id);
    const recruiterDrives = await PlacementDrive.find({
      $or: [{ assignedRecruiterIds: req.user._id }, { companyId: { $in: cIds } }],
    }).select('_id');
    const allowedDriveIds = recruiterDrives.map((d) => d._id);

    if (driveId) {
      if (!allowedDriveIds.some((id) => id.toString() === driveId)) {
        throw new ApiError(403, 'You are not authorized to view applications for this drive.');
      }
      filter.driveId = driveId;
    } else {
      filter.driveId = { $in: allowedDriveIds };
    }
  } else if (driveId) {
    filter.driveId = driveId;
  }

  let applications = await Application.find(filter)
    .populate({
      path: 'studentId',
      populate: { path: 'userId', select: 'fullName email isActive' },
    })
    .populate({
      path: 'driveId',
      populate: { path: 'companyId', select: 'companyName logo location' },
    })
    .sort({ appliedAt: -1 });

  if (companyId) {
    applications = applications.filter(
      (a) => a.driveId?.companyId?._id?.toString() === companyId
    );
  }

  if (q && q.trim()) {
    const needle = q.trim().toLowerCase();
    applications = applications.filter(
      (a) =>
        (a.studentId?.userId?.fullName || '').toLowerCase().includes(needle) ||
        (a.studentId?.rollNumber || '').toLowerCase().includes(needle) ||
        (a.driveId?.companyId?.companyName || '').toLowerCase().includes(needle) ||
        (a.driveId?.jobTitle || '').toLowerCase().includes(needle)
    );
  }

  return sendResponse(res, 200, 'Applications fetched.', { applications });
});

const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, remarks } = req.body;

  const application = await Application.findById(req.params.id)
    .populate({
      path: 'studentId',
      populate: { path: 'userId', select: 'fullName email' },
    })
    .populate({
      path: 'driveId',
      populate: { path: 'companyId', select: 'companyName' },
    });

  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  if (req.user.role === 'recruiter') {
    const authorized = await isRecruiterAuthorizedForDrive(req.user._id, application.driveId);
    if (!authorized) {
      throw new ApiError(403, 'You are not authorized to update this application.');
    }
  }

  if (!canTransitionStatus(application.status, status)) {
    throw new ApiError(
      400,
      `Invalid status transition from ${application.status} to ${status}.`
    );
  }

  const statusChanged = application.status !== status;
  application.status = status;
  if (remarks !== undefined) {
    application.remarks = remarks;
  }

  if (statusChanged || (remarks !== undefined && remarks.trim() !== '')) {
    application.statusHistory.push({
      status,
      changedBy: req.user._id,
      remark: remarks || `Status updated to ${status}`,
      changedAt: new Date(),
    });
  }

  await application.save();

  const companyName = application.driveId?.companyId?.companyName || 'Company';
  const jobTitle = application.driveId?.jobTitle || 'Role';
  let notifType = 'application';
  if (status === 'Shortlisted' || status === 'Assessment') notifType = 'shortlist';
  if (status === 'Interview') notifType = 'interview';
  if (status === 'Selected' || status === 'Rejected') notifType = 'result';

  let message = `Your application for ${companyName} (${jobTitle}) is now ${status}.`;
  if (status === 'Selected') {
    message = `Congratulations! You have been selected for ${companyName} — ${jobTitle} (${application.driveId?.salaryPackage} LPA).`;
  } else if (status === 'Rejected') {
    message = `Update for ${companyName} (${jobTitle}): your application was not moved forward.${remarks ? ` Remarks: ${remarks}` : ''}`;
  } else if (remarks) {
    message += ` Remarks: ${remarks}`;
  }

  await createNotification({
    userId: application.studentId?.userId?._id,
    title: `Application ${status}: ${companyName}`,
    message,
    type: notifType,
    relatedEntityId: application._id,
  });

  return sendResponse(res, 200, `Application status updated to ${status}.`, { application });
});

module.exports = {
  applyToDrive,
  getMyApplications,
  getApplicationById,
  getAllApplications,
  updateApplicationStatus,
};
