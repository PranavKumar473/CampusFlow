# CampusFlow ERP - University Portal

An enterprise-grade, AI-integrated Progressive Web Application (PWA) designed for the Master of Computer Applications (MCA) department at **RV College of Engineering (RVCE)**. CampusFlow streamlines student registrations, counsellor-candidate mappings, placement coordinator dashboards, elective choices, and interactive doubt-clearing chatrooms in a high-fidelity visual layout.

---

## 🌟 Key Features

### 👤 1. Multi-Role Signup & Dynamic Routing

- Self-registration for **Students**, **Teachers**, and **Admins**.
- Automatic student section allocation (`Section A` or `Section B`) derived dynamically from the input **USN (University Seat Number)**.
- Secure, background JWT access/refresh token rotation and rate-limited authentication.

### 💼 2. Student Placement Coordinator (SPC) Control

- Specialized placement coordinator roles for designated students.
- SPCs and Admins can post recruitment drives, upload Job Descriptions (JD) or posters, view candidate applications, download resumes, and manage application progress (`APPLIED`, `SHORTLISTED`, `REJECTED`, `PLACED`).

### 🤝 3. Counsellor Assignment Tracker

- Counselling-enabled faculty profiles can search and select MCA students to build their counsellor lists.
- Dynamic visual fading: Students already selected by a counsellor are grayed out, displaying their counsellor's name on the right side.

### 📚 4. Elective Selection Engine

- MCA students can browse elective tracks grouped by academic groups and select one subject per group (after the assigned teacher unlocks it).
- Generates a confirmation receipt sheet containing student USN, Section, and elected course details.

### 💬 5. Collaborative Discussion Rooms

- Custom doubt-clearing rooms can be created by any user.
- Filters student pools by **Section** or **Elective Subject** for selective member additions.
- High-fidelity chat feed supporting message edits, deleting messages ("Delete for Everyone" or "Delete for Me" caches), and media attachment rendering (Images, Audio, PDF Documents).

### 📈 6. Premium Dashboards & PWA Support

- Dynamic time-based greetings ("Good Morning", "Good Afternoon", etc.).
- Upcoming lecture schedules and timetables in a scrollable view.
- Premium Area/Bar/Pie chart diagnostics built with custom SVG color gradients and glassmorphic hover tooltips.
- Completed **Progressive Web App (PWA)** offline caching and desktop/mobile installation manifests.

---

## 🛠️ Technology Stack

| Component          | Technology                         | Description                                                              |
| :----------------- | :--------------------------------- | :----------------------------------------------------------------------- |
| **Frontend** | React, Vite, TailwindCSS, Recharts | Optimized, hot-reloading SPA with responsive glassmorphism.              |
| **Backend**  | Node.js, Express, Nodemon          | Lightweight REST APIs with robust RBAC middleware guards.                |
| **Database** | PostgreSQL, Prisma ORM             | Relational models, connection poolers, and type-safe Client queries.     |
| **PWA**      | Service Workers, Web Manifests     | Cache asset caching strategies, offline fallbacks, and homescreen setup. |

---

## 🗂️ Project Directory Structure

```text
CampusFlow/
├── client/                 # React Frontend (Vite)
│   ├── public/             # Service workers, manifests, and static assets
│   └── src/
│       ├── components/     # UI elements, skeletons, and layouts
│       ├── pages/          # Pages grouped by role (admin, teacher, student, shared)
│       ├── store/          # Zustand global state (theme, auth)
│       └── routes/         # Lazy-loaded route mappings and guards
│
├── server/                 # Express Backend API
│   ├── prisma/             # Schema definitions and database seeding scripts
│   └── src/
│       ├── middlewares/    # Auth verification, rate limiters, error loggers
│       ├── modules/        # API modules (students, teachers, placements, counsellor, etc.)
│       └── utils/          # Token utilities and AI generation helpers
```

---

## 🚀 Local Installation & Setup

### Prerequisites

- Node.js (v18+)
- PostgreSQL database instance running locally

### 1. Database Configuration

Rename/create `.env` inside the `server/` directory:

```env
PORT=5001
DATABASE_URL="postgresql://username:password@localhost:5432/campusflow?schema=public"
JWT_SECRET="development_jwt_secret_key"
JWT_REFRESH_SECRET="development_jwt_refresh_secret_key"
```

### 2. Install & Launch Server

```bash
cd server
npm install

# Push schema structure to database
npx prisma db push

# Seed mock MCA database portfolios
npm run prisma:seed

# Start development server
npm run dev
```

### 3. Install & Launch Client

Open a new terminal session:

```bash
cd client
npm install

# Start Vite hot-reloading server
npm run dev
```

The application will launch at `http://localhost:3000/`.

---

## 📋 Seed Credentials (Password: `password123`)

- **Admin**: `admin@rvce.edu.in`
- **Teacher (Counsellor + MAD)**: `teacher.mad@rvce.edu.in`
- **Teacher (ADA + Cloud)**: `teacher.ada@rvce.edu.in`
- **Student (Section A)**: `student.pranav@rvce.edu.in`
- **Student (Section A, SPC)**: `student.aisha@rvce.edu.in`
- **Student (Section B)**: `student.rohit@rvce.edu.in`
