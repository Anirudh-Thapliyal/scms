const Notification = require('../models/Notification');
const { getDbStatus } = require('../config/db');

// In-memory store for Resilient Mode (when MongoDB is offline)
const memoryNotifications = [
  {
    _id: 'notif_welcome_1',
    title: 'Real-Time Notifications Enabled',
    message: 'You will now receive instant campus alerts for notices, assignments, grades, attendance, and complaints.',
    type: 'system',
    targetRole: 'all',
    targetUser: null,
    link: '/notices',
    readBy: [],
    createdAt: new Date(Date.now() - 60000 * 15)
  }
];

function isVisibleToUser(notif, user) {
  const userId = user.id.toString();
  if (notif.targetUser) {
    return notif.targetUser.toString() === userId;
  }
  return notif.targetRole === 'all' || notif.targetRole === user.role;
}

function serializeForUser(notif, userId) {
  const plain = notif.toObject ? notif.toObject() : notif;
  const readBy = plain.readBy || [];
  return {
    _id: plain._id.toString(),
    title: plain.title,
    message: plain.message,
    type: plain.type,
    targetRole: plain.targetRole,
    targetUser: plain.targetUser ? plain.targetUser.toString() : null,
    link: plain.link || '',
    read: readBy.includes(userId.toString()),
    createdAt: plain.createdAt
  };
}

/**
 * Persist a notification and push it in real time via Socket.io.
 * Safe to call even if `req.app` or `io` is absent (e.g., in unit tests).
 */
async function sendNotification(req, payload) {
  const {
    title,
    message,
    type = 'system',
    targetRole = 'all',
    targetUser = null,
    link = ''
  } = payload;

  let saved = null;
  if (getDbStatus()) {
    const doc = new Notification({
      title,
      message,
      type,
      targetRole: targetUser ? 'all' : targetRole,
      targetUser: targetUser || null,
      link,
      readBy: []
    });
    saved = await doc.save();
  } else {
    saved = {
      _id: 'notif_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title,
      message,
      type,
      targetRole: targetUser ? 'all' : targetRole,
      targetUser: targetUser ? targetUser.toString() : null,
      link,
      readBy: [],
      createdAt: new Date()
    };
    memoryNotifications.unshift(saved);
    if (memoryNotifications.length > 100) memoryNotifications.pop();
  }

  const io = req?.app?.get?.('io');
  if (io) {
    const outgoing = serializeForUser(saved, '');
    if (targetUser) {
      io.to(`user:${targetUser.toString()}`).emit('notification:new', outgoing);
    } else if (targetRole && targetRole !== 'all') {
      io.to(`role:${targetRole}`).emit('notification:new', outgoing);
    } else {
      io.emit('notification:new', outgoing);
    }
  }

  return saved;
}

module.exports = {
  memoryNotifications,
  isVisibleToUser,
  serializeForUser,
  sendNotification
};
