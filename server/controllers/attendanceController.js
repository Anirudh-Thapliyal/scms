const crypto = require('crypto');
const Attendance = require('../models/Attendance');
const QrSession = require('../models/QrSession');
const User = require('../models/User');
const { getDbStatus } = require('../config/db');
const { calculatePrediction } = require('../utils/attendancePredictor');
const { sendNotification } = require('../utils/notifier');
let { mockAttendance, mockUsers } = require('../data/mockData');

const ROTATION_SECONDS = 20;
const GRACE_MS = 3000;
const memoryQrSessions = new Map();

function deriveCode(secret, windowIndex) {
  const hmac = crypto.createHmac('sha256', secret).update(String(windowIndex)).digest();
  const num = hmac.readUInt32BE(0) % 1000000;
  return String(num).padStart(6, '0');
}

function getCurrentTokenInfo(session, nowMs = Date.now()) {
  const rot = session.rotationSeconds || ROTATION_SECONDS;
  const periodMs = rot * 1000;
  const windowIndex = Math.floor(nowMs / periodMs);
  const code = deriveCode(session.secret, windowIndex);
  const elapsedMs = nowMs % periodMs;
  const secondsLeft = Math.max(1, rot - Math.floor(elapsedMs / 1000));
  const qrPayload = JSON.stringify({ t: 'SCMS_QR', sid: session.sessionId, code });
  return {
    sessionId: session.sessionId,
    subject: session.subject,
    department: session.department,
    semester: session.semester,
    facultyName: session.facultyName,
    active: session.active,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    rotationSeconds: rot,
    code,
    qrPayload,
    secondsLeft,
    expiresAt: (windowIndex + 1) * periodMs,
    markedCount: (session.markedStudents || []).length,
    markedStudents: session.markedStudents || []
  };
}

function isValidCode(session, submittedCode, nowMs = Date.now()) {
  const cleanCode = String(submittedCode || '').trim();
  if (!/^\d{6}$/.test(cleanCode)) return false;
  const rot = session.rotationSeconds || ROTATION_SECONDS;
  const periodMs = rot * 1000;
  const windowIndex = Math.floor(nowMs / periodMs);
  const currentCode = deriveCode(session.secret, windowIndex);
  if (cleanCode === currentCode) return true;
  // Allow short grace window immediately after rotation so submissions at t=19.8s succeed
  if (nowMs % periodMs < GRACE_MS && windowIndex > 0) {
    return cleanCode === deriveCode(session.secret, windowIndex - 1);
  }
  return false;
}

