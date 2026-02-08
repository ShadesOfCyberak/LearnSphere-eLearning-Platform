# LearnSphere

LearnSphere is an eLearning platform with a React frontend and an Express + MongoDB backend.
It supports learners, instructors, and admins with role-based permissions, course authoring, lessons, quizzes, enrollments, reviews, and reporting.

## Architecture

- Frontend: `app/` (React + TypeScript + Vite + Tailwind + shadcn/ui)
- Backend: `server/` (Express + Mongoose + JWT auth)
- Database: MongoDB

## Role-Based API Separation

The platform now uses separate role-oriented endpoints:

- Public course listing: `GET /api/courses`
- Instructor-only course listing: `GET /api/courses/my`
- Admin-only management endpoints:
  - `GET /api/admin/dashboard`
  - `GET /api/admin/courses`
  - `GET /api/admin/users`
  - `GET /api/admin/instructors`
  - `PATCH /api/admin/users/:id/role`
  - `DELETE /api/admin/users/:id`

Instructors can only update/delete their own courses (`PUT/DELETE /api/courses/:id` are ownership-protected).
Admins can manage all courses and all users.

## Features

### Learner
- Browse and search courses
- Enroll and track progress
- View lessons (video/document/image/quiz)
- Take quizzes
- Leave reviews
- View points/badges activity

### Instructor
- Create and edit own courses
- Build lessons and quizzes
- Publish/unpublish courses
- Track course reporting for managed courses

### Admin
- Platform-wide dashboard
- Manage all courses
- View all instructors and users
- Change user roles
- Delete users (with related data cleanup)

## Project Structure

```text
.
├── app/                  # Frontend (this folder)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   └── ...
│   │   ├── services/api.ts
│   │   └── ...
│   └── package.json
└── server/               # Backend API
    ├── routes/
    ├── models/
    ├── index.js
    ├── seed.js
    └── package.json
```

## Prerequisites

- Node.js 18+
- npm
- MongoDB (local or remote)

## Setup

### 1) Install dependencies

```bash
cd server && npm install
cd ../app && npm install
```

### 2) Configure backend environment

Create/update `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/learnsphere
JWT_SECRET=replace_with_a_secure_secret
SMTP_HOST=your_smtp_host
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password
SENDER_EMAIL=your_sender_email
```

### 3) (Optional) Seed sample data

```bash
cd server
node seed.js
```

## Run Locally

Start backend:

```bash
cd server
npm run dev
```

Start frontend:

```bash
cd app
npm run dev
```

App URL: `http://localhost:5173`  
API URL: `http://localhost:5000/api`

## Demo Accounts (after seeding)

- Admin: `admin@learnsphere.com` / `password123`
- Instructor: `instructor@learnsphere.com` / `password123`
- Learner: `learner@learnsphere.com` / `password123`

## Frontend Routes

- Public:
  - `/`
  - `/courses`
  - `/courses/:id`
  - `/login`
  - `/register`
- Authenticated learning:
  - `/my-courses`
  - `/learn/:courseId`
  - `/quiz/:quizId`
  - `/profile`
- Admin/Instructor workspace:
  - `/admin`
  - `/admin/courses`
  - `/admin/courses/new`
  - `/admin/courses/:id/edit`
  - `/admin/courses/:id/lessons`
  - `/admin/courses/:id/quiz`
  - `/admin/reporting`
- Admin-only:
  - `/admin/users`

## Scripts

Frontend (`app/package.json`):

- `npm run dev` - start Vite dev server
- `npm run build` - type-check and production build
- `npm run preview` - preview production build

Backend (`server/package.json`):

- `npm run dev` - start backend with nodemon
- `npm start` - start backend with node

## Notes

- Uploaded files are served from `server/uploads` via `/uploads/*`.
- Authentication token is stored in browser `localStorage` (`ls_token`).
- The frontend uses `app/src/services/api.ts` as the single API client layer.

## License

MIT
