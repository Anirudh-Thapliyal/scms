# Smart Campus Management System (SCMS)

> **A Centralized Full-Stack Web Platform for Higher Education Institutions**  
> *Academic Mini Project for Full Stack Development (FSD)*

---

## 📌 Problem Statement
Campus activities in higher education institutions are often managed across disparate, disconnected systems and manual paperwork. Students, faculty members, and administrators face significant friction in accessing information, tracking attendance, submitting course assignments, staying notified about events, and getting grievances resolved.

## 🎯 Proposed Solution
A centralized, responsive web platform providing unified access to everyday college operations with **strict Role-Based Access Control (RBAC)** across three primary stakeholders:
- 🎓 **Students:** Personalized attendance compliance (% and shortage warning), course assignment submissions, class timetable, campus events registration, notice board, and grievance ticket tracking.
- 👨‍🏫 **Faculty:** 1-click digital attendance roll call, assignment publishing, student grading with feedback, class schedule overview, and department announcements.
- 🛡️ **Administrators:** Campus-wide analytics (department enrollment, grievance resolution ratios via Chart.js), user directory management, and master campus alerts.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide Icons, Axios |
| **Charts & Analytics** | Chart.js (`react-chartjs-2`) |
| **Backend** | Node.js, Express.js (REST API Architecture) |
| **Database** | MongoDB with Mongoose ODM (includes Resilient Mode & Seeder) |
| **Authentication** | JSON Web Tokens (JWT) & `bcryptjs` password hashing |
| **Deployment Target**| Vercel (Client SPA) + Render (Node.js API) + MongoDB Atlas |

---

## 🔄 Basic Working Flow
```
Login ➔ Role Verification (JWT) ➔ Personalized Dashboard ➔ Manage/View Activities ➔ Database ➔ Notifications & Visual Analytics
```

1. **Login:** Student, faculty, or admin logs into the portal using email and password (or 1-click viva demo buttons).
2. **Role Verification:** Server verifies credentials, signs a JWT containing the user's role and identity, and frontend guards routes.
3. **Dashboard:** Dynamically loads role-tailored KPI stats, schedules, and Chart.js visualizations.
4. **Activities:** Manage attendance roll call, assignments, notices, campus events, and grievance tickets.
5. **Database:** Information is securely persisted in MongoDB with Mongoose schemas and compound indexes.
6. **Updates:** Visual notifications, status badges, and real-time updates.

---

## 👥 Demo Credentials (Ready for Viva & Presentation)

| Role | Email | Password | Name |
| :--- | :--- | :--- | :--- |
| 🎓 **Student** | `student@scms.edu` | `password123` | Rahul Sharma (Roll: CS-2024-042) |
| 👨‍🏫 **Faculty** | `faculty@scms.edu` | `password123` | Dr. Ananya Verma (ID: FAC-CS-108) |
| 🛡️ **Admin** | `admin@scms.edu` | `password123` | Prof. R.K. Mehta (ID: ADM-001) |

*(Note: The login page also includes 1-click demo profile buttons to immediately sign in without typing!)*

---

## 🚀 Quick Start Guide (Run Locally)

### 1. Prerequisites
- **Node.js** v18+ (tested on v25)
- **npm** v9+
- *(Optional)* Local **MongoDB** running on `mongodb://127.0.0.1:27017` OR a free **MongoDB Atlas** cluster URI. *(If MongoDB is offline, SCMS automatically operates in Resilient Demo Mode using pre-populated data!)*

### 2. Start the Backend API Server
Open a terminal in the project root:
```bash
cd server
npm install
npm start
```
The server will start on: **`http://localhost:5000`**

### 3. Start the Frontend React App
Open a second terminal:
```bash
cd client
npm install
npm run dev
```
The client will start on: **`http://localhost:5173`**

Open **`http://localhost:5173`** in your browser to access the Smart Campus portal!

---

## 🌐 Production Deployment Guide

