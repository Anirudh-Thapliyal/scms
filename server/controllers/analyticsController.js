const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Complaint = require('../models/Complaint');
const Assignment = require('../models/Assignment');
const Event = require('../models/Event');
const Notice = require('../models/Notice');
const { getDbStatus } = require('../config/db');
const { calculatePrediction } = require('../utils/attendancePredictor');
const {
  mockUsers,
  mockAttendance,
  mockComplaints,
  mockAssignments,
  mockEvents,
  mockNotices
} = require('../data/mockData');

// @desc Get analytics & Chart.js data tailored to user role
// @route GET /api/analytics
// @access Private
exports.getAnalytics = async (req, res) => {
  try {
    const role = req.user.role;
    const userId = req.user.id.toString();

    let users = getDbStatus() ? await User.find() : mockUsers;
    let complaints = getDbStatus() ? await Complaint.find() : mockComplaints;
    let assignments = getDbStatus() ? await Assignment.find() : mockAssignments;
    let events = getDbStatus() ? await Event.find() : mockEvents;
    let notices = getDbStatus() ? await Notice.find() : mockNotices;
    let attendance = getDbStatus() ? await Attendance.find() : mockAttendance;

    if (role === 'admin') {
      const studentCount = users.filter(u => u.role === 'student').length;
      const facultyCount = users.filter(u => u.role === 'faculty').length;
      const totalComplaints = complaints.length;
      const resolvedComplaints = complaints.filter(c => c.status === 'resolved').length;
      const pendingComplaints = complaints.filter(c => c.status === 'pending').length;
      const inProgressComplaints = complaints.filter(c => c.status === 'in-progress').length;

      // Department distribution for Bar Chart
      const deptMap = {};
      users.filter(u => u.role === 'student').forEach(u => {
        deptMap[u.department] = (deptMap[u.department] || 0) + 1;
      });

      return res.status(200).json({
        success: true,
        stats: {
          totalStudents: studentCount,
          totalFaculty: facultyCount,
          totalComplaints,
          activeEvents: events.filter(e => e.status === 'upcoming').length,
          activeNotices: notices.length
        },
        charts: {
          complaintsBreakdown: {
            labels: ['Pending', 'In Progress', 'Resolved'],
            data: [pendingComplaints, inProgressComplaints, resolvedComplaints],
            colors: ['#EF4444', '#F59E0B', '#10B981']
          },
          departmentStudents: {
            labels: Object.keys(deptMap).length ? Object.keys(deptMap) : ['Computer Science', 'Information Tech', 'Electronics', 'Mechanical'],
            data: Object.keys(deptMap).length ? Object.values(deptMap) : [42, 28, 18, 12],
            colors: ['#4F46E5', '#06B6D4', '#8B5CF6', '#EC4899']
          }
        }
      });
    } else if (role === 'faculty') {
      const myAssignments = assignments.filter(a => (a.faculty._id || a.faculty).toString() === userId);
      const totalSubmissions = myAssignments.reduce((acc, a) => acc + (a.submissions ? a.submissions.length : 0), 0);
      const gradedSubmissions = myAssignments.reduce((acc, a) => acc + (a.submissions ? a.submissions.filter(s => s.status === 'graded').length : 0), 0);

      return res.status(200).json({
        success: true,
        stats: {
          assignmentsCreated: myAssignments.length,
          totalSubmissions,
          pendingGrading: totalSubmissions - gradedSubmissions,
          upcomingEvents: events.filter(e => e.status === 'upcoming').length,
          activeNotices: notices.length
        },
        charts: {
          submissionsProgress: {
            labels: ['Graded Submissions', 'Pending Evaluation'],
            data: [gradedSubmissions, Math.max(0, totalSubmissions - gradedSubmissions)],
            colors: ['#10B981', '#F59E0B']
          }
        }
      });
    } else {
      // Student Analytics
      const myAttendance = attendance.filter(a => (a.student._id || a.student).toString() === userId);
      let present = 0;
      let absent = 0;
      let late = 0;

      const subjectStats = {};
      myAttendance.forEach(a => {
        if (!subjectStats[a.subject]) subjectStats[a.subject] = { present: 0, total: 0 };
        subjectStats[a.subject].total++;
        if (a.status === 'present') {
          present++;
          subjectStats[a.subject].present++;
        } else if (a.status === 'late') {
          late++;
          present += 0.5;
          subjectStats[a.subject].present += 0.5;
        } else {
          absent++;
        }
      });

      const totalClasses = myAttendance.length;
      const overallPercentage = totalClasses > 0 ? Math.round((present / totalClasses) * 100) : 85;
      const attendancePrediction = calculatePrediction(present, totalClasses, 0.75);

      const myComplaints = complaints.filter(c => (c.student._id || c.student).toString() === userId);
      const registeredEvents = events.filter(e => (e.registeredStudents || []).some(s => s.toString() === userId));

      return res.status(200).json({
        success: true,
        stats: {
          attendancePercentage: overallPercentage,
          attendancePrediction,
          totalClasses,
          pendingAssignments: assignments.length,
          registeredEvents: registeredEvents.length,
          myComplaints: myComplaints.length
        },
        charts: {
          attendanceDoughnut: {
            labels: ['Present', 'Absent', 'Late'],
            data: totalClasses > 0 ? [Math.floor(present), absent, late] : [14, 2, 1],
            colors: ['#10B981', '#EF4444', '#F59E0B']
          },
          subjectPercentages: {
            labels: Object.keys(subjectStats).length ? Object.keys(subjectStats) : ['Full Stack Dev', 'DBMS', 'OS', 'Networks'],
            data: Object.keys(subjectStats).length 
              ? Object.values(subjectStats).map(s => Math.round((s.present / s.total) * 100))
              : [100, 75, 80, 75],
            colors: ['#4F46E5', '#06B6D4', '#8B5CF6', '#10B981']
          }
        }
      });
    }
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch analytics', error: error.message });
  }
};
