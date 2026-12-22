# Smart Campus Management System (SCMS)

> **A Centralized Full-Stack Web Platform for Higher Education Institutions**  
> *Academic Mini Project for Full Stack Development (FSD)*

---

## 📌 Problem Statement
Campus activities in higher education institutions are often managed across disparate, disconnected systems and manual paperwork. Students, faculty members, and administrators face significant friction in accessing information, tracking attendance, submitting course assignments, staying notified about events, and getting grievances resolved.

## 🎯 Proposed Solution
A centralized, responsive, **real-time** web platform providing unified access to everyday college operations with **strict Role-Based Access Control (RBAC)** across three primary stakeholders:
- 🎓 **Students:** Dynamic QR / 6-digit live attendance check-in, smart **75% attendance predictor**, assignment submissions, class timetable, campus event registration, notice board, and grievance ticket tracking.
- 👨‍🏫 **Faculty:** **Anti-proxy rotating QR attendance** with live check-in feed, manual attendance roll call, assignment publishing, grading with feedback, class schedule overview, and department announcements.
- 🛡️ **Administrators:** Campus-wide analytics (department enrollment & grievance resolution via Chart.js), user directory management, live QR check-in oversight, and master campus alerts.

### ⭐ Standout Features
1. **Dynamic QR Attendance (Anti-Proxy):** Faculty starts a live session that generates a cryptographically signed QR code and 6-digit PIN rotating every **20 seconds** via `HMAC-SHA256` (with a 3s boundary grace window). Prevents screenshot sharing and duplicate check-ins (`409 Conflict`), streams live check-ins to the faculty screen, and supports optional auto-mark absent on session close. Students can scan with their camera (`html5-qrcode`) or enter the rotating 6-digit code.
2. **Real-Time Notifications (`Socket.io`):** JWT-authenticated WebSocket server pushing instant bell badge updates, unread dropdown lists, and floating toast alerts whenever notices are posted, assignments are published/graded, grievances change status, or live attendance starts/updates.
3. **Smart 75% Attendance Predictor:** Calculates exact per-subject and overall safe-zone or recovery advice (`late = 0.5` credit):
   - Safe zone (≥ 75%): *"Safe — you can miss X more classes"*
   - Shortage zone (< 75%): *"Attend next Y classes in a row to reach 75%"*

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide Icons, Axios |
| **Charts & Analytics** | Chart.js (`react-chartjs-2`) |
| **Real-Time Engine** | Socket.io / `socket.io-client` (JWT-authenticated rooms) |
| **QR & Scanning** | `qrcode.react` (SVG QR generator) & `html5-qrcode` (camera scanner) |
| **Backend** | Node.js, Express.js (REST API + HTTP/WebSocket Server) |
| **Database** | MongoDB with Mongoose ODM (includes Resilient Mode & Seeder) |
| **Authentication** | JSON Web Tokens (JWT), `bcryptjs` password hashing & Node `crypto` HMAC |
| **Deployment Target** | Vercel (Client SPA) + Render (Node.js API + WebSockets) + MongoDB Atlas |

---

## 🔄 Basic Working Flow
```
Login ➔ Role Verification (JWT) ➔ Personalized Dashboard ➔ Manage/View Activities ➔ Database ➔ Real-Time Socket.io Alerts & Analytics
```

1. **Login:** Student, faculty, or admin logs into the portal using email and password (or 1-click viva demo buttons).
2. **Role Verification:** Server verifies credentials, signs a JWT containing the user's role and identity, guards REST routes, and authenticates the Socket.io handshake.
3. **Dashboard:** Dynamically loads role-tailored KPI stats, 75% attendance predictor, schedules, and Chart.js visualizations.
4. **Activities:** Launch/scan rotating QR attendance, manage assignments, notices, campus events, and grievance tickets.
5. **Database:** Information is persisted in MongoDB with Mongoose schemas and compound indexes (with automatic Resilient Mode fallback).
6. **Real-Time Updates:** Instant Socket.io push notifications, toast popups, live unread bell counter, and live QR check-in feeds.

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

### 2. Start the Backend API + Socket.io Server
```bash
cd server
npm install
npm start
```
The server starts on: **`http://localhost:5000`**

*(Optional: With MongoDB running, seed the database once using `npm run seed` inside `server/`.)*

### 3. Start the Frontend React App
Open a second terminal:
```bash
cd client
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

### 4. Best Live Demo Flow (2 Windows Side by Side)
1. Open a **normal window** → log in as **Faculty** → open **Attendance** → click **Start Live QR Session**.
2. Open an **Incognito window** → log in as **Student** → watch the live **Socket.io toast alert** pop up → go to **Attendance** → enter the rotating **6-digit code** (or scan QR).
3. Watch the student appear **live without refreshing** in the Faculty window while the Student's **75% attendance predictor** updates instantly.
4. Try submitting the same code again (blocked with `409 Conflict`) or wait 20s for the code to rotate (old code rejected).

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
5. Deploy and copy the live URL (e.g. `https://scms-backend.onrender.com`).

