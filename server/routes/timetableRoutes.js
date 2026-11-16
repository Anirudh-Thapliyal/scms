const express = require('express');
const router = express.Router();
const { getTimetable, updateTimetable } = require('../controllers/timetableController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.get('/', verifyToken, getTimetable);
router.post('/', verifyToken, authorizeRoles('faculty', 'admin'), updateTimetable);

module.exports = router;
