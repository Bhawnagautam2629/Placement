const crypto = require('crypto');
const ApiError = require('../utils/ApiError');
const { config } = require('../config/env');

function generateCsrfToken() {
  return crypto.randomBytes(24).toString('hex');
}

function getCookieOptions(httpOnly = true, maxAgeMs = 7 * 24 * 60 * 60 * 1000) {
  const isProd = config.isProduction || process.env.NODE_ENV === 'production';
  return {
    httpOnly,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: maxAgeMs,
    path: '/',
  };
}

function issueCsrfCookie(res, existingToken = null) {
  const token = existingToken || generateCsrfToken();
  // Non-HttpOnly in dev so same-origin JS can read it; also returned in JSON for cross-origin Vercel->Render
  res.cookie('pt_csrf', token, getCookieOptions(false));
  return token;
}

const CSRF_EXEMPT_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/logout',
]);

function csrfProtection(req, res, next) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }
  if (CSRF_EXEMPT_PATHS.has(req.path)) {
    return next();
  }
  // Enforce CSRF check whenever cookie-based auth session is used
  if (req.cookies?.pt_token) {
    const cookieToken = req.cookies?.pt_csrf;
    const headerToken = req.headers['x-csrf-token'];
    if (!cookieToken || !headerToken || cookieToken !== headerToken) {
      return next(new ApiError(403, 'Invalid or missing CSRF token.'));
    }
  }
  next();
}

module.exports = {
  generateCsrfToken,
  getCookieOptions,
  issueCsrfCookie,
  csrfProtection,
};
