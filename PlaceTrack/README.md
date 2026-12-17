# PlaceTrack — Placement Management System

**Tagline:** Connect. Apply. Get Placed.  
**Academic Context:** MCA Academic Project — Web Development-II (CA222B)

---

## 1. Project Introduction

**PlaceTrack** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) campus placement and recruitment management portal designed to replace fragmented spreadsheets with a unified, role-based digital workflow. It connects graduating students, Training & Placement Officers (Admins), and corporate recruiters on a single platform featuring automated academic eligibility verification, persistent PDF resume storage via MongoDB GridFS, stage-by-stage application tracking, interview scheduling, real-time notifications, and placement analytics with CSV export.

---

## 2. Project Objectives

- Automate student eligibility checking against CGPA, active backlogs, course, graduation batch, drive status, and application deadlines.
- Enforce strict backend role-based access control across **Student**, **Admin / Placement Officer**, and **Recruiter** roles.
- Maintain persistent, secure PDF resume storage compatible with stateless cloud hosting (Render + MongoDB Atlas GridFS).
- Provide transparent, timestamped application status tracking (`Applied → Shortlisted → Assessment → Interview → Selected / Rejected`).
- Generate accurate, real-time placement cell analytics and one-click CSV placement reports.

---

## 3. Technology Stack

### Frontend
- **React.js 18** with **Vite**
- **Tailwind CSS** (configured with the PlaceTrack Design System tokens: Navy `#0F172A`, Royal `#1D4ED8`, Poppins / Inter / Source Code Pro)
- **React Router DOM v6**
- **Axios** (cookie credentials + CSRF token interceptor)
- **Recharts** (interactive placement charts)
- **Lucide React** (icons)
- **React Context API** (`AuthContext`, `ToastContext`)

### Backend
- **Node.js** & **Express.js**
- **Mongoose** & **MongoDB GridFS** (resume storage)
- **JWT** (`jsonwebtoken`) in `HttpOnly` cookies + **CSRF** protection
- **bcryptjs** password hashing
- **Multer** (memory storage + PDF MIME and `%PDF-` magic-byte verification, max 5 MB)
- **Helmet**, **CORS**, **express-rate-limit**, **express-validator**, **cookie-parser**, **dotenv**

### Database & Deployment
- **Database:** MongoDB Atlas
- **Frontend Hosting:** Vercel (SPA routing via `vercel.json`)
- **Backend Hosting:** Render

---

## 4. Key Features

### Public Module
- **Home Page:** Hero section, live database-driven placement statistics strip, platform capabilities, 4-step recruitment workflow, active drives preview, and footer.
- **About Page:** Overview of objectives and stakeholder benefits.
- **Public Drives Explorer:** Searchable open campus placement drives.

### Authentication & Security
- Student self-registration with duplicate email and roll number prevention.
- Role-aware Sign In (`Student`, `Admin`, `Recruiter`) with password visibility toggle.
- Secure admin creation via `npm run seed:admin` (never publicly registrable).
- Admin-provisioned recruiter accounts scoped strictly to their assigned companies/drives.
- `HttpOnly` JWT cookie sessions, CSRF protection, Helmet headers, rate limiting, and NoSQL operator sanitization.

### Student Module
- **Dashboard:** Real-time KPI cards, upcoming eligible drives, Recharts application status donut chart, upcoming interviews, and recent notifications.
- **Profile & Resume:** Editable personal/academic details (roll number protected), dynamic profile completion percentage, technical skills manager, and drag-and-drop PDF resume upload (preview, replace, download, delete).
- **Placement Drives:** Search and filter by location, package, eligibility, and status; automated eligibility badges with exact rejection reasons; duplicate application prevention.
- **My Applications:** 5-step visual recruitment tracker, filterable applications table, and timestamped status history modal.
- **Interview Schedule:** Upcoming and past interview rounds with meeting links, venues, instructions, and results.
- **Notifications & Settings:** In-app notification center (mark read / mark all read), password change, persisted light/dark theme toggle, and logout.

