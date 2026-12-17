const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Student = require('../models/Student');
const Company = require('../models/Company');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');
const { config } = require('../config/env');
const { getCookieOptions, issueCsrfCookie } = require('../middleware/csrfMiddleware');

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    config.jwtSecret || process.env.JWT_SECRET,
    { expiresIn: config.jwtExpiresIn || process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function setAuthCookies(res, token) {
  res.cookie('pt_token', token, getCookieOptions(true));
  return issueCsrfCookie(res);
}

function sanitizeUser(user) {
  return {
    _id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    theme: user.theme || 'light',
    createdAt: user.createdAt,
  };
}

const register = asyncHandler(async (req, res) => {
  const { fullName, email, rollNumber, password, course, department, graduationYear } = req.body;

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

  // Public registration strictly creates 'student' accounts only
  const user = await User.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'student',
    isActive: true,
    theme: 'light',
  });

  let student;
  try {
    student = await Student.create({
      userId: user._id,
      rollNumber: normalizedRoll,
      course: course ? course.trim() : '',
      department: department ? department.trim() : '',
      graduationYear: graduationYear ? Number(graduationYear) : null,
    });
  } catch (err) {
    await User.findByIdAndDelete(user._id);
    throw err;
  }

  const token = signToken(user);
  const csrfToken = setAuthCookies(res, token);

  return sendResponse(res, 201, 'Student registration successful.', {
    user: sanitizeUser(user),
    student: {
      ...student.toObject(),
      profileCompletion: student.getProfileCompletion(user.fullName),
    },
    csrfToken,
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password, role } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact the Placement Cell.');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (role && user.role !== role) {
    const label = user.role.charAt(0).toUpperCase() + user.role.slice(1);
    throw new ApiError(
      403,
      `This account is registered under the ${label} role. Please switch to the ${label} tab to sign in.`
    );
  }

  let student = null;
  let companies = [];
  if (user.role === 'student') {
    const st = await Student.findOne({ userId: user._id });
    if (st) {
      student = {
        ...st.toObject(),
        profileCompletion: st.getProfileCompletion(user.fullName),
      };
    }
  } else if (user.role === 'recruiter') {
    companies = await Company.find({ recruiterIds: user._id, isArchived: false }).select(
      'companyName industry location'
    );
  }

  const token = signToken(user);
  const csrfToken = setAuthCookies(res, token);

  return sendResponse(res, 200, 'Signed in successfully.', {
    user: sanitizeUser(user),
    student,
    companies,
    csrfToken,
  });
});

const logout = asyncHandler(async (req, res) => {
  const isProd = config.isProduction || process.env.NODE_ENV === 'production';
  const clearOpts = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };
  res.clearCookie('pt_token', clearOpts);
  res.clearCookie('pt_csrf', { ...clearOpts, httpOnly: false });
  return sendResponse(res, 200, 'Logged out successfully.');
});

const getMe = asyncHandler(async (req, res) => {
  const user = req.user;
  let student = null;
  let companies = [];

  if (user.role === 'student') {
    const st = await Student.findOne({ userId: user._id });
    if (st) {
      student = {
        ...st.toObject(),
        profileCompletion: st.getProfileCompletion(user.fullName),
      };
    }
  } else if (user.role === 'recruiter') {
    companies = await Company.find({ recruiterIds: user._id, isArchived: false }).select(
      'companyName industry location website contactEmail'
    );
  }

  const csrfToken = issueCsrfCookie(res, req.cookies?.pt_csrf);

  return sendResponse(res, 200, 'Authenticated session active.', {
    user: sanitizeUser(user),
    student,
    companies,
    csrfToken,
  });
});

const getCsrf = asyncHandler(async (req, res) => {
  const csrfToken = issueCsrfCookie(res, req.cookies?.pt_csrf);
  return sendResponse(res, 200, 'CSRF token issued.', { csrfToken });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must be different from your current password.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();

  return sendResponse(res, 200, 'Password updated successfully.');
});

const updatePreferences = asyncHandler(async (req, res) => {
  const { theme } = req.body;
  if (!['light', 'dark'].includes(theme)) {
    throw new ApiError(400, 'Invalid theme preference.');
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { theme },
    { new: true, runValidators: true }
  ).select('-passwordHash');

  return sendResponse(res, 200, 'Preferences saved.', { user: sanitizeUser(user) });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  getCsrf,
  changePassword,
  updatePreferences,
};
