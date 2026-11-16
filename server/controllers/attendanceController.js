const Attendance = require('../models/Attendance');
const User = require('../models/User');
const { getDbStatus } = require('../config/db');
let { mockAttendance, mockUsers } = require('../data/mockData');

// @desc Mark attendance for a batch of students
// @route POST /api/attendance/mark
// @access Faculty, Admin
exports.markAttendance = async (req, res) => {
  try {
    const { subject, department, semester, date, records } = req.body;

    if (!subject || !records || !Array.isArray(records)) {
      return res.status(400).json({ success: false, message: 'Subject and records array are required.' });
    }

    const attendanceDate = date ? new Date(date) : new Date();

    if (getDbStatus()) {
      const bulkOps = records.map(r => ({
        updateOne: {
          filter: {
            student: r.studentId,
            subject,
            date: {
              $gte: new Date(attendanceDate.setHours(0, 0, 0, 0)),
              $lte: new Date(attendanceDate.setHours(23, 59, 59, 999))
            }
          },
          update: {
            $set: {
              student: r.studentId,
              faculty: req.user.id,
              subject,
              date: attendanceDate,
              status: r.status || 'present',
              department: department || req.user.department,
              semester: Number(semester) || 4
            }
          },
          upsert: true
        }
      }));

      await Attendance.bulkWrite(bulkOps);
    } else {
      records.forEach(r => {
        const existingIndex = mockAttendance.findIndex(a => 
          a.student.toString() === r.studentId.toString() &&
          a.subject === subject &&
          new Date(a.date).toDateString() === new Date(attendanceDate).toDateString()
        );

        const newRec = {
          _id: 'att_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
          student: r.studentId,
          faculty: req.user.id,
          subject,
          date: attendanceDate,
          status: r.status || 'present',
          department: department || req.user.department,
          semester: Number(semester) || 4
        };

        if (existingIndex >= 0) {
          mockAttendance[existingIndex] = { ...mockAttendance[existingIndex], status: r.status };
        } else {
          mockAttendance.push(newRec);
        }
      });
    }

    res.status(200).json({ success: true, message: `Attendance marked successfully for ${records.length} students.` });
  } catch (error) {
    console.error('Mark attendance error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark attendance', error: error.message });
  }
};

// @desc Get attendance summary for logged-in student
// @route GET /api/attendance/my
// @access Student
exports.getMyAttendance = async (req, res) => {
  try {
    const studentId = req.user.id;
    let records = [];

    if (getDbStatus()) {
      records = await Attendance.find({ student: studentId }).sort({ date: -1 });
    } else {
      records = mockAttendance.filter(a => a.student.toString() === studentId.toString());
    }

    // Calculate subject-wise breakdown & overall percentage
    const subjectStats = {};
    let totalClasses = records.length;
    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;

    records.forEach(r => {
      if (!subjectStats[r.subject]) {
        subjectStats[r.subject] = { total: 0, present: 0, absent: 0, late: 0 };
      }
      subjectStats[r.subject].total++;
      if (r.status === 'present') {
        subjectStats[r.subject].present++;
        presentCount++;
      } else if (r.status === 'late') {
        subjectStats[r.subject].late++;
        lateCount++;
        // Count late as half or present for calculation
        presentCount += 0.5;
      } else {
        subjectStats[r.subject].absent++;
        absentCount++;
      }
    });

    const subjectBreakdown = Object.keys(subjectStats).map(subject => {
      const item = subjectStats[subject];
      const percentage = item.total > 0 ? Math.round(((item.present + item.late * 0.5) / item.total) * 100) : 0;
      return {
        subject,
        total: item.total,
        present: item.present,
        absent: item.absent,
        late: item.late,
        percentage,
        isShortage: percentage < 75
      };
    });

    const overallPercentage = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 100;

    res.status(200).json({
      success: true,
      data: {
        totalClasses,
        presentCount: Math.floor(presentCount),
        absentCount,
        lateCount,
        overallPercentage,
        isShortage: overallPercentage < 75,
        subjectBreakdown,
        recentLogs: records.slice(0, 10)
      }
    });
  } catch (error) {
    console.error('Get my attendance error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve attendance', error: error.message });
  }
};

// @desc Get class attendance list for faculty
// @route GET /api/attendance/class
// @access Faculty, Admin
exports.getClassAttendance = async (req, res) => {
  try {
    const { subject, department, semester } = req.query;
    let students = [];

    if (getDbStatus()) {
      students = await User.find({ 
        role: 'student', 
        ...(department && { department }),
        ...(semester && { semester: Number(semester) })
      }).select('name email rollNo department semester');
    } else {
      students = mockUsers
        .filter(u => u.role === 'student')
        .map(u => ({ _id: u._id, name: u.name, email: u.email, rollNo: u.rollNo, department: u.department, semester: u.semester }));
    }

    res.status(200).json({ success: true, count: students.length, students });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
