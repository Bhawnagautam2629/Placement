const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

function handleValidation(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((e) => e.msg);
    return next(new ApiError(400, errors[0], errors));
  }
  next();
}

module.exports = { handleValidation };
