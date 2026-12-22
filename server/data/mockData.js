const bcrypt = require('bcryptjs');

// Pre-hashed password for "password123"
const DEFAULT_HASH = bcrypt.hashSync('password123', 10);

const mockUsers = [
  {
    _id: '65e000000000000000000001',
    name: 'Rahul Sharma',
    email: 'student@scms.edu',
    password: DEFAULT_HASH,
    role: 'student',
    department: 'Computer Science',
    rollNo: 'CS-2024-042',
    semester: 4,
    phone: '+91 9876543210'
  },
  {
    _id: '65e000000000000000000002',
    name: 'Dr. Ananya Verma',
    email: 'faculty@scms.edu',
    password: DEFAULT_HASH,
    role: 'faculty',
    department: 'Computer Science',
    employeeId: 'FAC-CS-108',
    phone: '+91 9876501234'
  },
  {
    _id: '65e000000000000000000003',
    name: 'Prof. R.K. Mehta',
    email: 'admin@scms.edu',
    password: DEFAULT_HASH,
    role: 'admin',
    department: 'Administration',
    employeeId: 'ADM-001',
    phone: '+91 9811223344'
  },
  {
    _id: '65e000000000000000000004',
    name: 'Priya Patel',
    email: 'priya@scms.edu',
    password: DEFAULT_HASH,
    role: 'student',
    department: 'Computer Science',
    rollNo: 'CS-2024-043',
    semester: 4,
    phone: '+91 9822334455'
  },
  {
    _id: '65e000000000000000000005',
    name: 'Aman Gupta',
    email: 'aman@scms.edu',
    password: DEFAULT_HASH,
    role: 'student',
    department: 'Information Technology',
    rollNo: 'IT-2024-015',
    semester: 4,
    phone: '+91 9833445566'
  }
];

const mockNotices = [
  {
    _id: '65e100000000000000000001',
    title: 'Mid-Semester Examination Schedule Announced',
    content: 'The mid-term exams for Semester 4 & 6 will commence from March 20th. Please verify your hall tickets on the student portal.',
    category: 'Exam',
    priority: 'High',
    author: { _id: '65e000000000000000000003', name: 'Prof. R.K. Mehta', role: 'admin' },
    targetRole: 'all',
    department: 'All',
    pinned: true,
    createdAt: new Date(Date.now() - 86400000 * 2)
  },
  {
    _id: '65e100000000000000000002',
    title: 'Smart India Hackathon 2026 - Campus Internal Round',
    content: 'Internal screening for SIH 2026 will be held on Saturday in the CS Auditorium. Teams of 6 are invited to register before Thursday.',
    category: 'Event',
    priority: 'Medium',
    author: { _id: '65e000000000000000000002', name: 'Dr. Ananya Verma', role: 'faculty' },
    targetRole: 'student',
    department: 'Computer Science',
    pinned: true,
    createdAt: new Date(Date.now() - 86400000 * 3)
  },
  {
    _id: '65e100000000000000000003',
    title: 'Central Library Extended Hours During Exams',
    content: 'The central campus library will remain open until 11:00 PM on all weekdays during the examination month.',
    category: 'Academic',
    priority: 'Low',
    author: { _id: '65e000000000000000000003', name: 'Prof. R.K. Mehta', role: 'admin' },
    targetRole: 'all',
    department: 'All',
    pinned: false,
    createdAt: new Date(Date.now() - 86400000 * 5)
  },
  {
    _id: '65e100000000000000000004',
    title: 'Urgent: Submit FSD Mini Project Topic Proposals',
    content: 'All 4th semester CS students must upload their Full Stack Development mini project abstract before the upcoming deadline.',
    category: 'Urgent',
    priority: 'Urgent',
    author: { _id: '65e000000000000000000002', name: 'Dr. Ananya Verma', role: 'faculty' },
    targetRole: 'student',
    department: 'Computer Science',
    pinned: false,
    createdAt: new Date(Date.now() - 86400000 * 1)
  }
];