### Admin / Placement Officer Module
- **Dashboard & Analytics:** Total students, companies, active drives, applications, shortlisted/placed counts (each placed student counted once), average/highest salary packages, Recharts visualizations, and CSV export.
- **Manage Students:** Search/filter students, view profiles, resumes, and application histories, update permitted details, and activate/deactivate accounts.
- **Manage Companies:** Full CRUD, automatic archival when dependent drives exist, and recruiter login provisioning.
- **Manage Placement Drives:** Create, edit, close, delete unused drives, or archive drives with applications; notify eligible students on publication.
- **Manage Applications & Interviews:** Filter candidates, review resumes, advance recruitment stages with remarks, schedule/edit/cancel interviews, and update interview results.

### Recruiter Module
- Scoped strictly to assigned company profiles and placement drives.
- Create/edit drives for assigned company, review applicants and authorized resumes, shortlist/select/reject candidates, add remarks, and manage interviews.

---

## 5. Folder Structure

```text
PlaceTrack/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   │   ├── public/
│   │   │   ├── auth/
│   │   │   ├── student/
│   │   │   ├── admin/
│   │   │   └── recruiter/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── tests/
│   ├── utils/
│   ├── validators/
│   ├── .env.example
│   ├── app.js
│   ├── server.js
│   └── package.json
├── .gitignore
└── README.md
```

---

## 6. Database Design (MongoDB / Mongoose)

- **Users:** `fullName`, `email` (unique), `passwordHash`, `role` (`student|admin|recruiter`), `isActive`, `theme`, timestamps.
- **Students:** `userId` (unique ref User), `rollNumber` (unique), `phone`, `course`, `department`, `institute`, `cgpa`, `graduationYear`, `activeBacklogs`, `skills`, `address`, `githubUrl`, `linkedinUrl`, `profilePicture`, `resumeFileId` (GridFS ObjectId), `resumeFileName`, `resumeFileSize`, `resumeUploadedAt`, timestamps.
- **Companies:** `companyName`, `logo`, `industry`, `website`, `location`, `description`, `recruiterName`, `recruiterIds`, `contactEmail`, `contactNumber`, `isArchived`, timestamps.
- **PlacementDrives:** `companyId` (ref Company), `jobTitle`, `jobDescription`, `requiredSkills`, `salaryPackage` (LPA), `jobLocation`, `employmentType`, `eligibleCourses`, `minimumCGPA`, `maximumBacklogs`, `graduationYear`, `applicationDeadline`, `interviewDate`, `status`, `createdBy`, `assignedRecruiterIds`, timestamps.
- **Applications:** `studentId` (ref Student), `driveId` (ref PlacementDrive), `status`, `statusHistory`, `remarks`, `appliedAt`, timestamps. Compound unique index `{ studentId: 1, driveId: 1 }`.
- **Interviews:** `applicationId` (ref Application), `roundName`, `interviewDate`, `interviewTime`, `interviewMode`, `venue`, `meetingLink`, `instructions`, `status`, `result`, timestamps.
- **Notifications:** `userId` (ref User), `title`, `message`, `type`, `relatedEntityId`, `isRead`, `createdAt`.

---

## 7. REST API Documentation

