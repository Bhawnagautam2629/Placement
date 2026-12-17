const Interview = require('../models/Interview');
const Application = require('../models/Application');
const Student = require('../models/Student');
const PlacementDrive = require('../models/PlacementDrive');
const Company = require('../models/Company');
const { createNotification } = require('../services/notificationService');
const { isRecruiterAuthorizedForDrive } = require('./driveController');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');

const getMyInterviews = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const apps = await Application.find({ studentId: student._id }).select('_id');
  const appIds = apps.map((a) => a._id);

  const interviews = await Interview.find({ applicationId: { $in: appIds } })
    .populate({
      path: 'applicationId',
      populate: {
        path: 'driveId',
        select: 'jobTitle salaryPackage jobLocation companyId',
        populate: { path: 'companyId', select: 'companyName logo' },
      },
    })
    .sort({ interviewDate: 1 });

  return sendResponse(res, 200, 'Interviews fetched.', { interviews });
});

const getInterviews = asyncHandler(async (req, res) => {
  let filter = {};

  if (req.user.role === 'recruiter') {
    const recruiterCompanies = await Company.find({ recruiterIds: req.user._id }).select('_id');
    const cIds = recruiterCompanies.map((c) => c._id);
    const drives = await PlacementDrive.find({
      $or: [{ assignedRecruiterIds: req.user._id }, { companyId: { $in: cIds } }],
    }).select('_id');
    const driveIds = drives.map((d) => d._id);
    const apps = await Application.find({ driveId: { $in: driveIds } }).select('_id');
    filter.applicationId = { $in: apps.map((a) => a._id) };
  }

  const interviews = await Interview.find(filter)
    .populate({
      path: 'applicationId',
      populate: [
        {
          path: 'studentId',
          populate: { path: 'userId', select: 'fullName email' },
        },
        {
          path: 'driveId',
          select: 'jobTitle salaryPackage companyId',
          populate: { path: 'companyId', select: 'companyName' },
        },
      ],
    })
    .sort({ interviewDate: 1 });

  return sendResponse(res, 200, 'Interviews fetched.', { interviews });
});

const scheduleInterview = asyncHandler(async (req, res) => {
  const {
    applicationId,
    roundName,
    interviewDate,
    interviewTime,
    interviewMode,
    venue,
    meetingLink,
    instructions,
  } = req.body;

  const application = await Application.findById(applicationId)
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
      throw new ApiError(403, 'You are not authorized to schedule interviews for this application.');
    }
  }

  if (application.status === 'Rejected') {
    throw new ApiError(400, 'Cannot schedule an interview for a rejected application.');
  }

  const interview = await Interview.create({
    applicationId: application._id,
    roundName: roundName.trim(),
    interviewDate: new Date(interviewDate),
    interviewTime: interviewTime.trim(),
    interviewMode: interviewMode || 'Online',
    venue: venue ? venue.trim() : '',
    meetingLink: meetingLink ? meetingLink.trim() : '',
    instructions: instructions ? instructions.trim() : '',
    status: 'Scheduled',
    result: 'Pending',
  });

  if (['Applied', 'Shortlisted', 'Assessment'].includes(application.status)) {
    application.status = 'Interview';
    application.statusHistory.push({
      status: 'Interview',
      changedBy: req.user._id,
      remark: `Interview scheduled: ${roundName.trim()}`,
      changedAt: new Date(),
    });
    await application.save();
  }

  const companyName = application.driveId?.companyId?.companyName || 'Company';
  await createNotification({
    userId: application.studentId?.userId?._id,
    title: `Interview Scheduled: ${companyName}`,
    message: `${roundName.trim()} scheduled on ${new Date(interviewDate).toDateString()} at ${interviewTime.trim()} (${interviewMode || 'Online'}).`,
    type: 'interview',
    relatedEntityId: interview._id,
  });

  const populated = await Interview.findById(interview._id).populate({
    path: 'applicationId',
    populate: [
      { path: 'studentId', populate: { path: 'userId', select: 'fullName email' } },
      { path: 'driveId', populate: { path: 'companyId', select: 'companyName' } },
    ],
  });

  return sendResponse(res, 201, 'Interview scheduled successfully.', { interview: populated });
});

const updateInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id).populate({
    path: 'applicationId',
    populate: [
      { path: 'studentId', populate: { path: 'userId', select: 'fullName email' } },
      { path: 'driveId', populate: { path: 'companyId', select: 'companyName' } },
    ],
  });

  if (!interview) {
    throw new ApiError(404, 'Interview not found.');
  }

  if (req.user.role === 'recruiter') {
    const authorized = await isRecruiterAuthorizedForDrive(
      req.user._id,
      interview.applicationId?.driveId
    );
    if (!authorized) {
      throw new ApiError(403, 'You are not authorized to update this interview.');
    }
  }

  const fields = [
    'roundName',
    'interviewTime',
    'interviewMode',
    'venue',
    'meetingLink',
    'instructions',
    'status',
    'result',
  ];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      interview[field] = req.body[field];
    }
  }
  if (req.body.interviewDate !== undefined) {
    interview.interviewDate = new Date(req.body.interviewDate);
  }

  await interview.save();

  const companyName = interview.applicationId?.driveId?.companyId?.companyName || 'Company';
  await createNotification({
    userId: interview.applicationId?.studentId?.userId?._id,
    title: `Interview Updated: ${companyName}`,
    message: `${interview.roundName} status: ${interview.status}${interview.result !== 'Pending' ? ` · Result: ${interview.result}` : ''}.`,
    type: 'interview',
    relatedEntityId: interview._id,
  });

  return sendResponse(res, 200, 'Interview updated successfully.', { interview });
});

const deleteInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id).populate({
    path: 'applicationId',
    populate: [
      { path: 'studentId', populate: { path: 'userId', select: 'fullName email' } },
      { path: 'driveId', populate: { path: 'companyId', select: 'companyName' } },
    ],
  });

  if (!interview) {
    throw new ApiError(404, 'Interview not found.');
  }

  if (req.user.role === 'recruiter') {
    const authorized = await isRecruiterAuthorizedForDrive(
      req.user._id,
      interview.applicationId?.driveId
    );
    if (!authorized) {
      throw new ApiError(403, 'You are not authorized to delete this interview.');
    }
  }

  await Interview.findByIdAndDelete(interview._id);
  return sendResponse(res, 200, 'Interview deleted successfully.');
});

module.exports = {
  getMyInterviews,
  getInterviews,
  scheduleInterview,
  updateInterview,
  deleteInterview,
};
