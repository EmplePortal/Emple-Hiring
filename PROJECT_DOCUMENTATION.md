# Emple-Hiring — Full Project Documentation

## What Is This Project?

Emple-Hiring is a **Recruitment & Placement Platform** that connects four types of users:

- **Students** — browse jobs, apply, take assessments, attend interviews
- **Companies** — post jobs, manage applicants, run assessments, schedule interviews
- **Colleges** — manage their students, track placements, view job drives
- **Admins** — approve/reject companies and colleges, oversee the whole platform

---

## Project Structure (Top Level)

```
Emple-Hiring/
├── backend-express/        ← Main backend (Express.js + TypeScript)
├── frontend-next/          ← Main frontend (Next.js 15 + TypeScript)
├── backend/core-api/       ← Legacy Python/FastAPI backend (not in use, DB lives here)
│   └── recruitment_dev.db  ← The SQLite database (shared by backend-express)
└── .gitignore
```

The Python backend is no longer the active server. `backend-express` is the live backend. It reads/writes directly to the SQLite file at `backend/core-api/recruitment_dev.db`.

---

## How to Start the Project

### 1. Start the Backend

```bash
cd Emple-Hiring/backend-express
npm install          # first time only
npm run dev          # starts on http://localhost:8001
```

Uses `ts-node-dev` with hot reload. The server watches for file changes automatically.

### 2. Start the Frontend

```bash
cd Emple-Hiring/frontend-next
npm install          # first time only
npm run dev          # starts on http://localhost:3000
```

Open `http://localhost:3000` in your browser.

### Requirements

- Node.js 18+
- npm
- No separate database setup needed — SQLite file is already present at `backend/core-api/recruitment_dev.db`

---

## Backend — `backend-express/`

### Tech Stack

| Package | Purpose |
|---|---|
| `express` v5 | HTTP server framework |
| `better-sqlite3` | Synchronous SQLite driver — direct DB access, no ORM |
| `jsonwebtoken` | JWT auth tokens |
| `bcryptjs` | Password hashing |
| `multer` | File upload handling (resumes, photos, documents) |
| `cors` | Cross-origin requests from frontend |
| `helmet` | Security headers |
| `morgan` | HTTP request logging |
| `zod` | Input validation |
| `ts-node-dev` | TypeScript dev server with hot reload |

### Folder Structure

```
backend-express/
├── src/
│   ├── index.ts                  ← App entry point
│   ├── config/
│   │   ├── db.ts                 ← SQLite database connection
│   │   └── prisma.ts             ← Placeholder (not used at runtime)
│   ├── middleware/
│   │   └── authMiddleware.ts     ← JWT auth + role guard
│   ├── controllers/              ← Business logic, one file per domain
│   │   ├── authController.ts
│   │   ├── studentController.ts
│   │   ├── companyController.ts
│   │   ├── collegeController.ts
│   │   ├── adminController.ts
│   │   ├── jobController.ts
│   │   ├── applicationController.ts
│   │   ├── assessmentController.ts
│   │   ├── interviewController.ts
│   │   └── notificationController.ts
│   ├── routes/                   ← Route definitions, one file per domain
│   │   ├── authRoutes.ts
│   │   ├── studentRoutes.ts
│   │   ├── companyRoutes.ts
│   │   ├── collegeRoutes.ts
│   │   ├── adminRoutes.ts
│   │   ├── jobRoutes.ts
│   │   ├── applicationRoutes.ts
│   │   ├── assessmentRoutes.ts
│   │   ├── interviewRoutes.ts
│   │   └── notificationRoutes.ts
│   ├── services/                 ← Empty, reserved for future service layer
│   ├── types/                    ← Empty, reserved for shared TypeScript types
│   └── utils/                    ← Empty, reserved for utility helpers
├── static/
│   ├── resumes/                  ← Uploaded student resume PDFs
│   ├── documents/                ← Uploaded student documents
│   └── profile_photos/           ← Uploaded student profile photos
├── package.json
├── tsconfig.json
└── prisma.config.ts              ← Prisma config stub (not active)
```

---

### `src/index.ts` — Entry Point

This is where the Express app is created and configured. It:

- Sets up CORS to allow requests from `localhost:3000`, `3001`, `3002`
- Adds `helmet` for security headers
- Adds `morgan` for dev logging
- Sets JSON body limit to `10mb` (needed for large profile payloads)
- Creates `static/` subdirectories if they don't exist
- Serves `static/` folder as public files at `/static`
- Mounts all route groups
- Exposes a `GET /health` endpoint
- Listens on port `8001`

