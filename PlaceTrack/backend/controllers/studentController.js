const mongoose = require('mongoose');
const { Readable } = require('stream');
const User = require('../models/User');
const Student = require('../models/Student');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const Notification = require('../models/Notification');
const Company = require('../models/Company');
const { getResumeBucket } = require('../config/db');
const { checkStudentEligibility } = require('../services/eligibilityService');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');

const getProfile = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  return sendResponse(res, 200, 'Student profile fetched.', {
    user: {
      _id: req.user._id,
      fullName: req.user.fullName,
      email: req.user.email,
      role: req.user.role,
      theme: req.user.theme,
    },
    student: {
      ...student.toObject(),
      profileCompletion: student.getProfileCompletion(req.user.fullName),
    },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  // Roll number is protected institutional data and cannot be modified by the student
  const {
    fullName,
    phone,
    course,
    department,
    institute,
    cgpa,
    graduationYear,
    activeBacklogs,
    skills,
    address,
    githubUrl,
    linkedinUrl,
    profilePicture,
    theme,
  } = req.body;

  if (fullName !== undefined) {
    req.user.fullName = String(fullName).trim();
  }
  if (theme !== undefined && ['light', 'dark'].includes(theme)) {
    req.user.theme = theme;
  }
  await req.user.save();

  if (phone !== undefined) student.phone = String(phone).trim();
  if (course !== undefined) student.course = String(course).trim();
  if (department !== undefined) student.department = String(department).trim();
  if (institute !== undefined) student.institute = String(institute).trim();
  if (cgpa !== undefined && cgpa !== '') student.cgpa = Number(cgpa);
  if (graduationYear !== undefined && graduationYear !== '') student.graduationYear = Number(graduationYear);
  if (activeBacklogs !== undefined && activeBacklogs !== '') student.activeBacklogs = Number(activeBacklogs);
  if (Array.isArray(skills)) {
    student.skills = [...new Set(skills.map((s) => String(s).trim()).filter(Boolean))];
  }
  if (address !== undefined) student.address = String(address).trim();
  if (githubUrl !== undefined) student.githubUrl = String(githubUrl).trim();
  if (linkedinUrl !== undefined) student.linkedinUrl = String(linkedinUrl).trim();
  if (profilePicture !== undefined) {
    if (profilePicture && !profilePicture.startsWith('data:image/')) {
      throw new ApiError(400, 'Invalid profile picture format.');
    }
    if (profilePicture && profilePicture.length > 750000) {
      throw new ApiError(400, 'Profile picture size is too large. Please upload an image under 500 KB.');
    }
    student.profilePicture = profilePicture;
  }

  await student.save();

  return sendResponse(res, 200, 'Profile updated successfully.', {
    user: {
      _id: req.user._id,
      fullName: req.user.fullName,
      email: req.user.email,
      role: req.user.role,
      theme: req.user.theme,
    },
    student: {
      ...student.toObject(),
      profileCompletion: student.getProfileCompletion(req.user.fullName),
    },
  });
});

const uploadResume = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const bucket = getResumeBucket();

  // Delete previous resume from GridFS if replacing
  if (student.resumeFileId) {
    try {
      await bucket.delete(new mongoose.Types.ObjectId(student.resumeFileId));
    } catch (err) {
      // Ignore missing old file error during replacement
    }
  }

  const safeName = (req.file.originalname || 'resume.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');

  const fileId = await new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(safeName, {
      contentType: 'application/pdf',
      metadata: {
        studentId: student._id.toString(),
        userId: req.user._id.toString(),
        originalName: req.file.originalname,
      },
    });
    const readable = Readable.from(req.file.buffer);
    readable.pipe(uploadStream);
    uploadStream.on('finish', () => resolve(uploadStream.id));
    uploadStream.on('error', reject);
  });

  student.resumeFileId = fileId;
  student.resumeFileName = safeName;
  student.resumeFileSize = req.file.size;
  student.resumeUploadedAt = new Date();
  await student.save();

  return sendResponse(res, 200, 'Resume uploaded successfully.', {
    student: {
      ...student.toObject(),
      profileCompletion: student.getProfileCompletion(req.user.fullName),
    },
  });
});

