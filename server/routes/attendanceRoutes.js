const express = require('express');
const router = express.Router();
const {
  markAttendance,
  getMyAttendance,
  getClassAttendance,
  startQrSession,
  getActiveQrSession,
  getQrSessionToken,
  markAttendanceByQr,
  stopQrSession
} = require('../controllers/attendanceController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.post('/mark', verifyToken, authorizeRoles('faculty', 'admin'), markAttendance);
router.get('/my', verifyToken, authorizeRoles('student'), getMyAttendance);
router.get('/class', verifyToken, authorizeRoles('faculty', 'admin'), getClassAttendance);

// Dynamic Anti-Proxy QR Attendance routes
router.post('/qr/start', verifyToken, authorizeRoles('faculty', 'admin'), startQrSession);
router.get('/qr/active', verifyToken, authorizeRoles('faculty', 'admin'), getActiveQrSession);
router.get('/qr/:sessionId/token', verifyToken, authorizeRoles('faculty', 'admin'), getQrSessionToken);
router.post('/qr/mark', verifyToken, authorizeRoles('student'), markAttendanceByQr);
router.post('/qr/:sessionId/stop', verifyToken, authorizeRoles('faculty', 'admin'), stopQrSession);

module.exports = router;