const mockEvents = [
  {
    _id: '65e200000000000000000001',
    title: 'TechX 2026: Annual Campus Tech Fest',
    description: 'A 3-day premier technical festival featuring coding marathons, robotics battles, web3 hackathon, and guest lectures from industry leads.',
    category: 'Technical',
    date: new Date(Date.now() + 86400000 * 7),
    time: '09:30 AM',
    venue: 'Main Campus Convention Hall & Labs',
    organizer: 'IEEE & CS Student Chapters',
    maxParticipants: 350,
    registeredStudents: ['65e000000000000000000001', '65e000000000000000000004'],
    status: 'upcoming'
  },
  {
    _id: '65e200000000000000000002',
    title: 'Workshop: Modern Cloud Computing & DevOps',
    description: 'Hands-on practical session covering Docker containers, CI/CD pipelines, and cloud hosting with Render and Vercel.',
    category: 'Workshop',
    date: new Date(Date.now() + 86400000 * 12),
    time: '02:00 PM',
    venue: 'Advanced Computing Lab 3',
    organizer: 'Department of Computer Science',
    maxParticipants: 60,
    registeredStudents: ['65e000000000000000000001'],
    status: 'upcoming'
  },
  {
    _id: '65e200000000000000000003',
    title: 'Inter-College Football Tournament 2026',
    description: 'Annual sports tournament with 16 competing collegiate teams. Refreshments and trophies for winners.',
    category: 'Sports',
    date: new Date(Date.now() + 86400000 * 16),
    time: '04:00 PM',
    venue: 'University Sports Complex Ground',
    organizer: 'Sports Committee',
    maxParticipants: 200,
    registeredStudents: [],
    status: 'upcoming'
  }
];

const mockAssignments = [
  {
    _id: '65e300000000000000000001',
    title: 'Smart Campus Management System - FSD Mini Project',
    description: 'Implement a complete MERN stack web app with JWT authentication, role-based dashboards, and Chart.js analytics.',
    subject: 'Full Stack Development',
    department: 'Computer Science',
    semester: 4,
    faculty: { _id: '65e000000000000000000002', name: 'Dr. Ananya Verma' },
    dueDate: new Date(Date.now() + 86400000 * 5),
    totalMarks: 100,
    submissions: [
      {
        student: { _id: '65e000000000000000000001', name: 'Rahul Sharma', rollNo: 'CS-2024-042' },
        submissionText: 'Completed GitHub repo and live Vercel deployment link: https://github.com/scms-demo/smart-campus',
        fileUrl: 'https://github.com/scms-demo/smart-campus',
        submittedAt: new Date(Date.now() - 86400000 * 1),
        marks: 95,
        feedback: 'Excellent implementation of role-based dashboards and Chart.js analytics!',
        status: 'graded'
      }
    ]
  },
  {
    _id: '65e300000000000000000002',
    title: 'Database Normalization & Indexing Assignment',
    description: 'Perform BCNF normalization on the given college schema and create execution plans with compound indexes in MongoDB.',
    subject: 'Database Management Systems',
    department: 'Computer Science',
    semester: 4,
    faculty: { _id: '65e000000000000000000002', name: 'Dr. Ananya Verma' },
    dueDate: new Date(Date.now() + 86400000 * 3),
    totalMarks: 50,
    submissions: []
  },
  {
    _id: '65e300000000000000000003',
    title: 'CPU Scheduling Algorithms Simulator',
    description: 'Write a C++/Node.js program to calculate Average Waiting Time and Turnaround Time for Round Robin and Priority scheduling.',
    subject: 'Operating Systems',
    department: 'Computer Science',
    semester: 4,
    faculty: { _id: '65e000000000000000000002', name: 'Dr. Ananya Verma' },
    dueDate: new Date(Date.now() - 86400000 * 2),
    totalMarks: 50,
    submissions: []
  }
];