---

### `src/config/db.ts` — Database Connection

Opens the SQLite database using `better-sqlite3`. The path resolves to:

```
backend/core-api/recruitment_dev.db
```

WAL (Write-Ahead Logging) mode is enabled for better concurrent read performance. The `db` instance is a singleton exported and imported by all controllers.

---

### `src/middleware/authMiddleware.ts` — Auth & Role Guards

Two middleware functions:

**`authenticate`** — Reads the `Authorization: Bearer <token>` header, verifies the JWT, and attaches `req.user = { id, role }` to the request. Returns 401 if missing or invalid.

**`requireRole(roles[])`** — Checks that `req.user.role` is in the allowed list. Returns 403 if not. Used on every protected route.

JWT secret comes from `process.env.JWT_SECRET`, defaulting to `CHANGE_ME_SECRET_KEY` in development.

---

### Controllers

Each controller file handles one domain. All functions follow the same pattern: read from `req`, query the DB with `better-sqlite3`, return JSON.

#### `authController.ts`
- `register` — Creates a new user. Hashes password with bcrypt. Creates a linked `students`, `companies`, or `colleges` row depending on role. Returns JWT.
- `login` — Verifies email + password, returns JWT with `{ sub: userId, role }` payload.

#### `studentController.ts`
- `getProfile` — Returns student row joined with user row. Auto-creates student row if missing.
- `updateProfile` — Updates whitelisted columns only (phone, address, dob, skills, profile_data, etc.). Also updates `full_name` in users table.
- `uploadPhoto` — Saves image to `static/profile_photos/`, updates `students.profile_photo`.
- `uploadDocument` — Saves file to `static/documents/`, returns URL.
- `listResumes` — Reads `students.resume_url` as a JSON array of resume objects.
- `uploadResume` — Adds a resume to the JSON array (max 3, PDF only). Saves file to `static/resumes/`.
- `deleteResume` — Removes a resume from the array, deletes the file from disk.
- `listJobsForStudent` — Returns active jobs, optionally filtered by `hiring_type`.
- `listStudentApplications` — Returns all applications for the student with job info and assessment status.

#### `companyController.ts`
- `getProfile` / `updateProfile` — Company profile management.
- `listCompanyJobs` / `createCompanyJob` / `getCompanyJob` / `updateCompanyJob` — Full CRUD for jobs owned by the company.
- `listJobApplications` — Returns all applicants for a specific job with full student details.
- `listAllApplicants` — Returns all applicants across all company jobs.
- `exportJobApplicants` / `exportAllApplicants` — Returns applicant data formatted for CSV export.
- `updateApplicationStatus` — Generic status update on an application.
- `assignAssessment` — Links an assessment to an application.
- `shortlistApplication` / `rejectApplication` / `offerApplication` — Shortcut status setters.

#### `collegeController.ts`
- `getProfile` / `updateProfile` — College profile management.
- `listStudents` — Returns all students belonging to this college.
- `verifyStudent` — Marks a student as verified by the college.
- `updateStudentPlacementStatus` — Updates a student's placement status (placed, not placed, etc.).
- `listCollegeJobs` — Returns jobs that are eligible for this college.
- `listCollegeDrives` / `schedulePlacementDrive` / `confirmDrive` — Placement drive management.

#### `adminController.ts`
- `getDashboard` — Returns platform-wide stats (total users, companies, colleges, jobs, applications).
- `listUsers` — All users in the system.
- `listCompanies` / `pendingCompanies` / `approveCompany` / `rejectCompany` — Company approval workflow.
- `listColleges` / `pendingColleges` / `approveCollege` / `rejectCollege` — College approval workflow.
- `listAllJobs` — All jobs across all companies.

#### `jobController.ts`
- `listJobs` — Public endpoint. Returns all active jobs with company name.
- `getJobDetail` — Returns full job detail including requirements and qualifications (parsed from JSON columns).
- `createJob` — Company-only. Creates a new job posting.

#### `applicationController.ts`
- `applyToJob` — Student applies to a job. Checks for duplicate applications. Stores `resume_url` if provided. Creates a notification.
- `listMyApplications` — Returns all applications for the logged-in student.

#### `assessmentController.ts`
- `listAssessments` / `getAssessment` — List and fetch assessments.
- `getAttemptStatus` — Returns whether the student has attempted a given assessment.
- `listStudentAttempts` — All assessment attempts for the logged-in student.
- `listQuestionBanks` / `createQuestionBank` / `getQuestionBank` / `getQuestionBankStats` — Question bank management for companies.
- `getBankQuestions` / `addQuestionToBank` / `removeQuestionFromBank` — Manage questions within a bank.
- `updateQuestion` — Edit a question.
- `listBlueprints` / `getBlueprint` — Assessment blueprints (templates for generating assessments).