async function upsertSingleAttendance(studentId, facultyId, subject, department, semester, status, date = new Date()) {
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);

  if (getDbStatus()) {
    await Attendance.findOneAndUpdate(
      { student: studentId, subject, date: { $gte: dayStart, $lte: dayEnd } },
      {
        $set: {
          student: studentId,
          faculty: facultyId,
          subject,
          date,
          status,
          department,
          semester: Number(semester) || 4
        }
      },
      { upsert: true, new: true }
    );
  } else {
    const existingIndex = mockAttendance.findIndex(a =>
      a.student.toString() === studentId.toString() &&
      a.subject === subject &&
      new Date(a.date).toDateString() === new Date(date).toDateString()
    );
    const newRec = {
      _id: 'att_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      student: studentId,
      faculty: facultyId,
      subject,
      date,
      status,
      department,
      semester: Number(semester) || 4
    };
    if (existingIndex >= 0) {
      mockAttendance[existingIndex] = { ...mockAttendance[existingIndex], status };
    } else {
      mockAttendance.push(newRec);
    }
  }
}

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
    const dayStart = new Date(attendanceDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(attendanceDate);
    dayEnd.setHours(23, 59, 59, 999);

    if (getDbStatus()) {
      const bulkOps = records.map(r => ({
        updateOne: {
          filter: {
            student: r.studentId,
            subject,
            date: { $gte: dayStart, $lte: dayEnd }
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
      for (const r of records) {
        await upsertSingleAttendance(
          r.studentId,
          req.user.id,
          subject,
          department || req.user.department,
          semester,
          r.status || 'present',
          attendanceDate
        );
      }
    }

    // Emit live attendance update notification to each student
    await Promise.all(
      records.map(r =>
        sendNotification(req, {
          title: `Attendance Updated: ${subject}`,
          message: `You were marked ${(r.status || 'present').toUpperCase()} by ${req.user.name}.`,
          type: 'attendance',
          targetUser: r.studentId,
          link: '/attendance'
        })
      )
    );

    res.status(200).json({ success: true, message: `Attendance marked successfully for ${records.length} students.` });
  } catch (error) {
    console.error('Mark attendance error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark attendance', error: error.message });
  }
};

// @desc Get attendance summary + 75% predictor for logged-in student
// @route GET /api/attendance/my
// @access Student
exports.getMyAttendance = async (req, res) => {
  try {
    const studentId = req.user.id;
    let records = [];

    if (getDbStatus()) {
      records = await Attendance.find({ student: studentId }).sort({ date: -1 });
    } else {
      records = mockAttendance
        .filter(a => a.student.toString() === studentId.toString())
        .sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    // Calculate subject-wise breakdown & overall percentage
    const subjectStats = {};
    let totalClasses = records.length;
    let presentCredits = 0;
    let lateCount = 0;
    let absentCount = 0;

    records.forEach(r => {
      if (!subjectStats[r.subject]) {
        subjectStats[r.subject] = { total: 0, present: 0, absent: 0, late: 0 };
      }
      subjectStats[r.subject].total++;
      if (r.status === 'present') {
        subjectStats[r.subject].present++;
        presentCredits++;
      } else if (r.status === 'late') {
        subjectStats[r.subject].late++;
        lateCount++;
        presentCredits += 0.5;
      } else {
        subjectStats[r.subject].absent++;
        absentCount++;
      }
    });

    const subjectBreakdown = Object.keys(subjectStats).map(subject => {
      const item = subjectStats[subject];
      const attendedCredits = item.present + item.late * 0.5;
      const percentage = item.total > 0 ? Math.round((attendedCredits / item.total) * 100) : 0;
      const prediction = calculatePrediction(attendedCredits, item.total, 0.75);
      return {
        subject,
        total: item.total,
        present: item.present,
        absent: item.absent,
        late: item.late,
        percentage,
        isShortage: percentage < 75,
        prediction
      };
    });

    const overallPercentage = totalClasses > 0 ? Math.round((presentCredits / totalClasses) * 100) : 100;
    const overallPrediction = calculatePrediction(presentCredits, totalClasses, 0.75);

    res.status(200).json({
      success: true,
      data: {
        totalClasses,
        presentCount: Math.floor(presentCredits),
        absentCount,
        lateCount,
        overallPercentage,
        isShortage: overallPercentage < 75,
        overallPrediction,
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
    const { department, semester } = req.query;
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

// @desc Start a live rotating QR attendance session
// @route POST /api/attendance/qr/start
// @access Faculty, Admin
exports.startQrSession = async (req, res) => {
  try {
    const { subject, department, semester } = req.body;
    if (!subject) {
      return res.status(400).json({ success: false, message: 'Subject is required to start a QR session.' });
    }

    const sessionId = 'qr_' + crypto.randomBytes(6).toString('hex');
    const secret = crypto.randomBytes(24).toString('hex');
    const sessionData = {
      sessionId,
      subject,
      department: department || req.user.department || 'Computer Science',
      semester: Number(semester) || 4,
      faculty: req.user.id.toString(),
      facultyName: req.user.name || 'Faculty',
      secret,
      rotationSeconds: ROTATION_SECONDS,
      active: true,
      startedAt: new Date(),
      endedAt: null,
      markedStudents: []
    };

    if (getDbStatus()) {
      // Close any previously active session for this faculty
      await QrSession.updateMany(
        { faculty: req.user.id.toString(), active: true },
        { $set: { active: false, endedAt: new Date() } }
      );
      const doc = new QrSession(sessionData);
      await doc.save();
    } else {
      for (const [, s] of memoryQrSessions) {
        if (s.faculty === req.user.id.toString() && s.active) {
          s.active = false;
          s.endedAt = new Date();
        }
      }
      memoryQrSessions.set(sessionId, sessionData);
    }

    // Notify students in real time that live QR attendance has opened
    await sendNotification(req, {
      title: `Live QR Attendance Started`,
      message: `${subject} (Sem ${sessionData.semester}) — Scan or enter the live 6-digit code now!`,
      type: 'qr',
      targetRole: 'student',
      link: '/attendance'
    });

    res.status(201).json({
      success: true,
      message: 'Live QR attendance session started.',
      session: getCurrentTokenInfo(sessionData)
    });
  } catch (error) {
    console.error('Start QR session error:', error);
    res.status(500).json({ success: false, message: 'Failed to start QR session', error: error.message });
  }
};

// @desc Get current faculty's active QR session (if any)
// @route GET /api/attendance/qr/active
// @access Faculty, Admin
exports.getActiveQrSession = async (req, res) => {
  try {
    let session = null;
    if (getDbStatus()) {
      session = await QrSession.findOne({ faculty: req.user.id.toString(), active: true }).sort({ startedAt: -1 });
    } else {
      for (const [, s] of memoryQrSessions) {
        if (s.faculty === req.user.id.toString() && s.active) {
          session = s;
          break;
        }
      }
    }

    if (!session) {
      return res.status(200).json({ success: true, session: null });
    }

    res.status(200).json({
      success: true,
      session: getCurrentTokenInfo(session)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load active session', error: error.message });
  }
};

// @desc Get refreshed rotating code & live check-in list for an active QR session
// @route GET /api/attendance/qr/:sessionId/token
// @access Faculty, Admin
exports.getQrSessionToken = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = getDbStatus()
      ? await QrSession.findOne({ sessionId })
      : memoryQrSessions.get(sessionId);

    if (!session) {
      return res.status(404).json({ success: false, message: 'QR session not found.' });
    }

    res.status(200).json({
      success: true,
      session: getCurrentTokenInfo(session)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to refresh QR token', error: error.message });
  }
};

// @desc Student marks attendance by scanning QR payload or entering 6-digit rotating code
// @route POST /api/attendance/qr/mark
// @access Student
exports.markAttendanceByQr = async (req, res) => {
  try {
    let { sessionId, code, qrPayload } = req.body;

    if (qrPayload) {
      try {
        const parsed = typeof qrPayload === 'string' ? JSON.parse(qrPayload) : qrPayload;
        if (parsed.t === 'SCMS_QR') {
          sessionId = parsed.sid;
          code = parsed.code;
        }
      } catch (e) {
        return res.status(400).json({ success: false, message: 'Invalid QR code format.' });
      }
    }

    const cleanCode = String(code || '').trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 6-digit code or scan the live QR.' });
    }

    const nowMs = Date.now();
    let session = null;

    if (sessionId) {
      session = getDbStatus()
        ? await QrSession.findOne({ sessionId, active: true })
        : memoryQrSessions.get(sessionId);
      if (session && !session.active) session = null;
      if (!session) {
        return res.status(404).json({ success: false, message: 'QR session has ended or does not exist.' });
      }
      if (!isValidCode(session, cleanCode, nowMs)) {
        return res.status(400).json({ success: false, message: 'Code expired or incorrect. Please scan the latest QR code.' });
      }
    } else {
      // Allow manual 6-digit code entry without sessionId during laptop demos
      const activeSessions = getDbStatus()
        ? await QrSession.find({ active: true })
        : Array.from(memoryQrSessions.values()).filter(s => s.active);

      session = activeSessions.find(s => isValidCode(s, cleanCode, nowMs)) || null;
      if (!session) {
        return res.status(400).json({ success: false, message: 'No active session matches this code (it may have expired).' });
      }
    }

    const studentId = req.user.id.toString();
    const alreadyMarked = (session.markedStudents || []).some(m => m.student === studentId);
    if (alreadyMarked) {
      return res.status(409).json({
        success: false,
        message: `You are already marked present for ${session.subject}.`
      });
    }

    const entry = {
      student: studentId,
      name: req.user.name,
      rollNo: req.user.rollNo || '',
      department: req.user.department || session.department,
      markedAt: new Date()
    };

    session.markedStudents.push(entry);
    if (getDbStatus()) {
      await session.save();
    }

    await upsertSingleAttendance(
      studentId,
      session.faculty,
      session.subject,
      session.department,
      session.semester,
      'present',
      new Date()
    );

    // Real-time push to faculty & admin live check-in feed
    const io = req?.app?.get?.('io');
    if (io) {
      const eventData = {
        sessionId: session.sessionId,
        subject: session.subject,
        student: entry,
        markedCount: session.markedStudents.length
      };
      io.to(`user:${session.faculty}`).emit('qr:checkin', eventData);
      io.to('role:admin').emit('qr:checkin', eventData);
    }

    await sendNotification(req, {
      title: `Present Marked via QR`,
      message: `Checked in to ${session.subject} (${entry.markedAt.toLocaleTimeString()}).`,
      type: 'attendance',
      targetUser: studentId,
      link: '/attendance'
    });

    res.status(200).json({
      success: true,
      message: `Attendance marked PRESENT for ${session.subject}!`,
      subject: session.subject,
      markedAt: entry.markedAt
    });
  } catch (error) {
    console.error('Mark QR attendance error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark QR attendance', error: error.message });
  }
};

// @desc Stop an active QR attendance session (optionally mark remaining students absent)
// @route POST /api/attendance/qr/:sessionId/stop
// @access Faculty, Admin
exports.stopQrSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { markRestAbsent = false } = req.body || {};

    const session = getDbStatus()
      ? await QrSession.findOne({ sessionId })
      : memoryQrSessions.get(sessionId);

    if (!session) {
      return res.status(404).json({ success: false, message: 'QR session not found.' });
    }

    session.active = false;
    session.endedAt = new Date();
    if (getDbStatus()) {
      await session.save();
    }

    let absentMarked = 0;
    if (markRestAbsent) {
      const presentIds = new Set((session.markedStudents || []).map(m => m.student));
      const allStudents = getDbStatus()
        ? await User.find({ role: 'student' }).select('_id name department semester')
        : mockUsers.filter(u => u.role === 'student');

      for (const stu of allStudents) {
        const sid = stu._id.toString();
        if (!presentIds.has(sid)) {
          await upsertSingleAttendance(
            sid,
            session.faculty,
            session.subject,
            session.department,
            session.semester,
            'absent',
            new Date()
          );
          absentMarked++;
        }
      }
    }

    const io = req?.app?.get?.('io');
    if (io) {
      io.to(`user:${session.faculty}`).emit('qr:ended', { sessionId: session.sessionId });
    }

    res.status(200).json({
      success: true,
      message: markRestAbsent
        ? `Session closed. ${session.markedStudents.length} present, ${absentMarked} marked absent.`
        : `Session closed. ${session.markedStudents.length} student(s) checked in.`,
      presentCount: session.markedStudents.length,
      absentMarked
    });
  } catch (error) {
    console.error('Stop QR session error:', error);
    res.status(500).json({ success: false, message: 'Failed to stop QR session', error: error.message });
  }
};
