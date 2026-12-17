const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_placetrack_123456';

const { connectDB } = require('../config/db');
const app = require('../app');
const User = require('../models/User');

const BASE_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/placetrack_test';
const TEST_MONGO_URI = `${BASE_URI}_workflow`;

describe('End-to-End Placement Workflow Tests', () => {
  let adminAgent;
  let adminCsrf;
  let studentAgent;
  let studentCsrf;
  let companyId;
  let eligibleDriveId;
  let ineligibleDriveId;
  let expiredDriveId;
  let applicationId;

  before(async () => {
    await connectDB(TEST_MONGO_URI);
    await mongoose.connection.db.dropDatabase();

    const hash = await bcrypt.hash('AdminPass@123', 10);
    await User.create({
      fullName: 'Dr. Rajesh Verma',
      email: 'tpo@kiet.edu',
      passwordHash: hash,
      role: 'admin',
      isActive: true,
    });

    adminAgent = request.agent(app);
    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: 'tpo@kiet.edu',
      password: 'AdminPass@123',
      role: 'admin',
    });
    adminCsrf = adminLogin.body.data.csrfToken;

    studentAgent = request.agent(app);
    const reg = await studentAgent.post('/api/auth/register').send({
      fullName: 'Bhawna Gautam',
      email: 'bhawna@kiet.edu',
      rollNumber: '202510116100070',
      password: 'StudentPass@123',
    });
    studentCsrf = reg.body.data.csrfToken;
  });

  after(async () => {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  });

  it('protects rollNumber while updating student profile and computes completion', async () => {
    const res = await studentAgent
      .put('/api/students/profile')
      .set('X-CSRF-Token', studentCsrf)
      .send({
        rollNumber: 'HACKED_ROLL',
        phone: '+91 98765 43210',
        course: 'MCA',
        department: 'Computer Applications',
        cgpa: 8.2,
        graduationYear: 2027,
        activeBacklogs: 0,
        skills: ['MongoDB', 'Express.js', 'React.js', 'Node.js'],
        address: 'Ghaziabad',
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.student.rollNumber, '202510116100070');
    assert.equal(res.body.data.student.cgpa, 8.2);
    assert.ok(res.body.data.student.profileCompletion >= 85);
  });

  it('rejects non-PDF resume uploads and accepts valid PDF to GridFS', async () => {
    const badRes = await studentAgent
      .post('/api/students/resume')
      .set('X-CSRF-Token', studentCsrf)
      .attach('resume', Buffer.from('not a pdf'), {
        filename: 'fake.txt',
        contentType: 'text/plain',
      });
    assert.equal(badRes.status, 400);

    const fakePdfHeader = await studentAgent
      .post('/api/students/resume')
      .set('X-CSRF-Token', studentCsrf)
      .attach('resume', Buffer.from('NOTPDFCONTENT'), {
        filename: 'malicious.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(fakePdfHeader.status, 400);

    const validPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
    const goodRes = await studentAgent
      .post('/api/students/resume')
      .set('X-CSRF-Token', studentCsrf)
      .attach('resume', validPdf, {
        filename: 'Bhawna_Resume.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(goodRes.status, 200);
    assert.ok(goodRes.body.data.student.resumeFileId);
    assert.equal(goodRes.body.data.student.profileCompletion, 100);

    const downloadRes = await studentAgent.get('/api/students/resume');
    assert.equal(downloadRes.status, 200);
    assert.equal(downloadRes.headers['content-type'], 'application/pdf');
  });

  it('allows admin to create a company and placement drives, and checks eligibility', async () => {
    const compRes = await adminAgent
      .post('/api/companies')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        companyName: 'TCS',
        industry: 'IT Services',
        location: 'Noida',
        contactEmail: 'hr@tcs.test',
      });
    assert.equal(compRes.status, 201);
    companyId = compRes.body.data.company._id;

    const future = new Date(Date.now() + 7 * 86400000).toISOString();
    const past = new Date(Date.now() - 2 * 86400000).toISOString();

    const d1 = await adminAgent
      .post('/api/drives')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        companyId,
        jobTitle: 'TCS Digital Engineer',
        jobDescription: 'MERN Stack role',
        salaryPackage: 7.0,
        jobLocation: 'Noida',
        eligibleCourses: ['MCA', 'B.Tech'],
        minimumCGPA: 7.0,
        maximumBacklogs: 0,
        graduationYear: 2027,
        applicationDeadline: future,
        status: 'Active',
      });
    assert.equal(d1.status, 201);
    eligibleDriveId = d1.body.data.drive._id;

    const d2 = await adminAgent
      .post('/api/drives')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        companyId,
        jobTitle: 'TCS Innovator',
        jobDescription: 'High CGPA role',
        salaryPackage: 12.0,
        jobLocation: 'Bengaluru',
        eligibleCourses: ['MCA'],
        minimumCGPA: 9.0,
        maximumBacklogs: 0,
        graduationYear: 2027,
        applicationDeadline: future,
        status: 'Active',
      });
    assert.equal(d2.status, 201);
    ineligibleDriveId = d2.body.data.drive._id;

    const d3 = await adminAgent
      .post('/api/drives')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        companyId,
        jobTitle: 'TCS Expired Drive',
        jobDescription: 'Expired test',
        salaryPackage: 5.0,
        jobLocation: 'Noida',
        eligibleCourses: ['MCA'],
        minimumCGPA: 6.0,
        maximumBacklogs: 0,
        graduationYear: 2027,
        applicationDeadline: past,
        status: 'Active',
      });
    assert.equal(d3.status, 201);
    expiredDriveId = d3.body.data.drive._id;

    const elig1 = await studentAgent.get(`/api/drives/${eligibleDriveId}/eligibility`);
    assert.equal(elig1.body.data.eligible, true);

    const elig2 = await studentAgent.get(`/api/drives/${ineligibleDriveId}/eligibility`);
    assert.equal(elig2.body.data.eligible, false);
    assert.match(elig2.body.data.primaryReason, /9\.00 CGPA/);
  });

  it('prevents ineligible, expired, and duplicate applications', async () => {
    const ineligApply = await studentAgent
      .post('/api/applications')
      .set('X-CSRF-Token', studentCsrf)
      .send({ driveId: ineligibleDriveId });
    assert.equal(ineligApply.status, 400);

    const expiredApply = await studentAgent
      .post('/api/applications')
      .set('X-CSRF-Token', studentCsrf)
      .send({ driveId: expiredDriveId });
    assert.equal(expiredApply.status, 400);

    const validApply = await studentAgent
      .post('/api/applications')
      .set('X-CSRF-Token', studentCsrf)
      .send({ driveId: eligibleDriveId });
    assert.equal(validApply.status, 201);
    applicationId = validApply.body.data.application._id;

    const dupApply = await studentAgent
      .post('/api/applications')
      .set('X-CSRF-Token', studentCsrf)
      .send({ driveId: eligibleDriveId });
    assert.equal(dupApply.status, 409);
  });

  it('tracks recruitment stages, schedules interview, notifies student, and updates analytics', async () => {
    const shortlist = await adminAgent
      .put(`/api/applications/${applicationId}/status`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ status: 'Shortlisted', remarks: 'Good academic profile' });
    assert.equal(shortlist.status, 200);

    const interviewRes = await adminAgent
      .post('/api/interviews')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        applicationId,
        roundName: 'Technical Interview Round 1',
        interviewDate: new Date(Date.now() + 3 * 86400000).toISOString(),
        interviewTime: '11:00 AM IST',
        interviewMode: 'Online',
        meetingLink: 'https://meet.example.com/tcs',
      });
    assert.equal(interviewRes.status, 201);

    const selectRes = await adminAgent
      .put(`/api/applications/${applicationId}/status`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ status: 'Selected', remarks: 'Offer released!' });
    assert.equal(selectRes.status, 200);

    // Invalid transition after Selected
    const invalidTransition = await adminAgent
      .put(`/api/applications/${applicationId}/status`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ status: 'Rejected' });
    assert.equal(invalidTransition.status, 400);

    // Verify notifications generated for student
    const notifRes = await studentAgent.get('/api/notifications');
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.body.data.notifications.length >= 3);

    // Verify analytics & CSV export
    const dashRes = await adminAgent.get('/api/admin/dashboard');
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.data.metrics.placedStudents, 1);
    assert.equal(dashRes.body.data.metrics.placementPercentage, 100);
    assert.equal(dashRes.body.data.metrics.averageSalaryPackage, 7);

    const csvRes = await adminAgent.get('/api/admin/reports/export');
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.text, /202510116100070/);
    assert.match(csvRes.text, /TCS Digital Engineer/);
  });
});