#### `interviewController.ts`
- `scheduleInterview` / `listInterviews` / `getInterview` / `updateInterview` — Interview CRUD.
- `disableInterview` — Admin-only disable.
- `delegateInterview` — Assign an interview to another interviewer.
- `createRound` / `getRoundsByJob` / `updateRound` / `deleteRound` — Interview round management per job.
- `getDashboardStats` / `getCandidatesInfo` / `getAnalytics` — Company interview analytics.
- `submitEvaluation` / `getEvaluations` — Interview feedback/scoring.
- `uploadRecording` / `getRecordings` — Interview recording management.

#### `notificationController.ts`
- `listNotifications` — Returns all notifications for the logged-in user.
- `markNotificationRead` — Marks a single notification as read.

---

### API Route Map

All routes are prefixed by their group. Auth is required unless noted.

| Prefix | Auth Required | Role |
|---|---|---|
| `POST /auth/register` | No | — |
| `POST /auth/login` | No | — |
| `GET /jobs/` | No | — |
| `GET /jobs/:job_id` | No | — |
| `POST /applications/` | Yes | student |
| `GET /applications/` | Yes | student |
| `GET /student/*` | Yes | student |
| `PUT /student/*` | Yes | student |
| `GET /company/*` | Yes | company |
| `POST /company/*` | Yes | company |
| `GET /college/*` | Yes | college |
| `POST /college/*` | Yes | college |
| `GET /admin/*` | Yes | admin |
| `POST /admin/*` | Yes | admin |
| `GET /interviews/*` | Yes | varies |
| `POST /interviews/*` | Yes | company |
| `GET /assessment/*` | Yes | varies |
| `GET /notifications/` | Yes | any |
| `PATCH /notifications/:id/read` | Yes | any |
| `GET /health` | No | — |

Static files are served at `/static/resumes/`, `/static/documents/`, `/static/profile_photos/`.

---

## Frontend — `frontend-next/`

### Tech Stack

| Package | Purpose |
|---|---|
| `next` 16 | React framework with App Router |
| `react` 19 | UI library |
| `axios` | HTTP client for API calls |
| `zustand` | Global auth state management |
| `framer-motion` | Animations |
| `tailwindcss` v4 | Utility-first CSS |
| `lucide-react` | Icon library |
| `@monaco-editor/react` | Code editor for assessment coding questions |
| `next-themes` | Dark/light mode |

### Folder Structure

```
frontend-next/src/
├── app/                          ← Next.js App Router pages
│   ├── layout.tsx                ← Root layout (wraps all pages with Providers)
│   ├── page.tsx                  ← Landing/home page (redirects to login)
│   ├── globals.css               ← Global Tailwind styles
│   ├── login/
│   │   └── page.tsx              ← Login page
│   ├── register/
│   │   └── page.tsx              ← Registration page
│   └── dashboard/
│       ├── student/              ← Student dashboard pages
│       ├── company/              ← Company dashboard pages
│       ├── college/              ← College dashboard pages
│       └── admin/                ← Admin dashboard pages
├── components/
│   ├── layout/
│   │   └── DashboardLayout.tsx   ← Sidebar + topbar shell for all dashboards
│   ├── ui/                       ← Reusable UI primitives
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Badge.tsx
│   │   └── ThemeToggle.tsx
│   ├── assessment/
│   │   └── CodeEditor.tsx        ← Monaco-based code editor for coding questions
│   ├── dashboard/
│   │   └── StatsCard.tsx         ← Stat display card used on dashboards
│   ├── interviews/               ← All interview-related components
│   │   ├── InterviewDashboard.tsx
│   │   ├── InterviewList.tsx
│   │   ├── ScheduleInterviewForm.tsx
│   │   ├── InterviewEvaluationForm.tsx
│   │   ├── InterviewRoundManager.tsx
│   │   ├── InterviewRoundsManager.tsx
│   │   ├── InterviewAnalytics.tsx
│   │   ├── DelegateInterviewForm.tsx
│   │   ├── StudentInterviewDashboard.tsx
│   │   └── index.ts              ← Re-exports all interview components
│   ├── Providers.tsx             ← Wraps app with ThemeProvider
│   └── RoleSelection.tsx         ← Role picker UI used during registration
├── services/
│   ├── api.ts                    ← Axios instance + interceptors
│   └── interviewService.ts       ← Interview-specific API call helpers
├── store/
│   └── authStore.ts              ← Zustand store for auth state (user, token)
├── types/
│   ├── index.ts                  ← Shared TypeScript interfaces (User, Job, etc.)
│   └── interview.ts              ← Interview-specific TypeScript types
├── utils/
│   └── error.ts                  ← Error handling helpers
└── middleware.ts                 ← Next.js route protection + role-based redirects
```

