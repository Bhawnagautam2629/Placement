const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['Applied', 'Shortlisted', 'Assessment', 'Interview', 'Selected', 'Rejected'],
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    remark: {
      type: String,
      trim: true,
      default: '',
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    driveId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PlacementDrive',
      required: true,
    },
    status: {
      type: String,
      enum: ['Applied', 'Shortlisted', 'Assessment', 'Interview', 'Selected', 'Rejected'],
      default: 'Applied',
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Prevent duplicate applications per student per placement drive
applicationSchema.index({ studentId: 1, driveId: 1 }, { unique: true });
applicationSchema.index({ driveId: 1, status: 1 });
applicationSchema.index({ studentId: 1, createdAt: -1 });

module.exports = mongoose.model('Application', applicationSchema);
