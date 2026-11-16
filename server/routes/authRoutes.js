const express = require('express');
const router = express.Router();
const { login, register, getMe, getAllUsers } = require('../controllers/authController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.post('/login', login);
router.post('/register', register);
router.get('/me', verifyToken, getMe);
router.get('/users', verifyToken, authorizeRoles('admin'), getAllUsers);

module.exports = router;