---

### `src/middleware.ts` — Route Protection

Runs on every request to `/dashboard/*`. Reads `token` and `user` cookies (set at login). Redirects to `/login` if no token. Enforces role-based access:

- `/dashboard/admin` → requires `role === 'admin'`
- `/dashboard/company` → requires `role === 'company'`
- `/dashboard/college` → requires `role === 'college'`
- `/dashboard/student` → requires `role === 'student'`

---

### `src/services/api.ts` — Axios Instance

Single Axios instance pointing to `http://127.0.0.1:8001`.

- Request interceptor: reads token from Zustand store or `localStorage`, attaches as `Authorization: Bearer <token>` header.
- Response interceptor: on 401, calls `logout()` and redirects to `/login`.

---

### `src/store/authStore.ts` — Auth State

Zustand store persisted to `localStorage`. Holds `user`, `token`, `isAuthenticated`.

- `setAuth(user, token)` — called after login/register. Saves to localStorage and sets cookies (for middleware).
- `logout()` — clears everything including cookies.

---

### Dashboard Pages

#### Student (`/dashboard/student/`)

| Page | Path | What it does |
|---|---|---|
| Overview | `student/page.tsx` | Stats: applications, assessments, interviews |
| Jobs | `student/jobs/page.tsx` | Browse all active job listings |
| Job Detail | `student/jobs/[id]/page.tsx` | View job details, apply with resume picker modal |
| Applications | `student/applications/page.tsx` | Track all submitted applications and their status |
| Assessments | `student/assessments/page.tsx` | List assessments assigned via applications |
| Assessment | `student/assessment/[id]/page.tsx` | Take an assessment (MCQ + coding questions) |
| Interviews | `student/interviews/page.tsx` | View scheduled interviews |
| Profile | `student/profile/page.tsx` | Full profile editor: personal info, education, experience, projects, skills, awards, documents + multi-resume management |

#### Company (`/dashboard/company/`)

| Page | Path | What it does |
|---|---|---|
| Overview | `company/page.tsx` | Stats: jobs posted, total applicants, interviews |
| Jobs | `company/jobs/page.tsx` | List all posted jobs |
| Create Job | `company/jobs/create/page.tsx` | Post a new job |
| Job Detail | `company/jobs/[job_id]/page.tsx` | View/edit a specific job |
| Applicants (job) | `company/jobs/[job_id]/applicants/page.tsx` | All applicants for a specific job, with status management |
| All Applicants | `company/applicants/page.tsx` | Applicants across all jobs |
| Interviews | `company/interviews/page.tsx` | Manage all interviews |
| Interview Detail | `company/interviews/[id]/page.tsx` | View/edit a specific interview |
| Assessment | `company/assessment/page.tsx` | Assessment management hub |
| Assessment Detail | `company/assessment/[id]/page.tsx` | View a specific assessment |
| Create Assessment | `company/assessment/create/page.tsx` | Build a new assessment |
| Question Banks | `company/assessment/question-banks/page.tsx` | Manage question banks |
| Blueprints | `company/assessment/blueprints/page.tsx` | Assessment blueprints |
| Results | `company/assessment/results/page.tsx` | View assessment results |
| Attempts | `company/assessment/attempts/page.tsx` | View student attempts |

#### College (`/dashboard/college/`)

| Page | Path | What it does |
|---|---|---|
| Overview | `college/page.tsx` | Stats: students, placements, drives |
| Students | `college/students/page.tsx` | List students, verify them, update placement status |
| Jobs | `college/jobs/page.tsx` | Jobs available to this college |
| Job Detail | `college/jobs/[id]/page.tsx` | View job details |
| Interviews | `college/interviews/page.tsx` | Interviews involving college students |

#### Admin (`/dashboard/admin/`)

| Page | Path | What it does |
|---|---|---|
| Overview | `admin/page.tsx` | Platform-wide stats |
| Companies | `admin/companies/page.tsx` | List companies, approve/reject pending ones |
| Colleges | `admin/colleges/page.tsx` | List colleges, approve/reject pending ones |
| Jobs | `admin/jobs/page.tsx` | View all jobs across the platform |
| Interviews | `admin/interviews/page.tsx` | View all interviews, disable if needed |

