const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Student = require('../models/Student');
const Company = require('../models/Company');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');
const { escapeCsvCell } = require('../utils/sanitize');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildAnalyticsPayload({ students, companies, drives, applications }) {
  const totalStudents = students.length;
  const registeredCompanies = companies.filter((c) => !c.isArchived).length;
  const activeDrives = drives.filter((d) => d.status === 'Active').length;
  const totalApplications = applications.length;

  const shortlistedApps = applications.filter((a) =>
    ['Shortlisted', 'Assessment', 'Interview'].includes(a.status)
  );
  const selectedApps = applications.filter((a) => a.status === 'Selected');
  const rejectedApps = applications.filter((a) => a.status === 'Rejected');
  const pendingApps = applications.filter((a) => a.status === 'Applied');

  // Count each placed student only once for placement percentage
  const placedStudentIds = new Set(
    selectedApps.map((a) => (a.studentId?._id || a.studentId).toString())
  );
  const shortlistedStudentIds = new Set(
    shortlistedApps.map((a) => (a.studentId?._id || a.studentId).toString())
  );

  const placedStudents = placedStudentIds.size;
  const placementPercentage =
    totalStudents > 0 ? Number(((placedStudents / totalStudents) * 100).toFixed(1)) : 0;

  // Salary metrics computed strictly from Selected applications' drive salaryPackage (LPA)
  const selectedPackages = selectedApps
    .map((a) => Number(a.driveId?.salaryPackage))
    .filter((v) => !Number.isNaN(v) && v > 0);

  const averageSalaryPackage =
    selectedPackages.length > 0
      ? Number((selectedPackages.reduce((acc, v) => acc + v, 0) / selectedPackages.length).toFixed(2))
      : 0;
  const highestSalaryPackage =
    selectedPackages.length > 0 ? Math.max(...selectedPackages) : 0;

  // Monthly placement statistics (based on selection update date / updatedAt of Selected applications)
  const monthlyMap = new Map();
  selectedApps.forEach((app) => {
    const selectedHist = [...(app.statusHistory || [])]
      .reverse()
      .find((h) => h.status === 'Selected');
    const dt = new Date(selectedHist?.changedAt || app.updatedAt || app.createdAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const label = `${MONTH_NAMES[dt.getMonth()]} ${dt.getFullYear()}`;
    if (!monthlyMap.has(key)) {
      monthlyMap.set(key, { key, month: label, offers: 0 });
    }
    monthlyMap.get(key).offers += 1;
  });
  const monthlyPlacements = Array.from(monthlyMap.values()).sort((a, b) =>
    a.key.localeCompare(b.key)
  );

  // Course / Department-wise placement stats
  const courseMap = new Map();
  students.forEach((st) => {
    const courseName = st.course && st.course.trim() ? st.course.trim() : 'Unspecified';
    if (!courseMap.has(courseName)) {
      courseMap.set(courseName, { course: courseName, total: 0, placed: 0, percentage: 0 });
    }
    const entry = courseMap.get(courseName);
    entry.total += 1;
    if (placedStudentIds.has(st._id.toString())) {
      entry.placed += 1;
    }
  });
  const departmentStats = Array.from(courseMap.values()).map((d) => ({
    ...d,
    percentage: d.total > 0 ? Number(((d.placed / d.total) * 100).toFixed(1)) : 0,
  }));

  // Company-wise applications and selections
  const companyMap = new Map();
  applications.forEach((app) => {
    const comp = app.driveId?.companyId;
    if (!comp) return;
    const key = comp._id.toString();
    if (!companyMap.has(key)) {
      companyMap.set(key, {
        companyId: key,
        companyName: comp.companyName,
        applications: 0,
        shortlisted: 0,
        selected: 0,
        rejected: 0,
        packageLpa: app.driveId?.salaryPackage || 0,
      });
    }
    const row = companyMap.get(key);
    row.applications += 1;
    if (['Shortlisted', 'Assessment', 'Interview'].includes(app.status)) row.shortlisted += 1;
    if (app.status === 'Selected') row.selected += 1;
    if (app.status === 'Rejected') row.rejected += 1;
  });
  const companyStats = Array.from(companyMap.values()).sort(
    (a, b) => b.applications - a.applications
  );

  const statusDistribution = [
    { name: 'Applied', value: pendingApps.length, color: '#C2410C' },
    { name: 'Shortlisted', value: shortlistedApps.length, color: '#1D4ED8' },
    { name: 'Selected', value: selectedApps.length, color: '#15803D' },
    { name: 'Rejected', value: rejectedApps.length, color: '#B91C1C' },
  ];

  // Salary package brackets
  const salaryBrackets = [
    { range: '0–5 LPA', count: selectedPackages.filter((p) => p < 5).length },
    { range: '5–8 LPA', count: selectedPackages.filter((p) => p >= 5 && p < 8).length },
    { range: '8–12 LPA', count: selectedPackages.filter((p) => p >= 8 && p < 12).length },
    { range: '12+ LPA', count: selectedPackages.filter((p) => p >= 12).length },
  ];

  return {
    metrics: {
      totalStudents,
      registeredCompanies,
      activeDrives,
      totalApplications,
      shortlistedStudents: shortlistedStudentIds.size,
      placedStudents,
      totalOffers: selectedApps.length,
      rejectedApplications: rejectedApps.length,
      placementPercentage,
      averageSalaryPackage,
      highestSalaryPackage,
    },
    monthlyPlacements,
    departmentStats,
    companyStats,
    statusDistribution,
    salaryBrackets,
  };
}

const getDashboard = asyncHandler(async (req, res) => {
  const [students, companies, drives, applications] = await Promise.all([
    Student.find({}).populate('userId', 'fullName email isActive'),
    Company.find({}),
    PlacementDrive.find({}).populate('companyId', 'companyName').sort({ createdAt: -1 }),
    Application.find({})
      .populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'fullName email' },
      })
      .populate({
        path: 'driveId',
        populate: { path: 'companyId', select: 'companyName' },
      })
      .sort({ appliedAt: -1 }),
  ]);

  const analytics = buildAnalyticsPayload({ students, companies, drives, applications });

  const driveAppCounts = new Map();
  applications.forEach((a) => {
    const id = (a.driveId?._id || a.driveId)?.toString();
    if (id) driveAppCounts.set(id, (driveAppCounts.get(id) || 0) + 1);
  });

  const upcomingDrives = drives.slice(0, 5).map((d) => ({
    ...d.toObject(),
    applicantCount: driveAppCounts.get(d._id.toString()) || 0,
  }));

  return sendResponse(res, 200, 'Admin dashboard loaded.', {
    ...analytics,
    recentApplications: applications.slice(0, 8),
    upcomingDrives,
  });
});

