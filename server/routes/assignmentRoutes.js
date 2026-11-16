const express = require('express');
const router = express.Router();
const { getAssignments, createAssignment, submitAssignment, gradeSubmission } = require('../controllers/assignmentController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.get('/', verifyToken, getAssignments);
router.post('/', verifyToken, authorizeRoles('faculty', 'admin'), createAssignment);
router.post('/:id/submit', verifyToken, authorizeRoles('student'), submitAssignment);
router.post('/:id/grade', verifyToken, authorizeRoles('faculty', 'admin'), gradeSubmission);

module.exports = router;
