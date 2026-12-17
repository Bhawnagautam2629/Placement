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
const Student = require('../models/Student');
const Company = require('../models/Company');
const PlacementDrive = require('../models/PlacementDrive');

const BASE_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/placetrack_test';
const TEST_MONGO_URI = `${BASE_URI}_auth`;

describe('Authentication & Role Authorization Tests', () => {
  let adminUser;
  let recruiterA;
  let recruiterB;
  let companyB;
  let driveB;

  before(async () => {
    await connectDB(TEST_MONGO_URI);
    await mongoose.connection.db.dropDatabase();

    const hash = await bcrypt.hash('Password@123', 10);
    adminUser = await User.create({
      fullName: 'Test Admin',
      email: 'admin@placetrack.test',
      passwordHash: hash,
      role: 'admin',
      isActive: true,
    });
    recruiterA = await User.create({
      fullName: 'Recruiter A',
      email: 'recruiter.a@placetrack.test',
      passwordHash: hash,
      role: 'recruiter',
      isActive: true,
    });
    recruiterB = await User.create({
      fullName: 'Recruiter B',
      email: 'recruiter.b@placetrack.test',
      passwordHash: hash,
      role: 'recruiter',
      isActive: true,
    });
    companyB = await Company.create({
      companyName: 'Beta Corp',
      industry: 'Tech',
      location: 'Noida',
      contactEmail: 'hr@beta.test',
      recruiterIds: [recruiterB._id],
    });
    driveB = await PlacementDrive.create({
      companyId: companyB._id,
      jobTitle: 'Backend Engineer',
      jobDescription: 'Node.js role',
      salaryPackage: 8.0,
      jobLocation: 'Noida',
      eligibleCourses: ['MCA'],
      minimumCGPA: 7.0,
      maximumBacklogs: 0,
      graduationYear: 2027,
      applicationDeadline: new Date(Date.now() + 86400000),
      status: 'Active',
      createdBy: adminUser._id,
      assignedRecruiterIds: [recruiterB._id],
    });
  });

  after(async () => {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  });

  it('registers a student even if role=admin is injected in body, and sets cookies', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Alice Student',
      email: 'alice@kiet.edu',
      rollNumber: 'MCA2027001',
      password: 'Password@123',
      role: 'admin',
      course: 'MCA',
      department: 'Computer Applications',
      graduationYear: 2027,
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.role, 'student');
    assert.ok(res.headers['set-cookie'].some((c) => c.startsWith('pt_token=')));
  });

  it('prevents duplicate email registration', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Alice Clone',
      email: 'alice@kiet.edu',
      rollNumber: 'MCA2027099',
      password: 'Password@123',
    });
    assert.equal(res.status, 409);
  });

  it('prevents duplicate roll number registration', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Bob Student',
      email: 'bob@kiet.edu',
      rollNumber: 'MCA2027001',
      password: 'Password@123',
    });
    assert.equal(res.status, 409);
  });

  it('rejects invalid credentials and mismatched role tabs on login', async () => {
    const badPwd = await request(app).post('/api/auth/login').send({
      email: 'alice@kiet.edu',
      password: 'WrongPassword',
      role: 'student',
    });
    assert.equal(badPwd.status, 401);

    const wrongTab = await request(app).post('/api/auth/login').send({
      email: 'alice@kiet.edu',
      password: 'Password@123',
      role: 'admin',
    });
    assert.equal(wrongTab.status, 403);
  });

  it('enforces role-based authorization on admin & recruiter routes', async () => {
    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/login').send({
      email: 'alice@kiet.edu',
      password: 'Password@123',
      role: 'student',
    });
    assert.equal(loginRes.status, 200);

    const adminRes = await agent.get('/api/admin/dashboard');
    assert.equal(adminRes.status, 403);

    const recRes = await agent.get('/api/recruiter/dashboard');
    assert.equal(recRes.status, 403);
  });

  it('prevents recruiter A from accessing recruiter B company or drive', async () => {
    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/login').send({
      email: 'recruiter.a@placetrack.test',
      password: 'Password@123',
      role: 'recruiter',
    });
    assert.equal(loginRes.status, 200);

    const compRes = await agent.get(`/api/companies/${companyB._id}`);
    assert.equal(compRes.status, 403);

    const driveRes = await agent.get(`/api/drives/${driveB._id}`);
    assert.equal(driveRes.status, 403);
  });

  it('blocks state-changing cookie requests without valid CSRF token', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({
      email: 'alice@kiet.edu',
      password: 'Password@123',
      role: 'student',
    });

    const noCsrf = await agent.put('/api/students/profile').send({ phone: '9999999999' });
    assert.equal(noCsrf.status, 403);
  });
});
