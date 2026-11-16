const express = require('express');
const router = express.Router();
const { getAnalytics } = require('../controllers/analyticsController');
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, getAnalytics);

module.exports = router;