const getStudents = asyncHandler(async (req, res) => {
  const { q, course, minCgpa, placementStatus } = req.query;

  const [students, applications] = await Promise.all([
    Student.find({}).populate('userId', 'fullName email isActive createdAt').sort({ createdAt: -1 }),
    Application.find({}).populate({
      path: 'driveId',
      select: 'jobTitle salaryPackage companyId',
      populate: { path: 'companyId', select: 'companyName' },
    }),
  ]);

  const appsByStudent = new Map();
  applications.forEach((app) => {
    const key = app.studentId.toString();
    if (!appsByStudent.has(key)) appsByStudent.set(key, []);
    appsByStudent.get(key).push(app);
  });

  let rows = students.map((st) => {
    const stApps = appsByStudent.get(st._id.toString()) || [];
    const selectedOffers = stApps.filter((a) => a.status === 'Selected');
    return {
      ...st.toObject(),
      profileCompletion: st.getProfileCompletion(st.userId?.fullName),
      applicationCount: stApps.length,
      isPlaced: selectedOffers.length > 0,
      selectedOffers: selectedOffers.map((o) => ({
        companyName: o.driveId?.companyId?.companyName || '',
        jobTitle: o.driveId?.jobTitle || '',
        salaryPackage: o.driveId?.salaryPackage || 0,
      })),
    };
  });

  if (q && q.trim()) {
    const needle = q.trim().toLowerCase();
    rows = rows.filter(
      (s) =>
        (s.userId?.fullName || '').toLowerCase().includes(needle) ||
        (s.rollNumber || '').toLowerCase().includes(needle) ||
        (s.userId?.email || '').toLowerCase().includes(needle)
    );
  }

  if (course && course !== 'All') {
    rows = rows.filter((s) => (s.course || '').toLowerCase() === course.toLowerCase());
  }

  if (minCgpa !== undefined && minCgpa !== '') {
    rows = rows.filter((s) => Number(s.cgpa || 0) >= Number(minCgpa));
  }

  if (placementStatus === 'placed') {
    rows = rows.filter((s) => s.isPlaced);
  } else if (placementStatus === 'unplaced') {
    rows = rows.filter((s) => !s.isPlaced);
  }

  return sendResponse(res, 200, 'Students fetched.', { students: rows });
});

