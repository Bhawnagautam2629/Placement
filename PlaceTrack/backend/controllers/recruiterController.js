const Company = require('../models/Company');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');

async function getRecruiterScope(userId) {
  const companies = await Company.find({ recruiterIds: userId, isArchived: false });
  const companyIds = companies.map((c) => c._id);
  const drives = await PlacementDrive.find({
    $or: [{ assignedRecruiterIds: userId }, { companyId: { $in: companyIds } }],
    status: { $ne: 'Archived' },
  })
    .populate('companyId', 'companyName logo industry location website')
    .sort({ createdAt: -1 });
  const driveIds = drives.map((d) => d._id);
  return { companies, drives, driveIds };
}

const getDashboard = asyncHandler(async (req, res) => {
  const { companies, drives, driveIds } = await getRecruiterScope(req.user._id);

  const applications = await Application.find({ driveId: { $in: driveIds } })
    .populate({
      path: 'studentId',
      populate: { path: 'userId', select: 'fullName email' },
    })
    .populate({
      path: 'driveId',
      populate: { path: 'companyId', select: 'companyName' },
    })
    .sort({ appliedAt: -1 });

  const appIds = applications.map((a) => a._id);
  const interviews = await Interview.find({
    applicationId: { $in: appIds },
    status: { $in: ['Scheduled', 'Rescheduled'] },
  })
    .populate({
      path: 'applicationId',
      populate: [
        { path: 'studentId', populate: { path: 'userId', select: 'fullName' } },
        { path: 'driveId', select: 'jobTitle' },
      ],
    })
    .sort({ interviewDate: 1 });

  const activeOpenings = drives.filter((d) => d.status === 'Active').length;
  const shortlistedCandidates = applications.filter((a) =>
    ['Shortlisted', 'Assessment', 'Interview'].includes(a.status)
  ).length;
  const selectedCandidates = applications.filter((a) => a.status === 'Selected').length;

  return sendResponse(res, 200, 'Recruiter dashboard loaded.', {
    companies,
    metrics: {
      activeOpenings,
      totalDrives: drives.length,
      totalApplicants: applications.length,
      shortlistedCandidates,
      scheduledInterviews: interviews.length,
      selectedCandidates,
    },
    drives: drives.slice(0, 6),
    recentApplications: applications.slice(0, 8),
    upcomingInterviews: interviews.slice(0, 6),
  });
});

const getRecruiterDrives = asyncHandler(async (req, res) => {
  const { drives } = await getRecruiterScope(req.user._id);
  const counts = await Application.aggregate([
    { $match: { driveId: { $in: drives.map((d) => d._id) } } },
    { $group: { _id: '$driveId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
  const enriched = drives.map((d) => ({
    ...d.toObject(),
    applicantCount: countMap.get(d._id.toString()) || 0,
  }));

  return sendResponse(res, 200, 'Recruiter drives fetched.', { drives: enriched });
});

const getRecruiterApplications = asyncHandler(async (req, res) => {
  const { driveId, status, q } = req.query;
  const { driveIds } = await getRecruiterScope(req.user._id);

  const filter = {
    driveId: driveId && driveIds.some((id) => id.toString() === driveId)
      ? driveId
      : { $in: driveIds },
  };
  if (status && status !== 'All') filter.status = status;

  let applications = await Application.find(filter)
    .populate({
      path: 'studentId',
      populate: { path: 'userId', select: 'fullName email isActive' },
    })
    .populate({
      path: 'driveId',
      populate: { path: 'companyId', select: 'companyName' },
    })
    .sort({ appliedAt: -1 });

  if (q && q.trim()) {
    const needle = q.trim().toLowerCase();
    applications = applications.filter(
      (a) =>
        (a.studentId?.userId?.fullName || '').toLowerCase().includes(needle) ||
        (a.studentId?.rollNumber || '').toLowerCase().includes(needle) ||
        (a.driveId?.jobTitle || '').toLowerCase().includes(needle)
    );
  }

  return sendResponse(res, 200, 'Recruiter applications fetched.', { applications });
});

module.exports = {
  getDashboard,
  getRecruiterDrives,
  getRecruiterApplications,
};