---

### `src/components/layout/DashboardLayout.tsx`

The shell component used by every dashboard page. Renders:
- Left sidebar with role-specific navigation links
- Top bar with user info, notifications bell, theme toggle
- Main content area where page content is injected as `children`

---

### `src/components/ui/` — UI Primitives

| File | What it is |
|---|---|
| `Button.tsx` | Button with variants (primary, outline, ghost), sizes, loading state |
| `Card.tsx` | Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter |
| `Input.tsx` | Labeled input with error state |
| `Badge.tsx` | Small status/label badge |
| `ThemeToggle.tsx` | Dark/light mode toggle button |

---

### `src/components/interviews/`

A full set of components for the interview module:

| File | Purpose |
|---|---|
| `InterviewDashboard.tsx` | Company-side interview overview with stats |
| `InterviewList.tsx` | Tabular list of interviews with filters |
| `ScheduleInterviewForm.tsx` | Form to schedule a new interview |
| `InterviewEvaluationForm.tsx` | Submit scores/feedback for an interview |
| `InterviewRoundManager.tsx` | Manage a single interview round |
| `InterviewRoundsManager.tsx` | Manage all rounds for a job |
| `InterviewAnalytics.tsx` | Charts and stats for interview pipeline |
| `DelegateInterviewForm.tsx` | Assign interview to another person |
| `StudentInterviewDashboard.tsx` | Student-facing interview view |

---

### `src/types/`

- `index.ts` — Core interfaces: `User`, `Job`, `Application`, `Company`, `College`, `Student`, `Assessment`, `Notification`
- `interview.ts` — Interview-specific types: `Interview`, `InterviewRound`, `Evaluation`, `Recording`

---

## Database

The SQLite database at `backend/core-api/recruitment_dev.db` contains these main tables:

| Table | Purpose |
|---|---|
| `users` | All users (student, company, college, admin) with hashed passwords |
| `students` | Student profiles linked to users. `resume_url` stores a JSON array of resumes. `profile_data` stores a JSON blob with education, projects, skills, etc. |
| `companies` | Company profiles |
| `colleges` | College profiles |
| `jobs` | Job postings. `requirements` and `qualifications` stored as JSON |
| `applications` | Student job applications. Has `resume_url` and `status` columns |
| `assessments` | Assessment definitions |
| `assessment_attempts` | Student attempts at assessments |
| `interviews` | Scheduled interviews |
| `interview_rounds` | Rounds within an interview process |
| `notifications` | In-app notifications per user |
| `placement_drives` | Placement drive events |
| `job_eligibility_college` | Many-to-many: which colleges are eligible for which jobs |

---

## Environment Variables

### Backend (`backend-express/.env`)

```env
PORT=8001
JWT_SECRET=your_secret_key_here
```

### Frontend (`frontend-next/.env.local`)

```env
NEXT_PUBLIC_API_URL=http://localhost:8001
```

If no `.env` files exist, defaults are used: port `8001`, secret `CHANGE_ME_SECRET_KEY`, API URL `http://127.0.0.1:8001`.

---

## Auth Flow

1. User submits login form → `POST /auth/login`
2. Backend verifies password, returns `{ access_token, user: { id, email, role, full_name } }`
3. Frontend calls `authStore.setAuth(user, token)` — saves to localStorage + sets cookies
4. All subsequent API calls attach `Authorization: Bearer <token>` via Axios interceptor
5. Next.js middleware reads cookies on every page load to enforce role-based routing
6. On 401 response, Axios interceptor auto-logs out and redirects to `/login`

---

## Multi-Resume Feature

Students can upload up to 3 PDF resumes. They are stored as a JSON array in `students.resume_url`:

```json
[
  { "id": "abc123", "name": "Resume_2026.pdf", "url": "/static/resumes/1_abc123_Resume_2026.pdf", "uploaded_at": "2026-03-24T..." },
  ...
]
```

When applying to a job, the student picks which resume to attach. The chosen `url` is saved in `applications.resume_url`.

---

## Static File Uploads

All uploaded files are stored inside `backend-express/static/` and served publicly:

| Type | Upload endpoint | Storage path | Access URL |
|---|---|---|---|
| Profile photo | `POST /student/photo/upload/` | `static/profile_photos/` | `/static/profile_photos/<filename>` |
| Resume PDF | `POST /student/resumes/upload/` | `static/resumes/` | `/static/resumes/<filename>` |
| Document | `POST /student/document/upload/` | `static/documents/` | `/static/documents/<filename>` |