const getStudentByIdAdmin = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id).populate(
    'userId',
    'fullName email isActive createdAt'
  );
  if (!student) {
    throw new ApiError(404, 'Student not found.');
  }

  const applications = await Application.find({ studentId: student._id })
    .populate({
      path: 'driveId',
      populate: { path: 'companyId', select: 'companyName location' },
    })
    .sort({ appliedAt: -1 });

  return sendResponse(res, 200, 'Student details fetched.', {
    student: {
      ...student.toObject(),
      profileCompletion: student.getProfileCompletion(student.userId?.fullName),
    },
    applications,
  });
});

const updateStudentByAdmin = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id).populate('userId');
  if (!student) {
    throw new ApiError(404, 'Student not found.');
  }

  const {
    fullName,
    course,
    department,
    cgpa,
    graduationYear,
    activeBacklogs,
    phone,
    isActive,
  } = req.body;

  if (student.userId) {
    if (fullName !== undefined) student.userId.fullName = String(fullName).trim();
    if (isActive !== undefined) student.userId.isActive = Boolean(isActive);
    await student.userId.save();
  }

  if (course !== undefined) student.course = String(course).trim();
  if (department !== undefined) student.department = String(department).trim();
  if (cgpa !== undefined && cgpa !== '') student.cgpa = Number(cgpa);
  if (graduationYear !== undefined && graduationYear !== '') student.graduationYear = Number(graduationYear);
  if (activeBacklogs !== undefined && activeBacklogs !== '') student.activeBacklogs = Number(activeBacklogs);
  if (phone !== undefined) student.phone = String(phone).trim();

  await student.save();

  const updated = await Student.findById(student._id).populate(
    'userId',
    'fullName email isActive createdAt'
  );

  return sendResponse(res, 200, 'Student record updated.', { student: updated });
});

const createStudentByAdmin = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    rollNumber,
    password,
    phone,
    course,
    department,
    institute,
    cgpa,
    graduationYear,
    activeBacklogs,
    skills,
    address,
  } = req.body;

  const normalizedEmail = String(email).trim().toLowerCase();
  const normalizedRoll = String(rollNumber).trim().toUpperCase();

  const existingEmail = await User.findOne({ email: normalizedEmail });
  if (existingEmail) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  const existingRoll = await Student.findOne({ rollNumber: normalizedRoll });
  if (existingRoll) {
    throw new ApiError(409, 'A student with this roll number is already registered.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    fullName: String(fullName).trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'student',
    isActive: true,
    theme: 'light',
  });

  let student;
  try {
    const parsedSkills = Array.isArray(skills)
      ? skills.map((s) => String(s).trim()).filter(Boolean)
      : typeof skills === 'string'
      ? skills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    student = await Student.create({
      userId: user._id,
      rollNumber: normalizedRoll,
      phone: phone ? String(phone).trim() : '',
      course: course ? String(course).trim() : '',
      department: department ? String(department).trim() : '',
      institute: institute ? String(institute).trim() : 'KIET Group of Institutions, Ghaziabad',
      cgpa: cgpa !== undefined && cgpa !== '' && cgpa !== null ? Number(cgpa) : null,
      graduationYear:
        graduationYear !== undefined && graduationYear !== '' && graduationYear !== null
          ? Number(graduationYear)
          : null,
      activeBacklogs:
        activeBacklogs !== undefined && activeBacklogs !== '' && activeBacklogs !== null
          ? Number(activeBacklogs)
          : 0,
      skills: [...new Set(parsedSkills)],
      address: address ? String(address).trim() : '',
    });
  } catch (err) {
    await User.findByIdAndDelete(user._id);
    throw err;
  }

  const populated = await Student.findById(student._id).populate(
    'userId',
    'fullName email isActive createdAt'
  );

  return sendResponse(res, 201, 'Student added successfully.', {
    student: {
      ...populated.toObject(),
      profileCompletion: populated.getProfileCompletion(user.fullName),
      applicationCount: 0,
      isPlaced: false,
      selectedOffers: [],
    },
  });
});

const getAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate, companyId, department } = req.query;

  let [students, companies, drives, applications] = await Promise.all([
    Student.find({}).populate('userId', 'fullName email isActive'),
    Company.find({}),
    PlacementDrive.find({}).populate('companyId', 'companyName'),
    Application.find({})
      .populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'fullName email' },
      })
      .populate({
        path: 'driveId',
        populate: { path: 'companyId', select: 'companyName' },
      }),
  ]);

  if (department && department !== 'All') {
    const depLower = department.toLowerCase();
    students = students.filter(
      (s) =>
        (s.course || '').toLowerCase() === depLower ||
        (s.department || '').toLowerCase() === depLower
    );
    const allowedStudentIds = new Set(students.map((s) => s._id.toString()));
    applications = applications.filter((a) =>
      allowedStudentIds.has((a.studentId?._id || a.studentId).toString())
    );
  }

  if (companyId && companyId !== 'All') {
    applications = applications.filter(
      (a) => a.driveId?.companyId?._id?.toString() === companyId
    );
    drives = drives.filter((d) => d.companyId?._id?.toString() === companyId);
  }

  if (startDate) {
    const start = new Date(startDate);
    applications = applications.filter((a) => new Date(a.appliedAt) >= start);
  }
  if (endDate) {
    const end = new Date(`${endDate}T23:59:59.999Z`);
    applications = applications.filter((a) => new Date(a.appliedAt) <= end);
  }

  const analytics = buildAnalyticsPayload({ students, companies, drives, applications });
  return sendResponse(res, 200, 'Placement analytics loaded.', analytics);
});

const exportReportCsv = asyncHandler(async (req, res) => {
  const { status, companyId, department } = req.query;

  let applications = await Application.find({})
    .populate({
      path: 'studentId',
      populate: { path: 'userId', select: 'fullName email' },
    })
    .populate({
      path: 'driveId',
      populate: { path: 'companyId', select: 'companyName industry location' },
    })
    .sort({ appliedAt: -1 });

  if (status && status !== 'All') {
    applications = applications.filter((a) => a.status === status);
  }
  if (companyId && companyId !== 'All') {
    applications = applications.filter(
      (a) => a.driveId?.companyId?._id?.toString() === companyId
    );
  }
  if (department && department !== 'All') {
    const depLower = department.toLowerCase();
    applications = applications.filter(
      (a) =>
        (a.studentId?.course || '').toLowerCase() === depLower ||
        (a.studentId?.department || '').toLowerCase() === depLower
    );
  }

  const headers = [
    'Roll Number',
    'Student Name',
    'Email',
    'Course',
    'Department',
    'CGPA',
    'Graduation Year',
    'Company',
    'Job Role',
    'Package (LPA)',
    'Application Status',
    'Applied Date',
    'Remarks',
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];

  applications.forEach((app) => {
    const row = [
      app.studentId?.rollNumber || '',
      app.studentId?.userId?.fullName || '',
      app.studentId?.userId?.email || '',
      app.studentId?.course || '',
      app.studentId?.department || '',
      app.studentId?.cgpa ?? '',
      app.studentId?.graduationYear ?? '',
      app.driveId?.companyId?.companyName || '',
      app.driveId?.jobTitle || '',
      app.driveId?.salaryPackage ?? '',
      app.status,
      app.appliedAt ? new Date(app.appliedAt).toISOString().split('T')[0] : '',
      app.remarks || '',
    ];
    lines.push(row.map(escapeCsvCell).join(','));
  });

  const csvContent = lines.join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="placetrack_placement_report.csv"');
  return res.status(200).send(csvContent);
});

const getRecruiters = asyncHandler(async (req, res) => {
  const recruiters = await User.find({ role: 'recruiter' })
    .select('-passwordHash')
    .sort({ createdAt: -1 });
  return sendResponse(res, 200, 'Recruiters fetched.', { recruiters });
});

const createRecruiter = asyncHandler(async (req, res) => {
  const { fullName, email, password, companyId } = req.body;
  if (!fullName || !email || !password || password.length < 8) {
    throw new ApiError(400, 'Full name, valid email, and password (min 8 chars) are required.');
  }

  const emailLower = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: emailLower });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const recruiter = await User.create({
    fullName: fullName.trim(),
    email: emailLower,
    passwordHash,
    role: 'recruiter',
    isActive: true,
  });

  if (companyId) {
    await Company.findByIdAndUpdate(companyId, {
      $addToSet: { recruiterIds: recruiter._id },
    });
  }

  return sendResponse(res, 201, 'Recruiter account created.', {
    recruiter: {
      _id: recruiter._id,
      fullName: recruiter.fullName,
      email: recruiter.email,
      role: recruiter.role,
      isActive: recruiter.isActive,
    },
  });
});

module.exports = {
  getDashboard,
  getStudents,
  getStudentByIdAdmin,
  createStudentByAdmin,
  updateStudentByAdmin,
  getAnalytics,
  exportReportCsv,
  getRecruiters,
  createRecruiter,
};
