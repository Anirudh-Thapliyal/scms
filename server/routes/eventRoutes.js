const express = require('express');
const router = express.Router();
const { getEvents, createEvent, registerForEvent, cancelRegistration } = require('../controllers/eventController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.get('/', verifyToken, getEvents);
router.post('/', verifyToken, authorizeRoles('faculty', 'admin'), createEvent);
router.post('/:id/register', verifyToken, authorizeRoles('student'), registerForEvent);
router.post('/:id/cancel', verifyToken, authorizeRoles('student'), cancelRegistration);

module.exports = router;
