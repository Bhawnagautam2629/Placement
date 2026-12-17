/**
 * Optional Demo Data Seed Script (for local academic evaluation/demonstration only).
 * Do NOT run in production databases with live user data.
 */
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const Student = require('../models/Student');
const Company = require('../models/Company');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const Notification = require('../models/Notification');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

async function findOrCreateStudent(spec, passwordHash) {
  let user = await User.findOne({ email: spec.email.toLowerCase() });
  if (!user) {
    user = await User.create({
      fullName: spec.fullName,
      email: spec.email.toLowerCase(),
      passwordHash,
      role: 'student',
      isActive: true,
    });
  }
  let student = await Student.findOne({ userId: user._id });
  if (!student) {
    let roll = spec.rollNumber.toUpperCase();
    const taken = await Student.findOne({ rollNumber: roll });
    if (taken) {
      roll = `${roll}_${String(user._id).slice(-4).toUpperCase()}`;
    }
    student = await Student.create({
      userId: user._id,
      rollNumber: roll,
      phone: spec.phone,
      course: spec.course,
      department: spec.department,
      institute: 'KIET Group of Institutions, Ghaziabad',
      cgpa: spec.cgpa,
      graduationYear: spec.graduationYear,
      activeBacklogs: spec.activeBacklogs,
      skills: spec.skills,
      address: spec.address,
    });
  }
  return { user, student };
}