const getResume = asyncHandler(async (req, res) => {
  let student;

  if (req.params.studentId) {
    if (!['admin', 'recruiter'].includes(req.user.role)) {
      throw new ApiError(403, 'You are not authorized to access another student resume.');
    }
    student = await Student.findById(req.params.studentId);
    if (!student) {
      throw new ApiError(404, 'Student not found.');
    }

    if (req.user.role === 'recruiter') {
      const recruiterCompanies = await Company.find({ recruiterIds: req.user._id }).select('_id');
      const companyIds = recruiterCompanies.map((c) => c._id);
      const recruiterDrives = await PlacementDrive.find({
        $or: [{ assignedRecruiterIds: req.user._id }, { companyId: { $in: companyIds } }],
      }).select('_id');
      const driveIds = recruiterDrives.map((d) => d._id);

      const hasAppliedToRecruiterDrive = await Application.exists({
        studentId: student._id,
        driveId: { $in: driveIds },
      });
      if (!hasAppliedToRecruiterDrive) {
        throw new ApiError(403, 'You can only view resumes of students who applied to your drives.');
      }
    }
  } else {
    student = await Student.findOne({ userId: req.user._id });
  }

  if (!student || !student.resumeFileId) {
    throw new ApiError(404, 'No resume uploaded yet.');
  }

  const bucket = getResumeBucket();
  const fileId = new mongoose.Types.ObjectId(student.resumeFileId);
  const files = await bucket.find({ _id: fileId }).toArray();
  if (!files || files.length === 0) {
    throw new ApiError(404, 'Resume file not found in storage.');
  }

  const downloadMode = req.query.download === '1' || req.query.download === 'true';
  const disposition = downloadMode ? 'attachment' : 'inline';

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${disposition}; filename="${student.resumeFileName || 'resume.pdf'}"`
  );

  const downloadStream = bucket.openDownloadStream(fileId);
  downloadStream.on('error', () => {
    if (!res.headersSent) {
      res.status(404).json({ success: false, message: 'Failed to stream resume.' });
    }
  });
  downloadStream.pipe(res);
});

const deleteResume = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }
  if (!student.resumeFileId) {
    throw new ApiError(404, 'No resume to delete.');
  }

  const bucket = getResumeBucket();
  try {
    await bucket.delete(new mongoose.Types.ObjectId(student.resumeFileId));
  } catch (err) {
    // Ignore if already absent in GridFS
  }

  student.resumeFileId = null;
  student.resumeFileName = '';
  student.resumeFileSize = 0;
  student.resumeUploadedAt = null;
  await student.save();

  return sendResponse(res, 200, 'Resume deleted successfully.', {
    student: {
      ...student.toObject(),
      profileCompletion: student.getProfileCompletion(req.user.fullName),
    },
  });
});

const getDashboard = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const [activeDrives, applications, notifications, unreadCount] = await Promise.all([
    PlacementDrive.find({ status: 'Active' })
      .populate('companyId', 'companyName logo location industry')
      .sort({ applicationDeadline: 1 }),
    Application.find({ studentId: student._id })
      .populate({
        path: 'driveId',
        populate: { path: 'companyId', select: 'companyName logo location' },
      })
      .sort({ appliedAt: -1 }),
    Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(5),
    Notification.countDocuments({ userId: req.user._id, isRead: false }),
  ]);

  const appliedMap = new Map();
  applications.forEach((app) => {
    if (app.driveId) {
      appliedMap.set(app.driveId._id.toString(), app);
    }
  });

  const now = new Date();
  let eligibleDrivesCount = 0;
  const upcomingDrives = [];

  for (const drive of activeDrives) {
    const eligibility = checkStudentEligibility(student, drive, now);
    if (eligibility.eligible) eligibleDrivesCount += 1;
    const existingApp = appliedMap.get(drive._id.toString());
    upcomingDrives.push({
      ...drive.toObject(),
      eligibility,
      hasApplied: Boolean(existingApp),
      applicationStatus: existingApp ? existingApp.status : null,
    });
  }

  const selectedApps = applications.filter((a) => a.status === 'Selected');
  const shortlistedApps = applications.filter((a) =>
    ['Shortlisted', 'Assessment', 'Interview'].includes(a.status)
  );
  const pendingApps = applications.filter((a) => a.status === 'Applied');
  const rejectedApps = applications.filter((a) => a.status === 'Rejected');

  const appIds = applications.map((a) => a._id);
  const upcomingInterviews = await Interview.find({
    applicationId: { $in: appIds },
    status: { $in: ['Scheduled', 'Rescheduled'] },
  })
    .populate({
      path: 'applicationId',
      populate: {
        path: 'driveId',
        select: 'jobTitle companyId',
        populate: { path: 'companyId', select: 'companyName' },
      },
    })
    .sort({ interviewDate: 1 })
    .limit(5);

  const highestSelectedOffer = selectedApps.reduce((best, app) => {
    const pkg = app.driveId?.salaryPackage || 0;
    if (!best || pkg > best.salaryPackage) {
      return {
        companyName: app.driveId?.companyId?.companyName || '',
        salaryPackage: pkg,
      };
    }
    return best;
  }, null);

  return sendResponse(res, 200, 'Student dashboard fetched.', {
    student: {
      ...student.toObject(),
      profileCompletion: student.getProfileCompletion(req.user.fullName),
    },
    stats: {
      availableDrives: activeDrives.length,
      eligibleDrives: eligibleDrivesCount,
      appliedDrives: applications.length,
      pendingCount: pendingApps.length,
      shortlistedCount: shortlistedApps.length,
      selectedCount: selectedApps.length,
      rejectedCount: rejectedApps.length,
      highestSelectedOffer,
    },
    statusDistribution: [
      { name: 'Selected', value: selectedApps.length, color: '#15803D' },
      { name: 'Shortlisted', value: shortlistedApps.length, color: '#1D4ED8' },
      { name: 'Pending', value: pendingApps.length, color: '#C2410C' },
      { name: 'Rejected', value: rejectedApps.length, color: '#B91C1C' },
    ],
    upcomingDrives: upcomingDrives.slice(0, 5),
    upcomingInterviews,
    recentNotifications: notifications,
    unreadNotificationsCount: unreadCount,
  });
});

module.exports = {
  getProfile,
  updateProfile,
  uploadResume,
  getResume,
  deleteResume,
  getDashboard,
};
