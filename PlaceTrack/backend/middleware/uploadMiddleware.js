const multer = require('multer');
const path = require('path');
const ApiError = require('../utils/ApiError');

const MAX_RESUME_SIZE = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

const pdfUpload = multer({
  storage,
  limits: {
    fileSize: MAX_RESUME_SIZE,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = ext === '.pdf';
    if (!isPdfMime || !isPdfExt) {
      return cb(new ApiError(400, 'Only PDF files (.pdf) are allowed for resume upload.'));
    }
    cb(null, true);
  },
});

function verifyPdfBuffer(req, res, next) {
  if (!req.file) {
    return next(new ApiError(400, 'Please select a PDF file to upload.'));
  }
  const header = req.file.buffer.subarray(0, 5).toString('utf8');
  if (header !== '%PDF-') {
    return next(new ApiError(400, 'Invalid PDF file content. File signature must be a valid PDF.'));
  }
  next();
}

module.exports = { pdfUpload, verifyPdfBuffer, MAX_RESUME_SIZE };