async function seedDemo() {
  if (process.env.NODE_ENV === 'production') {
    console.error('[DEMO SEED] Refusing to populate demo data in production environment.');
    process.exit(1);
  }
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('[DEMO SEED] MONGO_URI is required in backend/.env');
    process.exit(1);
  }

  await connectDB(mongoUri);

  const admin = await User.findOne({ role: 'admin' });
  const demoPasswordHash = await bcrypt.hash('PlaceTrack@2026', 12);

  // 1. Recruiters
  let tcsRecruiter = await User.findOne({ email: 'recruiter@tcs.demo' });
  if (!tcsRecruiter) {
    tcsRecruiter = await User.create({
      fullName: 'Ananya Verma (TCS Talent)',
      email: 'recruiter@tcs.demo',
      passwordHash: demoPasswordHash,
      role: 'recruiter',
      isActive: true,
    });
  }

  const creatorId = admin ? admin._id : tcsRecruiter._id;
  if (!admin) {
    console.log('[DEMO SEED] Note: No admin user found yet; using demo recruiter as drive creator. Run npm run seed:admin after setting ADMIN_EMAIL & ADMIN_PASSWORD.');
  }

  let infosysRecruiter = await User.findOne({ email: 'campus@infosys.demo' });
  if (!infosysRecruiter) {
    infosysRecruiter = await User.create({
      fullName: 'Rohan Mehta (Infosys Talent)',
      email: 'campus@infosys.demo',
      passwordHash: demoPasswordHash,
      role: 'recruiter',
      isActive: true,
    });
  }

  // 2. Demo Students across MCA, B.Tech CSE, B.Tech IT, MBA
  const studentSpecs = [
    {
      fullName: 'Bhawna Gautam',
      email: 'bhawna.gautam@kiet.edu',
      rollNumber: '202510116100070',
      phone: '+91 98765 43210',
      course: 'MCA',
      department: 'Computer Applications',
      cgpa: 8.45,
      graduationYear: 2027,
      activeBacklogs: 0,
      skills: ['MongoDB', 'Express.js', 'React.js', 'Node.js', 'JavaScript (ES6+)', 'Java', 'SQL', 'Tailwind CSS'],
      address: 'Ghaziabad, Uttar Pradesh',
    },
    {
      fullName: 'Aman Sharma',
      email: 'aman.sharma@kiet.edu',
      rollNumber: '202510116100042',
      phone: '+91 98112 34091',
      course: 'B.Tech CSE',
      department: 'Computer Science & Engineering',
      cgpa: 8.92,
      graduationYear: 2027,
      activeBacklogs: 0,
      skills: ['Java', 'Spring Boot', 'React.js', 'Docker', 'PostgreSQL'],
      address: 'Noida, Uttar Pradesh',
    },
    {
      fullName: 'Priya Nair',
      email: 'priya.nair@kiet.edu',
      rollNumber: '202510116100058',
      phone: '+91 98201 77654',
      course: 'MCA',
      department: 'Computer Applications',
      cgpa: 7.85,
      graduationYear: 2027,
      activeBacklogs: 0,
      skills: ['Python', 'Django', 'SQL', 'React.js', 'REST APIs'],
      address: 'Lucknow, Uttar Pradesh',
    },
    {
      fullName: 'Rohan Verma',
      email: 'rohan.verma@kiet.edu',
      rollNumber: '202510116100083',
      phone: '+91 97170 44321',
      course: 'B.Tech IT',
      department: 'Information Technology',
      cgpa: 7.35,
      graduationYear: 2027,
      activeBacklogs: 0,
      skills: ['JavaScript', 'Node.js', 'MongoDB', 'HTML5', 'CSS3'],
      address: 'Meerut, Uttar Pradesh',
    },
    {
      fullName: 'Sneha Patel',
      email: 'sneha.patel@kiet.edu',
      rollNumber: '202510116100091',
      phone: '+91 99104 55890',
      course: 'MBA',
      department: 'Management Studies',
      cgpa: 8.1,
      graduationYear: 2027,
      activeBacklogs: 0,
      skills: ['Business Analytics', 'Excel', 'SQL', 'Power BI', 'Agile'],
      address: 'Delhi NCR',
    },
    {
      fullName: 'Karan Malhotra',
      email: 'karan.malhotra@kiet.edu',
      rollNumber: '202510116100104',
      phone: '+91 98990 11223',
      course: 'B.Tech CSE',
      department: 'Computer Science & Engineering',
      cgpa: 6.4,
      graduationYear: 2027,
      activeBacklogs: 1,
      skills: ['C++', 'JavaScript', 'Git', 'SQL'],
      address: 'Kanpur, Uttar Pradesh',
    },
  ];

  const students = [];
  for (const spec of studentSpecs) {
    students.push(await findOrCreateStudent(spec, demoPasswordHash));
  }

  // 3. Companies
  const companySpecs = [
    {
      companyName: 'TCS Digital',
      industry: 'IT Services & Consulting',
      website: 'https://www.tcs.com',
      location: 'Noida / Pan India',
      description: 'Tata Consultancy Services digital transformation and engineering division.',
      recruiterName: 'Ananya Verma',
      recruiterIds: [tcsRecruiter._id],
      contactEmail: 'recruiter@tcs.demo',
      contactNumber: '+91 120 400 1000',
    },
    {
      companyName: 'Infosys',
      industry: 'Software Engineering',
      website: 'https://www.infosys.com',
      location: 'Bengaluru',
      description: 'Global leader in next-generation digital services and consulting.',
      recruiterName: 'Rohan Mehta',
      recruiterIds: [infosysRecruiter._id],
      contactEmail: 'campus@infosys.demo',
      contactNumber: '+91 80 2852 0261',
    },
    {
      companyName: 'Wipro',
      industry: 'Technology & Consulting',
      website: 'https://www.wipro.com',
      location: 'Pune / Hyderabad',
      description: 'Global information technology, consulting and business process services.',
      recruiterName: 'Sneha Kulkarni',
      recruiterIds: [],
      contactEmail: 'careers@wipro.demo',
      contactNumber: '+91 80 2844 0011',
    },
    {
      companyName: 'Accenture',
      industry: 'Enterprise Consulting',
      website: 'https://www.accenture.com',
      location: 'Gurugram',
      description: 'Global professional services company with leading digital & cloud capabilities.',
      recruiterName: 'Vikram Singh',
      recruiterIds: [],
      contactEmail: 'campus@accenture.demo',
      contactNumber: '+91 124 459 0000',
    },
    {
      companyName: 'HCLTech',
      industry: 'Engineering & IT Services',
      website: 'https://www.hcltech.com',
      location: 'Noida',
      description: 'Next-generation global technology company helping enterprises reimagine business.',
      recruiterName: 'Meera Iyer',
      recruiterIds: [],
      contactEmail: 'campus@hcltech.demo',
      contactNumber: '+91 120 430 6000',
    },
  ];

  const companies = {};
  for (const c of companySpecs) {
    let doc = await Company.findOne({ companyName: c.companyName });
    if (!doc) {
      doc = await Company.create(c);
    }
    companies[c.companyName] = doc;
  }

  // 4. Placement Drives
  const futureDate = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const pastDays = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const driveSpecs = [
    {
      key: 'tcs',
      companyId: companies['TCS Digital']._id,
      jobTitle: 'System Engineer (TCS Digital)',
      jobDescription: 'Full-stack MERN and cloud engineering role building enterprise digital platforms.',
      requiredSkills: ['React.js', 'Node.js', 'MongoDB', 'Java'],
      salaryPackage: 7.0,
      jobLocation: 'Noida / Pan India',
      employmentType: 'Full-Time',
      eligibleCourses: ['MCA', 'B.Tech CSE', 'B.Tech IT'],
      minimumCGPA: 7.0,
      maximumBacklogs: 0,
      graduationYear: 2027,
      applicationDeadline: futureDate(15),
      interviewDate: futureDate(22),
      status: 'Active',
      createdBy: creatorId,
      assignedRecruiterIds: [tcsRecruiter._id],
    },
    {
      key: 'infosys',
      companyId: companies['Infosys']._id,
      jobTitle: 'Specialist Programmer',
      jobDescription: 'High-impact software engineering role focused on distributed systems and algorithms.',
      requiredSkills: ['Java', 'Python', 'Data Structures', 'SQL'],
      salaryPackage: 9.5,
      jobLocation: 'Bengaluru',
      employmentType: 'Full-Time',
      eligibleCourses: ['MCA', 'B.Tech CSE'],
      minimumCGPA: 7.5,
      maximumBacklogs: 0,
      graduationYear: 2027,
      applicationDeadline: futureDate(10),
      interviewDate: futureDate(18),
      status: 'Active',
      createdBy: creatorId,
      assignedRecruiterIds: [infosysRecruiter._id],
    },
    {
      key: 'wipro',
      companyId: companies['Wipro']._id,
      jobTitle: 'Project Engineer',
      jobDescription: 'Enterprise application development and cloud modernization projects.',
      requiredSkills: ['JavaScript', 'React.js', 'SQL'],
      salaryPackage: 5.5,
      jobLocation: 'Pune / Hyderabad',
      employmentType: 'Full-Time',
      eligibleCourses: ['MCA', 'B.Tech CSE', 'B.Tech IT'],
      minimumCGPA: 6.5,
      maximumBacklogs: 1,
      graduationYear: 2027,
      applicationDeadline: futureDate(20),
      interviewDate: futureDate(28),
      status: 'Active',
      createdBy: creatorId,
    },
    {
      key: 'accenture',
      companyId: companies['Accenture']._id,
      jobTitle: 'Advanced App Engineering Analyst',
      jobDescription: 'Specialized cloud-native application engineering track.',
      requiredSkills: ['Cloud', 'Microservices', 'Node.js'],
      salaryPackage: 11.0,
      jobLocation: 'Gurugram',
      employmentType: 'Full-Time',
      eligibleCourses: ['MCA', 'B.Tech CSE'],
      minimumCGPA: 8.75,
      maximumBacklogs: 0,
      graduationYear: 2027,
      applicationDeadline: futureDate(18),
      interviewDate: futureDate(25),
      status: 'Active',
      createdBy: creatorId,
    },
    {
      key: 'hcl',
      companyId: companies['HCLTech']._id,
      jobTitle: 'Graduate Engineer Trainee & Analyst',
      jobDescription: 'Campus trainee program across software development and business analytics.',
      requiredSkills: ['JavaScript', 'SQL', 'Excel'],
      salaryPackage: 4.75,
      jobLocation: 'Noida',
      employmentType: 'Full-Time',
      eligibleCourses: ['MCA', 'B.Tech CSE', 'B.Tech IT', 'MBA'],
      minimumCGPA: 6.0,
      maximumBacklogs: 1,
      graduationYear: 2027,
      applicationDeadline: futureDate(25),
      interviewDate: futureDate(32),
      status: 'Active',
      createdBy: creatorId,
    },
  ];

  const drives = {};
  for (const d of driveSpecs) {
    const { key, ...payload } = d;
    let doc = await PlacementDrive.findOne({
      companyId: payload.companyId,
      jobTitle: payload.jobTitle,
    });
    if (!doc) {
      doc = await PlacementDrive.create(payload);
    }
    drives[key] = doc;
  }

  // 5. Applications across stages (idempotent by studentId + driveId)
  const [bhawna, aman, priya, rohan, sneha, karan] = students;

  const appSpecs = [
    {
      student: bhawna,
      drive: drives.wipro,
      status: 'Interview',
      remarks: 'Cleared coding assessment with strong problem-solving score.',
      appliedAt: pastDays(10),
      history: [
        { status: 'Applied', changedBy: bhawna.user._id, remark: 'Application submitted', changedAt: pastDays(10) },
        { status: 'Shortlisted', changedBy: creatorId, remark: 'Meets all criteria', changedAt: pastDays(8) },
        { status: 'Assessment', changedBy: creatorId, remark: 'Online test completed', changedAt: pastDays(5) },
        { status: 'Interview', changedBy: creatorId, remark: 'Technical round scheduled', changedAt: pastDays(2) },
      ],
    },
    {
      student: bhawna,
      drive: drives.tcs,
      status: 'Shortlisted',
      remarks: 'Shortlisted for TCS Digital online assessment.',
      appliedAt: pastDays(6),
      history: [
        { status: 'Applied', changedBy: bhawna.user._id, remark: 'Application submitted', changedAt: pastDays(6) },
        { status: 'Shortlisted', changedBy: tcsRecruiter._id, remark: 'Strong MERN profile', changedAt: pastDays(3) },
      ],
    },
    {
      student: aman,
      drive: drives.accenture,
      status: 'Selected',
      remarks: 'Final offer released after HR round.',
      appliedAt: pastDays(40),
      history: [
        { status: 'Applied', changedBy: aman.user._id, remark: 'Application submitted', changedAt: pastDays(40) },
        { status: 'Shortlisted', changedBy: creatorId, remark: 'CGPA 8.92 shortlisted', changedAt: pastDays(36) },
        { status: 'Interview', changedBy: creatorId, remark: 'Technical + HR completed', changedAt: pastDays(32) },
        { status: 'Selected', changedBy: creatorId, remark: 'Offer released (11.0 LPA)', changedAt: pastDays(30) },
      ],
    },
    {
      student: priya,
      drive: drives.tcs,
      status: 'Selected',
      remarks: 'Selected for TCS Digital System Engineer role.',
      appliedAt: pastDays(20),
      history: [
        { status: 'Applied', changedBy: priya.user._id, remark: 'Application submitted', changedAt: pastDays(20) },
        { status: 'Shortlisted', changedBy: tcsRecruiter._id, remark: 'Shortlisted', changedAt: pastDays(15) },
        { status: 'Interview', changedBy: tcsRecruiter._id, remark: 'Cleared panel round', changedAt: pastDays(10) },
        { status: 'Selected', changedBy: tcsRecruiter._id, remark: 'Offer accepted (7.0 LPA)', changedAt: pastDays(4) },
      ],
    },
    {
      student: rohan,
      drive: drives.hcl,
      status: 'Selected',
      remarks: 'Selected in campus drive.',
      appliedAt: pastDays(18),
      history: [
        { status: 'Applied', changedBy: rohan.user._id, remark: 'Application submitted', changedAt: pastDays(18) },
        { status: 'Interview', changedBy: creatorId, remark: 'Interview completed', changedAt: pastDays(9) },
        { status: 'Selected', changedBy: creatorId, remark: 'Offer released (4.75 LPA)', changedAt: pastDays(2) },
      ],
    },
    {
      student: sneha,
      drive: drives.hcl,
      status: 'Assessment',
      remarks: 'Aptitude assessment link shared.',
      appliedAt: pastDays(4),
      history: [
        { status: 'Applied', changedBy: sneha.user._id, remark: 'Application submitted', changedAt: pastDays(4) },
        { status: 'Shortlisted', changedBy: creatorId, remark: 'Shortlisted', changedAt: pastDays(3) },
        { status: 'Assessment', changedBy: creatorId, remark: 'Aptitude round pending', changedAt: pastDays(1) },
      ],
    },
    {
      student: karan,
      drive: drives.wipro,
      status: 'Rejected',
      remarks: 'Did not clear online coding cutoff.',
      appliedAt: pastDays(14),
      history: [
        { status: 'Applied', changedBy: karan.user._id, remark: 'Application submitted', changedAt: pastDays(14) },
        { status: 'Shortlisted', changedBy: creatorId, remark: 'Eligible for test', changedAt: pastDays(12) },
        { status: 'Rejected', changedBy: creatorId, remark: 'Below coding cutoff', changedAt: pastDays(7) },
      ],
    },
    {
      student: aman,
      drive: drives.infosys,
      status: 'Applied',
      remarks: '',
      appliedAt: pastDays(2),
      history: [
        { status: 'Applied', changedBy: aman.user._id, remark: 'Application submitted', changedAt: pastDays(2) },
      ],
    },
  ];

  const createdApps = [];
  for (const item of appSpecs) {
    let app = await Application.findOne({
      studentId: item.student.student._id,
      driveId: item.drive._id,
    });
    if (!app) {
      app = await Application.create({
        studentId: item.student.student._id,
        driveId: item.drive._id,
        status: item.status,
        remarks: item.remarks,
        appliedAt: item.appliedAt,
        statusHistory: item.history,
      });
    }
    createdApps.push(app);
  }

  // 6. Interviews
  const wiproApp = createdApps[0];
  const existingIv = await Interview.findOne({ applicationId: wiproApp._id });
  if (!existingIv) {
    await Interview.create({
      applicationId: wiproApp._id,
      roundName: 'Technical Interview (Round 2)',
      interviewDate: futureDate(3),
      interviewTime: '10:30 AM IST',
      interviewMode: 'Online',
      meetingLink: 'https://teams.microsoft.com/l/meetup-join/placetrack-demo',
      instructions: 'Keep your updated resume and a valid university ID card ready.',
      status: 'Scheduled',
      result: 'Pending',
    });
  }

  // 7. Notifications
  const existingNotifCount = await Notification.countDocuments({ userId: bhawna.user._id });
  if (existingNotifCount === 0) {
    await Notification.insertMany([
      {
        userId: bhawna.user._id,
        title: 'Interview Scheduled: Wipro',
        message: 'Wipro Technical Interview (Round 2) is scheduled. Check your Interview Schedule.',
        type: 'interview',
        relatedEntityId: wiproApp._id,
      },
      {
        userId: bhawna.user._id,
        title: 'Shortlisted: TCS Digital',
        message: 'You have been shortlisted for TCS Digital — System Engineer (7.0 LPA).',
        type: 'shortlist',
        relatedEntityId: createdApps[1]._id,
      },
      {
        userId: bhawna.user._id,
        title: 'New Placement Drive: Infosys',
        message: 'Infosys Specialist Programmer (9.5 LPA) is now open. You are eligible to apply!',
        type: 'drive',
        relatedEntityId: drives.infosys._id,
      },
    ]);
  }

  // Optional: populate sample dashboard data for existing non-demo students in dev when --populate-existing is passed
  if (process.argv.includes('--populate-existing')) {
    const demoIds = new Set(students.map((s) => s.student._id.toString()));
    const existingStudents = await Student.find({}).populate('userId', 'fullName email');
    for (const st of existingStudents) {
      if (demoIds.has(st._id.toString())) continue;
      if (st.cgpa === null || st.cgpa === undefined) st.cgpa = 8.25;
      if (!st.department) st.department = 'Computer Applications';
      if (!st.skills || st.skills.length === 0) {
        st.skills = ['React.js', 'Node.js', 'MongoDB', 'JavaScript'];
      }
      await st.save();

      const existingNotifs = await Notification.countDocuments({ userId: st.userId._id });
      if (existingNotifs === 0) {
        await Notification.insertMany([
          {
            userId: st.userId._id,
            title: 'Selected: HCLTech',
            message: 'Congratulations! You have been selected for HCLTech — Graduate Engineer Trainee & Analyst (4.75 LPA).',
            type: 'result',
          },
          {
            userId: st.userId._id,
            title: 'Interview Scheduled: Wipro',
            message: 'Wipro Technical Interview (Round 2) scheduled at 11:00 AM IST.',
            type: 'interview',
          },
          {
            userId: st.userId._id,
            title: 'New Drive Open: Infosys',
            message: 'Infosys Specialist Programmer (9.5 LPA) is accepting applications. You are eligible!',
            type: 'drive',
          },
        ]);
      }

      const appCount = await Application.countDocuments({ studentId: st._id });
      if (appCount < 3) {
        const ensureApp = async (drive, status, remarks, history, withInterview = false) => {
          const exists = await Application.findOne({ studentId: st._id, driveId: drive._id });
          if (exists) return exists;
          const created = await Application.create({
            studentId: st._id,
            driveId: drive._id,
            status,
            remarks,
            appliedAt: pastDays(7),
            statusHistory: history,
          });
          if (withInterview) {
            await Interview.create({
              applicationId: created._id,
              roundName: 'Technical Interview (Round 2)',
              interviewDate: futureDate(4),
              interviewTime: '11:00 AM IST',
              interviewMode: 'Online',
              meetingLink: 'https://teams.microsoft.com/l/meetup-join/placetrack-demo',
              instructions: 'Keep your updated resume and university ID card ready.',
              status: 'Scheduled',
              result: 'Pending',
            });
          }
          return created;
        };

        await ensureApp(
          drives.wipro,
          'Interview',
          'Shortlisted for Technical Interview Round 2.',
          [
            { status: 'Applied', changedBy: st.userId._id, remark: 'Application submitted', changedAt: pastDays(7) },
            { status: 'Shortlisted', changedBy: creatorId, remark: 'Academic criteria verified', changedAt: pastDays(5) },
            { status: 'Interview', changedBy: creatorId, remark: 'Technical round scheduled', changedAt: pastDays(2) },
          ],
          true
        );
        await ensureApp(drives.hcl, 'Selected', 'Offer released (4.75 LPA).', [
          { status: 'Applied', changedBy: st.userId._id, remark: 'Application submitted', changedAt: pastDays(14) },
          { status: 'Shortlisted', changedBy: creatorId, remark: 'Shortlisted', changedAt: pastDays(10) },
          { status: 'Selected', changedBy: creatorId, remark: 'Selected in final HR round', changedAt: pastDays(3) },
        ]);
        await ensureApp(drives.tcs, 'Applied', 'Application under review.', [
          { status: 'Applied', changedBy: st.userId._id, remark: 'Application submitted', changedAt: pastDays(1) },
        ]);
      }
    }
  }

  console.log('[DEMO SEED] Seeded 6 students, 2 recruiters, 5 companies, 5 drives, 8 applications, interviews & notifications.');
  console.log('[DEMO SEED] Demo Student: bhawna.gautam@kiet.edu / PlaceTrack@2026');
  console.log('[DEMO SEED] Demo Recruiter: recruiter@tcs.demo / PlaceTrack@2026');
  await mongoose.disconnect();
}

seedDemo().catch(async (err) => {
  console.error('[DEMO SEED ERROR]', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
