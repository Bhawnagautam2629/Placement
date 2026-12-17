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
const TEST_MONGO_URI = `${BASE_URI}_edge`;

describe('Recruiter Scope, Archival, Resume & Account Status Tests', () => {
  let adminAgent;
  let adminCsrf;
  let studentId;
  let unusedCompanyId;
  let usedCompanyId;
  let usedDriveId;
  let unusedDriveId;

  before(async () => {
    await connectDB(TEST_MONGO_URI);
    await mongoose.connection.db.dropDatabase();

    const hash = await bcrypt.hash('AdminPass@123', 10);
    await User.create({
      fullName: 'Placement Officer',
      email: 'admin.edge@kiet.edu',
      passwordHash: hash,
      role: 'admin',
      isActive: true,
    });

    adminAgent = request.agent(app);
    const loginRes = await adminAgent.post('/api/auth/login').send({
      email: 'admin.edge@kiet.edu',
      password: 'AdminPass@123',
      role: 'admin',
    });
    adminCsrf = loginRes.body.data.csrfToken;
  });

  after(async () => {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  });

  it('returns healthy status and real public stats', async () => {
    const health = await request(app).get('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.database, 'connected');

    const stats = await request(app).get('/api/public/stats');
    assert.equal(stats.status, 200);
    assert.equal(stats.body.data.stats.registeredStudents, 0);
    assert.equal(stats.body.data.stats.offersReleased, 0);
  });

  it('supports company creation with recruiter login, scoped drive/resume access, and archival rules', async () => {
    // 1. Create unused company -> hard delete succeeds
    const cUnused = await adminAgent
      .post('/api/companies')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        companyName: 'Unused Tech',
        industry: 'SaaS',
        location: 'Delhi',
        contactEmail: 'unused@tech.test',
      });
    assert.equal(cUnused.status, 201);
    unusedCompanyId = cUnused.body.data.company._id;

    const delUnusedComp = await adminAgent
      .delete(`/api/companies/${unusedCompanyId}`)
      .set('X-CSRF-Token', adminCsrf);
    assert.equal(delUnusedComp.status, 200);
    assert.equal(delUnusedComp.body.data.deleted, true);

    // 2. Create company WITH recruiter account
    const cUsed = await adminAgent
      .post('/api/companies')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        companyName: 'Assigned Corp',
        industry: 'Cloud',
        location: 'Bengaluru',
        contactEmail: 'recruiter@assigned.test',
        recruiterName: 'Recruiter One',
        createRecruiterAccount: true,
        recruiterPassword: 'Recruiter@123',
      });
    assert.equal(cUsed.status, 201);
    usedCompanyId = cUsed.body.data.company._id;

    // 3. Recruiter logs in and creates a drive for assigned company
    const recAgent = request.agent(app);
    const recLogin = await recAgent.post('/api/auth/login').send({
      email: 'recruiter@assigned.test',
      password: 'Recruiter@123',
      role: 'recruiter',
    });
    assert.equal(recLogin.status, 200);
    const recCsrf = recLogin.body.data.csrfToken;

    const future = new Date(Date.now() + 10 * 86400000).toISOString();
    const d1 = await recAgent
      .post('/api/drives')
      .set('X-CSRF-Token', recCsrf)
      .send({
        companyId: usedCompanyId,
        jobTitle: 'Cloud Engineer',
        jobDescription: 'AWS & Node.js',
        salaryPackage: 9.0,
        jobLocation: 'Bengaluru',
        eligibleCourses: ['MCA'],
        minimumCGPA: 7.0,
        maximumBacklogs: 0,
        graduationYear: 2027,
        applicationDeadline: future,
        status: 'Active',
      });
    assert.equal(d1.status, 201);
    usedDriveId = d1.body.data.drive._id;

    const d2 = await recAgent
      .post('/api/drives')
      .set('X-CSRF-Token', recCsrf)
      .send({
        companyId: usedCompanyId,
        jobTitle: 'Unused Role',
        jobDescription: 'Will be deleted',
        salaryPackage: 6.0,
        jobLocation: 'Bengaluru',
        eligibleCourses: ['MCA'],
        minimumCGPA: 6.0,
        maximumBacklogs: 0,
        graduationYear: 2027,
        applicationDeadline: future,
        status: 'Active',
      });
    unusedDriveId = d2.body.data.drive._id;

    // Delete unused drive -> hard delete
    const delUnusedDrive = await recAgent
      .delete(`/api/drives/${unusedDriveId}`)
      .set('X-CSRF-Token', recCsrf);
    assert.equal(delUnusedDrive.status, 200);
    assert.equal(delUnusedDrive.body.data.deleted, true);

    // 4. Student registers, completes profile, uploads resume, and applies
    const stAgent = request.agent(app);
    const reg = await stAgent.post('/api/auth/register').send({
      fullName: 'Rohan Kumar',
      email: 'rohan@kiet.edu',
      rollNumber: '202510116100088',
      password: 'Student@123',
      course: 'MCA',
      department: 'Computer Applications',
      graduationYear: 2027,
    });
    const stCsrf = reg.body.data.csrfToken;
    studentId = reg.body.data.student._id;

    await stAgent
      .put('/api/students/profile')
      .set('X-CSRF-Token', stCsrf)
      .send({ cgpa: 8.5, activeBacklogs: 0 });

    const validPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF');
    await stAgent
      .post('/api/students/resume')
      .set('X-CSRF-Token', stCsrf)
      .attach('resume', validPdf, { filename: 'rohan.pdf', contentType: 'application/pdf' });

    // Before applying, recruiter cannot access student's resume
    const deniedResume = await recAgent.get(`/api/students/${studentId}/resume`);
    assert.equal(deniedResume.status, 403);

    // Student applies to usedDriveId
    const applyRes = await stAgent
      .post('/api/applications')
      .set('X-CSRF-Token', stCsrf)
      .send({ driveId: usedDriveId });
    assert.equal(applyRes.status, 201);

    // After applying, recruiter CAN access student's resume
    const allowedResume = await recAgent.get(`/api/students/${studentId}/resume`);
    assert.equal(allowedResume.status, 200);
    assert.equal(allowedResume.headers['content-type'], 'application/pdf');

    // Deleting drive with applications archives it instead
    const archDrive = await adminAgent
      .delete(`/api/drives/${usedDriveId}`)
      .set('X-CSRF-Token', adminCsrf);
    assert.equal(archDrive.status, 200);
    assert.equal(archDrive.body.data.archived, true);

    // Deleting company with drives archives it instead
    const archComp = await adminAgent
      .delete(`/api/companies/${usedCompanyId}`)
      .set('X-CSRF-Token', adminCsrf);
    assert.equal(archComp.status, 200);
    assert.equal(archComp.body.data.archived, true);

    // Student can delete their resume
    const delRes = await stAgent
      .delete('/api/students/resume')
      .set('X-CSRF-Token', stCsrf);
    assert.equal(delRes.status, 200);

    // Admin can directly create a student, and duplicates are rejected with 409
    const addSt = await adminAgent
      .post('/api/admin/students')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        fullName: 'Added By Admin',
        rollNumber: '202510116100199',
        email: 'added.admin@kiet.edu',
        password: 'Password@123',
        course: 'MCA',
        department: 'Computer Applications',
        cgpa: 8.1,
        graduationYear: 2027,
        activeBacklogs: 0,
      });
    assert.equal(addSt.status, 201);
    assert.equal(addSt.body.data.student.rollNumber, '202510116100199');

    const dupAddSt = await adminAgent
      .post('/api/admin/students')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        fullName: 'Duplicate Student',
        rollNumber: '202510116100199',
        email: 'other.admin@kiet.edu',
        password: 'Password@123',
      });
    assert.equal(dupAddSt.status, 409);

    // Admin deactivates student -> student login blocked with 403
    const deact = await adminAgent
      .put(`/api/admin/students/${studentId}`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ isActive: false });
    assert.equal(deact.status, 200);

    const blockedLogin = await request(app).post('/api/auth/login').send({
      email: 'rohan@kiet.edu',
      password: 'Student@123',
      role: 'student',
    });
    assert.equal(blockedLogin.status, 403);
  });
});
