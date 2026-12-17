const Student = require('../models/Student');
const Company = require('../models/Company');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');

const getPublicStats = asyncHandler(async (req, res) => {
  const [totalStudents, recruitingCompanies, activeDrives, selectedApps] = await Promise.all([
    Student.countDocuments({}),
    Company.countDocuments({ isArchived: false }),
    PlacementDrive.countDocuments({ status: 'Active' }),
    Application.find({ status: 'Selected' }).populate('driveId', 'salaryPackage'),
  ]);

  const placedStudentIds = new Set(selectedApps.map((a) => a.studentId.toString()));
  const placementRate =
    totalStudents > 0 ? Number(((placedStudentIds.size / totalStudents) * 100).toFixed(1)) : 0;

  const packages = selectedApps
    .map((a) => Number(a.driveId?.salaryPackage))
    .filter((v) => !Number.isNaN(v) && v > 0);
  const averagePackage =
    packages.length > 0
      ? Number((packages.reduce((acc, v) => acc + v, 0) / packages.length).toFixed(1))
      : 0;

  return sendResponse(res, 200, 'Public placement statistics fetched.', {
    stats: {
      placementRate,
      recruitingCompanies,
      averagePackage,
      offersReleased: selectedApps.length,
      activeDrives,
      registeredStudents: totalStudents,
    },
  });
});

const getPublicDrives = asyncHandler(async (req, res) => {
  const drives = await PlacementDrive.find({ status: 'Active' })
    .populate('companyId', 'companyName logo industry location')
    .sort({ applicationDeadline: 1 })
    .limit(12);

  return sendResponse(res, 200, 'Public active drives fetched.', { drives });
});

module.exports = { getPublicStats, getPublicDrives };