### B. Deploy Frontend to Vercel
1. Sign in to [Vercel](https://vercel.com) and create a **New Project**.
2. Select your repository and set:
   - **Framework Preset:** Vite
   - **Root Directory:** `client`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variable (see `client/.env.example`):
   - `VITE_API_URL`: `https://scms-backend.onrender.com` *(automatically targets `<url>/api` for Axios and `<url>` for Socket.io)*
4. Click **Deploy**.

---

## 📁 Repository Structure
```
c:\SCMS\
├── server\
│   ├── config\db.js                  # MongoDB connection & resilient fallback
│   ├── models\                       # User, Attendance, Assignment, Notice, Event, Complaint, Timetable, QrSession, Notification
│   ├── middleware\auth.js            # JWT verifyToken and authorizeRoles
│   ├── utils\
│   │   ├── attendancePredictor.js    # Safe-zone / recovery 75% math calculator
│   │   └── notifier.js               # Persistent + Socket.io real-time dispatcher
│   ├── controllers\                  # REST API + Live QR + Notifications controllers
│   ├── routes\                       # Modular Express routes
│   ├── data\mockData.js              # Realistic demo dataset for campus
│   ├── seed.js                       # Database seeder script
│   ├── server.js                     # Express + Socket.io (JWT-auth) entry point
│   └── .env                          # Server configuration
│
├── client\
│   ├── src\
│   │   ├── api\axios.js              # Axios client (VITE_API_URL aware) + JWT interceptor
│   │   ├── context\
│   │   │   ├── AuthContext.jsx       # Global user auth & session state
│   │   │   └── NotificationContext.jsx # Socket.io client, unread alerts & toast queue
│   │   ├── components\               # Navbar (live bell), Sidebar, Layout (toasts), ProtectedRoute
│   │   ├── pages\
│   │   │   ├── Login.jsx             # Unified login with 1-click viva profiles
│   │   │   ├── Register.jsx          # Student/Faculty registration
│   │   │   ├── student\StudentDashboard.jsx   # Attendance doughnut, bar & predictor KPI
│   │   │   ├── faculty\FacultyDashboard.jsx   # Quick QR launch, roll call & grading
│   │   │   ├── admin\AdminDashboard.jsx       # Campus KPIs & enrollment charts
│   │   │   ├── AttendancePage.jsx             # Live rotating QR, camera scanner & 75% predictor
│   │   │   ├── AssignmentsPage.jsx            # Project uploads & evaluation
│   │   │   ├── NoticesPage.jsx                # Official announcements board
│   │   │   ├── EventsPage.jsx                 # Campus events & 1-click registration
│   │   │   ├── ComplaintsPage.jsx             # Grievance ticket lodging & resolution
│   │   │   └── TimetablePage.jsx              # Weekly class schedule grid
│   │   ├── App.jsx                   # Route definitions
│   │   └── main.jsx
│   ├── .env.example                  # Deployment environment template
│   ├── vite.config.js                # /api and /socket.io dev proxies
│   └── tailwind.config.js
│
├── package.json
└── README.md
```

---

## 🎓 Common FSD Mini Project Viva Questions & Answers

1. **Q: How does your anti-proxy QR attendance prevent screenshot sharing?**
   - *A:* Each live session has a random server secret. Every 20 seconds, the server derives a fresh 6-digit code using `HMAC-SHA256(secret, floor(timestamp / 20s))`. Old screenshots expire automatically, and duplicate check-ins from the same student are rejected with `409 Conflict`.

2. **Q: How are real-time Socket.io notifications secured?**
   - *A:* Before a WebSocket connection is accepted, an `io.use(...)` middleware verifies the client's JWT token. Each authenticated socket joins isolated rooms (`user:<id>` and `role:<role>`), so personal alerts (like graded marks or attendance) only reach the intended user.

3. **Q: What is the math behind the 75% attendance predictor?**
   - *A:* Letting `A = present + 0.5 × late` and `T = total`:
     - If `A / T ≥ 0.75` (Safe zone): max classes you can miss is `floor((4A - 3T) / 3)`.
     - If `A / T < 0.75` (Shortage zone): consecutive classes needed to hit 75% is `ceil(3T - 4A)`.

4. **Q: How does Role-Based Access Control (RBAC) work in your project?**
   - *A:* The user's role is embedded inside the signed JWT payload upon login. On the backend, an `authorizeRoles(...roles)` middleware blocks unauthorized API requests (`403 Forbidden`). On the frontend, `<ProtectedRoute>` guards views and redirects users to their role dashboard.

5. **Q: How does the application handle database unavailability?**
   - *A:* The backend implements a Resilient Mode pattern. If MongoDB is offline, it seamlessly falls back to in-memory stores pre-seeded with realistic demo data—so REST APIs, QR sessions, and notifications all continue working smoothly during presentations.
