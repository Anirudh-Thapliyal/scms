const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  message: { type: String, required: true },
  type: {
    type: String,
    enum: ['notice', 'assignment', 'attendance', 'complaint', 'event', 'qr', 'system'],
    default: 'system'
  },
  targetRole: {
    type: String,
    enum: ['all', 'student', 'faculty', 'admin'],
    default: 'all'
  },
  targetUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  link: { type: String, default: '' },
  readBy: [{ type: String }]
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
