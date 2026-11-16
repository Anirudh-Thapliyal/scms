const express = require('express');
const router = express.Router();
const { getNotices, createNotice, deleteNotice } = require('../controllers/noticeController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

router.get('/', verifyToken, getNotices);
router.post('/', verifyToken, authorizeRoles('faculty', 'admin'), createNotice);
router.delete('/:id', verifyToken, authorizeRoles('faculty', 'admin'), deleteNotice);

module.exports = router;