const mockAttendance = [
  // Subject: Full Stack Development
  { _id: '65e400000000000000000001', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Full Stack Development', date: new Date(Date.now() - 86400000 * 4), status: 'present', department: 'Computer Science', semester: 4 },
  { _id: '65e400000000000000000002', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Full Stack Development', date: new Date(Date.now() - 86400000 * 3), status: 'present', department: 'Computer Science', semester: 4 },
  { _id: '65e400000000000000000003', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Full Stack Development', date: new Date(Date.now() - 86400000 * 2), status: 'present', department: 'Computer Science', semester: 4 },
  { _id: '65e400000000000000000004', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Full Stack Development', date: new Date(Date.now() - 86400000 * 1), status: 'present', department: 'Computer Science', semester: 4 },
  // Subject: Database Management Systems
  { _id: '65e400000000000000000005', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Database Management Systems', date: new Date(Date.now() - 86400000 * 4), status: 'present', department: 'Computer Science', semester: 4 },
  { _id: '65e400000000000000000006', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Database Management Systems', date: new Date(Date.now() - 86400000 * 3), status: 'absent', department: 'Computer Science', semester: 4 },
  { _id: '65e400000000000000000007', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Database Management Systems', date: new Date(Date.now() - 86400000 * 2), status: 'present', department: 'Computer Science', semester: 4 },
  { _id: '65e400000000000000000008', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Database Management Systems', date: new Date(Date.now() - 86400000 * 1), status: 'present', department: 'Computer Science', semester: 4 },
  // Subject: Operating Systems
  { _id: '65e400000000000000000009', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Operating Systems', date: new Date(Date.now() - 86400000 * 4), status: 'present', department: 'Computer Science', semester: 4 },
  { _id: '65e400000000000000000010', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Operating Systems', date: new Date(Date.now() - 86400000 * 3), status: 'present', department: 'Computer Science', semester: 4 },
  { _id: '65e400000000000000000011', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Operating Systems', date: new Date(Date.now() - 86400000 * 2), status: 'late', department: 'Computer Science', semester: 4 },
  { _id: '65e400000000000000000012', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Operating Systems', date: new Date(Date.now() - 86400000 * 1), status: 'present', department: 'Computer Science', semester: 4 },
  // Subject: Computer Networks
  { _id: '65e400000000000000000013', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Computer Networks', date: new Date(Date.now() - 86400000 * 4), status: 'present', department: 'Computer Science', semester: 4 },
  { _id: '65e400000000000000000014', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Computer Networks', date: new Date(Date.now() - 86400000 * 3), status: 'present', department: 'Computer Science', semester: 4 },
  { _id: '65e400000000000000000015', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Computer Networks', date: new Date(Date.now() - 86400000 * 2), status: 'absent', department: 'Computer Science', semester: 4 },
  { _id: '65e400000000000000000016', student: '65e000000000000000000001', faculty: '65e000000000000000000002', subject: 'Computer Networks', date: new Date(Date.now() - 86400000 * 1), status: 'present', department: 'Computer Science', semester: 4 }
];

const mockComplaints = [
  {
    _id: '65e500000000000000000001',
    title: 'Hostel Block B - Wi-Fi Access Point Frequent Disconnections',
    description: 'The Wi-Fi router on the 2nd floor of Hostel B keeps dropping packets and rebooting during study hours (8 PM - 11 PM).',
    category: 'Hostel',
    student: { _id: '65e000000000000000000001', name: 'Rahul Sharma', rollNo: 'CS-2024-042', department: 'Computer Science' },
    status: 'in-progress',
    priority: 'High',
    resolutionNote: 'IT maintenance ticket #419 assigned to network technician. Hardware replacement scheduled.',
    resolvedBy: { _id: '65e000000000000000000003', name: 'Prof. R.K. Mehta' },
    createdAt: new Date(Date.now() - 86400000 * 3)
  },
  {
    _id: '65e500000000000000000002',
    title: 'Lab 204 Overhead Projector Color Distortion',
    description: 'The projector in Lab 204 displays a heavy yellow tint making code slides unreadable from the back rows.',
    category: 'Infrastructure',
    student: { _id: '65e000000000000000000004', name: 'Priya Patel', rollNo: 'CS-2024-043', department: 'Computer Science' },
    status: 'resolved',
    priority: 'Medium',
    resolutionNote: 'HDMI cable and lamp replacement completed by AV team on Monday.',
    resolvedBy: { _id: '65e000000000000000000003', name: 'Prof. R.K. Mehta' },
    resolvedAt: new Date(Date.now() - 86400000 * 1),
    createdAt: new Date(Date.now() - 86400000 * 6)
  },
  {
    _id: '65e500000000000000000003',
    title: 'Canteen Water Dispenser Filter Service Needed',
    description: 'The water purifier on the ground floor cafeteria tastes uncleaned and needs urgent filter replacement.',
    category: 'Canteen',
    student: { _id: '65e000000000000000000005', name: 'Aman Gupta', rollNo: 'IT-2024-015', department: 'Information Technology' },
    status: 'pending',
    priority: 'High',
    resolutionNote: '',
    createdAt: new Date(Date.now() - 86400000 * 1)
  }
];

const mockTimetable = [
  {
    _id: '65e600000000000000000001',
    department: 'Computer Science',
    semester: 4,
    day: 'Monday',
    slots: [
      { timeSlot: '09:00 AM - 10:00 AM', subject: 'Full Stack Development', facultyName: 'Dr. Ananya Verma', room: 'LH-101', type: 'Lecture' },
      { timeSlot: '10:00 AM - 11:00 AM', subject: 'Database Management Systems', facultyName: 'Prof. S. Rao', room: 'LH-101', type: 'Lecture' },
      { timeSlot: '11:15 AM - 01:15 PM', subject: 'FSD Lab (React & Node.js)', facultyName: 'Dr. Ananya Verma', room: 'CS Lab 2', type: 'Lab' },
      { timeSlot: '02:00 PM - 03:00 PM', subject: 'Operating Systems', facultyName: 'Dr. V. Kapoor', room: 'LH-103', type: 'Lecture' }
    ]
  },
  {
    _id: '65e600000000000000000002',
    department: 'Computer Science',
    semester: 4,
    day: 'Tuesday',
    slots: [
      { timeSlot: '09:00 AM - 10:00 AM', subject: 'Operating Systems', facultyName: 'Dr. V. Kapoor', room: 'LH-103', type: 'Lecture' },
      { timeSlot: '10:00 AM - 11:00 AM', subject: 'Computer Networks', facultyName: 'Prof. N. Sen', room: 'LH-101', type: 'Lecture' },
      { timeSlot: '11:15 AM - 01:15 PM', subject: 'DBMS Lab (MongoDB & SQL)', facultyName: 'Prof. S. Rao', room: 'CS Lab 1', type: 'Lab' },
      { timeSlot: '02:00 PM - 03:00 PM', subject: 'Full Stack Development', facultyName: 'Dr. Ananya Verma', room: 'LH-101', type: 'Lecture' }
    ]
  },
  {
    _id: '65e600000000000000000003',
    department: 'Computer Science',
    semester: 4,
    day: 'Wednesday',
    slots: [
      { timeSlot: '09:00 AM - 10:00 AM', subject: 'Computer Networks', facultyName: 'Prof. N. Sen', room: 'LH-101', type: 'Lecture' },
      { timeSlot: '10:00 AM - 11:00 AM', subject: 'Database Management Systems', facultyName: 'Prof. S. Rao', room: 'LH-101', type: 'Lecture' },
      { timeSlot: '11:15 AM - 12:15 PM', subject: 'Full Stack Development', facultyName: 'Dr. Ananya Verma', room: 'LH-101', type: 'Lecture' },
      { timeSlot: '01:30 PM - 03:30 PM', subject: 'OS Lab (Linux & C)', facultyName: 'Dr. V. Kapoor', room: 'CS Lab 3', type: 'Lab' }
    ]
  },
  {
    _id: '65e600000000000000000004',
    department: 'Computer Science',
    semester: 4,
    day: 'Thursday',
    slots: [
      { timeSlot: '09:00 AM - 10:00 AM', subject: 'Full Stack Development', facultyName: 'Dr. Ananya Verma', room: 'LH-101', type: 'Lecture' },
      { timeSlot: '10:00 AM - 11:00 AM', subject: 'Operating Systems', facultyName: 'Dr. V. Kapoor', room: 'LH-103', type: 'Lecture' },
      { timeSlot: '11:15 AM - 01:15 PM', subject: 'Project Mentorship & Code Review', facultyName: 'Dr. Ananya Verma', room: 'Seminar Hall', type: 'Tutorial' }
    ]
  },
  {
    _id: '65e600000000000000000005',
    department: 'Computer Science',
    semester: 4,
    day: 'Friday',
    slots: [
      { timeSlot: '09:00 AM - 10:00 AM', subject: 'Database Management Systems', facultyName: 'Prof. S. Rao', room: 'LH-101', type: 'Lecture' },
      { timeSlot: '10:00 AM - 11:00 AM', subject: 'Computer Networks', facultyName: 'Prof. N. Sen', room: 'LH-101', type: 'Lecture' },
      { timeSlot: '11:15 AM - 01:15 PM', subject: 'Campus Club & Innovation Hours', facultyName: 'Prof. R.K. Mehta', room: 'Activity Center', type: 'Tutorial' }
    ]
  }
];

module.exports = {
  mockUsers,
  mockNotices,
  mockEvents,
  mockAssignments,
  mockAttendance,
  mockComplaints,
  mockTimetable
};
