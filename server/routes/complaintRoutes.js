const express = require('express');
const router = express.Router();
const { getComplaints, createComplaint, updateComplaintStatus } = require('../controllers/complaintController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.get('/', verifyToken, getComplaints);
router.post('/', verifyToken, authorizeRoles('student'), createComplaint);
router.put('/:id/status', verifyToken, authorizeRoles('faculty', 'admin'), updateComplaintStatus);

module.exports = router;
