const mongoose = require('mongoose');

const placementDriveSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company is required'],
    },
    jobTitle: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: [150, 'Job title cannot exceed 150 characters'],
    },
    jobDescription: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    salaryPackage: {
      type: Number,
      required: [true, 'Salary package (LPA) is required'],
      min: [0, 'Salary package cannot be negative'],
    },
    jobLocation: {
      type: String,
      required: [true, 'Job location is required'],
      trim: true,
    },
    employmentType: {
      type: String,
      enum: ['Full-Time', 'Internship', 'PPO', 'Contract'],
      default: 'Full-Time',
    },
    eligibleCourses: {
      type: [String],
      required: [true, 'At least one eligible course is required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one eligible course must be selected',
      },
    },
    minimumCGPA: {
      type: Number,
      required: [true, 'Minimum CGPA is required'],
      min: [0, 'Minimum CGPA cannot be negative'],
      max: [10, 'Minimum CGPA cannot exceed 10'],
      default: 0,
    },
    maximumBacklogs: {
      type: Number,
      required: [true, 'Maximum allowed backlogs is required'],
      min: [0, 'Maximum backlogs cannot be negative'],
      default: 0,
    },
    graduationYear: {
      type: Number,
      required: [true, 'Graduation year is required'],
      min: [2000, 'Invalid graduation year'],
      max: [2100, 'Invalid graduation year'],
    },
    applicationDeadline: {
      type: Date,
      required: [true, 'Application deadline is required'],
    },
    interviewDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['Active', 'Pending', 'Closed', 'Archived'],
      default: 'Active',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedRecruiterIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  { timestamps: true }
);

placementDriveSchema.index({ companyId: 1, status: 1 });
placementDriveSchema.index({ applicationDeadline: 1 });
placementDriveSchema.index({ graduationYear: 1 });

module.exports = mongoose.model('PlacementDrive', placementDriveSchema);