| Module | Method & Endpoint | Access |
|---|---|---|
| Health | `GET /api/health` | Public |
| Public | `GET /api/public/stats`, `GET /api/public/drives` | Public |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/csrf`, `GET /api/auth/me`, `PUT /api/auth/change-password`, `PUT /api/auth/preferences` | Public / Auth |
| Student | `GET /api/students/dashboard`, `GET /api/students/profile`, `PUT /api/students/profile`, `POST /api/students/resume`, `GET /api/students/resume`, `DELETE /api/students/resume`, `GET /api/students/:studentId/resume` | Student / Admin & Recruiter |
| Companies | `GET /api/companies`, `GET /api/companies/:id`, `POST /api/companies`, `PUT /api/companies/:id`, `DELETE /api/companies/:id` | Auth / Admin |
| Drives | `GET /api/drives`, `GET /api/drives/:id`, `GET /api/drives/:id/eligibility`, `POST /api/drives`, `PUT /api/drives/:id`, `DELETE /api/drives/:id` | Public+Auth / Admin & Recruiter |
| Applications | `POST /api/applications`, `GET /api/applications/my`, `GET /api/applications`, `GET /api/applications/:id`, `PUT /api/applications/:id/status` | Student / Admin & Recruiter |
| Interviews | `GET /api/interviews/my`, `GET /api/interviews`, `POST /api/interviews`, `PUT /api/interviews/:id`, `DELETE /api/interviews/:id` | Student / Admin & Recruiter |
| Notifications | `GET /api/notifications`, `PUT /api/notifications/:id/read`, `PUT /api/notifications/read-all` | Auth |
| Admin | `GET /api/admin/dashboard`, `GET /api/admin/students`, `POST /api/admin/students`, `GET /api/admin/students/:id`, `PUT /api/admin/students/:id`, `GET /api/admin/analytics`, `GET /api/admin/reports/export`, `GET /api/admin/recruiters`, `POST /api/admin/recruiters` | Admin |
| Recruiter | `GET /api/recruiter/dashboard`, `GET /api/recruiter/drives`, `GET /api/recruiter/applications` | Recruiter |

---

## 8. Local Installation & Environment Setup

### Prerequisites
- Node.js 20+ and npm
- MongoDB Atlas cluster URI (or local MongoDB server)

### 1. Configure Backend Environment
```bash
cd PlaceTrack/backend
cp .env.example .env
```
Edit `backend/.env` and set your `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.

Install dependencies and seed the initial admin account:
```bash
npm install
npm run seed:admin
```
*(Optional)* Populate local sample data for academic demonstration (development only):
```bash
npm run seed:demo
```
Start the backend server:
```bash
npm run dev
```

### 2. Configure Frontend Environment
```bash
cd PlaceTrack/frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 9. Running Automated Tests

Ensure MongoDB is running locally (default test URI: `mongodb://127.0.0.1:27017`) or set `TEST_MONGO_URI`:
```bash
cd PlaceTrack/backend
npm test
```

Build the frontend for production verification:
```bash
cd PlaceTrack/frontend
npm run build
```

---

## 10. Deployment Guide (MongoDB Atlas + Render + Vercel)

### Step 1: MongoDB Atlas
1. Create a cluster in MongoDB Atlas and a database user with read/write permissions.
2. Add network access (`0.0.0.0/0` or Render outbound IPs) and copy your `mongodb+srv://...` connection string.

### Step 2: Backend on Render
1. Create a **Web Service** pointing to your GitHub repo with **Root Directory** `PlaceTrack/backend`.
2. **Build Command:** `npm install`
3. **Start Command:** `npm start`
4. Set Environment Variables on Render:
   - `PORT=5000` (or Render default)
   - `MONGO_URI=<your_atlas_uri>`
   - `JWT_SECRET=<strong_random_secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://your-vercel-app.vercel.app`
   - `NODE_ENV=production`
   - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
5. Run `npm run seed:admin` once from the Render Shell to create the initial admin account.
6. Verify `/api/health` returns `200 OK` with `"database": "connected"`.

### Step 3: Frontend on Vercel
1. Import your GitHub repo on Vercel with **Root Directory** `PlaceTrack/frontend`.
2. **Framework Preset:** Vite (`npm run build`, output directory `dist`).
3. Set Environment Variable:
   - `VITE_API_URL=https://your-render-backend.onrender.com/api`
4. `vercel.json` is pre-configured to rewrite all routes to `/index.html` for React Router SPA navigation.

---

## 11. Troubleshooting

- **CORS or Cookie Session Issues in Production:** Ensure `CLIENT_URL` on Render matches your exact Vercel URL (without trailing slash) and `NODE_ENV=production` is set so cookies use `SameSite=None; Secure`.
- **Database Startup Failure:** Verify `MONGO_URI` and `JWT_SECRET` exist in `backend/.env`.
- **PDF Upload Rejected:** Only genuine `.pdf` files under 5 MB with a valid `%PDF-` header are accepted.
