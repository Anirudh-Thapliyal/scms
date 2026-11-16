const express = require('express');
const router = express.Router();
const { markAttendance, getMyAttendance, getClassAttendance } = require('../controllers/attendanceController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.post('/mark', verifyToken, authorizeRoles('faculty', 'admin'), markAttendance);
router.get('/my', verifyToken, authorizeRoles('student'), getMyAttendance);
router.get('/class', verifyToken, authorizeRoles('faculty', 'admin'), getClassAttendance);

module.exports = router;
