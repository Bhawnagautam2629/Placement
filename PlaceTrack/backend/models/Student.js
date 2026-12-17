const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    rollNumber: {
      type: String,
      required: [true, 'Roll number is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    course: {
      type: String,
      trim: true,
      default: '',
    },
    department: {
      type: String,
      trim: true,
      default: '',
    },
    institute: {
      type: String,
      trim: true,
      default: 'KIET Group of Institutions, Ghaziabad',
    },
    cgpa: {
      type: Number,
      min: [0, 'CGPA cannot be negative'],
      max: [10, 'CGPA cannot exceed 10'],
      default: null,
    },
    graduationYear: {
      type: Number,
      min: [2000, 'Invalid graduation year'],
      max: [2100, 'Invalid graduation year'],
      default: null,
    },
    activeBacklogs: {
      type: Number,
      min: [0, 'Active backlogs cannot be negative'],
      default: 0,
    },
    skills: {
      type: [String],
      default: [],
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    githubUrl: {
      type: String,
      trim: true,
      default: '',
    },
    linkedinUrl: {
      type: String,
      trim: true,
      default: '',
    },
    profilePicture: {
      type: String,
      default: '',
    },
    resumeFileId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    resumeFileName: {
      type: String,
      default: '',
    },
    resumeFileSize: {
      type: Number,
      default: 0,
    },
    resumeUploadedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

studentSchema.methods.getProfileCompletion = function (userFullName) {
  const checks = [
    Boolean(userFullName && userFullName.trim()),
    Boolean(this.rollNumber && this.rollNumber.trim()),
    Boolean(this.phone && this.phone.trim()),
    Boolean(this.course && this.course.trim()),
    Boolean(this.department && this.department.trim()),
    this.cgpa !== null && this.cgpa !== undefined,
    this.graduationYear !== null && this.graduationYear !== undefined,
    this.activeBacklogs !== null && this.activeBacklogs !== undefined,
    Array.isArray(this.skills) && this.skills.length > 0,
    Boolean(this.address && this.address.trim()),
    Boolean(this.resumeFileId),
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
};

module.exports = mongoose.model('Student', studentSchema);
