const Notification = require('../models/Notification');
const { getDbStatus } = require('../config/db');
const {
  memoryNotifications,
  isVisibleToUser,
  serializeForUser
} = require('../utils/notifier');

// @desc Get notifications for logged-in user
// @route GET /api/notifications
// @access Private
exports.getNotifications = async (req, res) => {
  try {
    const userId = req.user.id.toString();
    let list = [];

    if (getDbStatus()) {
      const docs = await Notification.find({
        $or: [
          { targetUser: userId },
          { targetUser: null, targetRole: 'all' },
          { targetUser: null, targetRole: req.user.role }
        ]
      })
        .sort({ createdAt: -1 })
        .limit(40);
      list = docs.map(d => serializeForUser(d, userId));
    } else {
      list = memoryNotifications
        .filter(n => isVisibleToUser(n, req.user))
        .slice(0, 40)
        .map(n => serializeForUser(n, userId));
    }

    const unreadCount = list.filter(n => !n.read).length;

    res.status(200).json({
      success: true,
      unreadCount,
      notifications: list
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load notifications', error: error.message });
  }
};

// @desc Mark a single notification as read
// @route PUT /api/notifications/:id/read
// @access Private
exports.markAsRead = async (req, res) => {
  try {
    const userId = req.user.id.toString();
    const { id } = req.params;

    if (getDbStatus()) {
      const notif = await Notification.findById(id);
      if (!notif) return res.status(404).json({ success: false, message: 'Notification not found' });
      if (!notif.readBy.includes(userId)) {
        notif.readBy.push(userId);
        await notif.save();
      }
    } else {
      const notif = memoryNotifications.find(n => n._id.toString() === id.toString());
      if (!notif) return res.status(404).json({ success: false, message: 'Notification not found' });
      if (!notif.readBy.includes(userId)) notif.readBy.push(userId);
    }

    res.status(200).json({ success: true, message: 'Marked as read' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update notification', error: error.message });
  }
};

// @desc Mark all notifications as read for current user
// @route PUT /api/notifications/read-all
// @access Private
exports.markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id.toString();

    if (getDbStatus()) {
      await Notification.updateMany(
        {
          $or: [
            { targetUser: userId },
            { targetUser: null, targetRole: 'all' },
            { targetUser: null, targetRole: req.user.role }
          ]
        },
        { $addToSet: { readBy: userId } }
      );
    } else {
      memoryNotifications.forEach(n => {
        if (isVisibleToUser(n, req.user) && !n.readBy.includes(userId)) {
          n.readBy.push(userId);
        }
      });
    }

    res.status(200).json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to mark notifications read', error: error.message });
  }
};