### A. Deploy Backend to Render
1. Push your repository to GitHub.
2. Sign in to [Render](https://render.com) and create a **New Web Service**.
3. Connect your GitHub repository and set:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Add Environment Variables in Render:
   - `PORT`: `5000`
   - `JWT_SECRET`: `<any_secure_random_string>`
   - `MONGO_URI`: `<your_mongodb_atlas_connection_string>`
5. Deploy the service and copy the live URL (e.g. `https://scms-backend.onrender.com`).

### B. Deploy Frontend to Vercel
1. Sign in to [Vercel](https://vercel.com) and create a **New Project**.
2. Select your repository and set:
   - **Framework Preset:** Vite
   - **Root Directory:** `client`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variable:
   - `VITE_API_URL`: `https://scms-backend.onrender.com/api` (or configure proxy in `vite.config.js`).
4. Click **Deploy**.

---

## 📁 Repository Structure
```
c:\SCMS\
├── server\
│   ├── config\db.js              # MongoDB connection & resilient fallback
│   ├── models\                   # Mongoose schemas (User, Attendance, Assignment, Notice, Event, Complaint, Timetable)
│   ├── middleware\auth.js        # JWT verifyToken and authorizeRoles
│   ├── controllers\              # REST API controllers
│   ├── routes\                   # Modular Express routes
│   ├── data\mockData.js          # Realistic demo dataset for campus
│   ├── seed.js                   # Database seeder script
│   ├── server.js                 # Express app entry point
│   └── .env                      # Server configuration
│
├── client\
│   ├── src\
│   │   ├── api\axios.js          # Axios client with JWT interceptor
│   │   ├── context\AuthContext.jsx # Global user auth & session state
│   │   ├── components\           # Navbar, Sidebar, Layout, ProtectedRoute
│   │   ├── pages\
│   │   │   ├── Login.jsx         # Unified login with 1-click viva profiles
│   │   │   ├── Register.jsx      # Student/Faculty registration
│   │   │   ├── student\StudentDashboard.jsx   # Attendance doughnut & timeline
│   │   │   ├── faculty\FacultyDashboard.jsx   # Attendance roll call & grading
│   │   │   ├── admin\AdminDashboard.jsx       # Campus KPIs & enrollment charts
│   │   │   ├── AttendancePage.jsx             # Detailed attendance report & register
│   │   │   ├── AssignmentsPage.jsx            # Project uploads & evaluation
│   │   │   ├── NoticesPage.jsx                # Official announcements board
│   │   │   ├── EventsPage.jsx                 # Campus events & 1-click registration
│   │   │   ├── ComplaintsPage.jsx             # Grievance ticket lodging & resolution
│   │   │   └── TimetablePage.jsx              # Weekly class schedule grid
│   │   ├── App.jsx               # Route definitions
│   │   └── main.jsx
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── package.json
└── README.md
```

---

## 🎓 Common FSD Mini Project Viva Questions & Answers

1. **Q: Why use JWT instead of standard session cookies?**
   - *A:* JWTs are stateless, compact, and cryptographically signed. They eliminate server-side session memory storage, making the backend horizontally scalable and seamless for single-page applications (React).

2. **Q: How does Role-Based Access Control (RBAC) work in your project?**
   - *A:* The user's role is embedded inside the signed JWT payload upon login. On the backend, an `authorizeRoles(...roles)` middleware blocks unauthorized API requests (HTTP 403 Forbidden). On the frontend, a React `<ProtectedRoute>` component conditionally renders views or redirects to the appropriate dashboard.

3. **Q: How is attendance calculated and how is the 75% shortage enforced?**
   - *A:* Attendance records are aggregated per student and per subject. The overall percentage is computed as `(Present + 0.5 * Late) / Total * 100`. If it drops below 75%, an interactive warning banner is triggered in both the dashboard and attendance report.

4. **Q: How does the application handle database unavailability?**
   - *A:* The backend implements a Resilient Mode pattern. If MongoDB is offline or disconnected, it seamlessly serves verified pre-seeded mock records without crashing, ensuring smooth demonstrations during presentations.
