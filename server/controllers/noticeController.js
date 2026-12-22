const Notice = require('../models/Notice');
const { getDbStatus } = require('../config/db');
const { sendNotification } = require('../utils/notifier');
let { mockNotices } = require('../data/mockData');

// @desc Get all notices (filtered by user role)
// @route GET /api/notices
// @access Private
exports.getNotices = async (req, res) => {
  try {
    const userRole = req.user.role;
    let notices = [];

    if (getDbStatus()) {
      notices = await Notice.find({
        $or: [{ targetRole: 'all' }, { targetRole: userRole }]
      })
      .populate('author', 'name role department')
      .sort({ pinned: -1, createdAt: -1 });
    } else {
      notices = mockNotices.filter(n => n.targetRole === 'all' || n.targetRole === userRole);
    }

    res.status(200).json({ success: true, count: notices.length, notices });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch notices', error: error.message });
  }
};

// @desc Create a notice
// @route POST /api/notices
// @access Faculty, Admin
exports.createNotice = async (req, res) => {
  try {
    const { title, content, category, priority, targetRole, department, pinned } = req.body;

    if (!title || !content) {
      return res.status(400).json({ success: false, message: 'Title and content are required.' });
    }

    const newNotice = {
      title,
      content,
      category: category || 'General',
      priority: priority || 'Medium',
      author: req.user.id,
      targetRole: targetRole || 'all',
      department: department || 'All',
      pinned: Boolean(pinned)
    };

    let saved = null;
    if (getDbStatus()) {
      const doc = new Notice(newNotice);
      saved = await doc.save();
    } else {
      saved = {
        ...newNotice,
        _id: 'not_' + Date.now(),
        author: { _id: req.user.id, name: req.user.name, role: req.user.role },
        createdAt: new Date()
      };
      if (saved.pinned) {
        mockNotices.unshift(saved);
      } else {
        mockNotices.push(saved);
      }
    }

    await sendNotification(req, {
      title: `New ${newNotice.category} Notice`,
      message: `${title} — posted by ${req.user.name}`,
      type: 'notice',
      targetRole: newNotice.targetRole || 'all',
      link: '/notices'
    });

    res.status(201).json({ success: true, message: 'Notice posted successfully', notice: saved });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to post notice', error: error.message });
  }
};

// @desc Delete notice
// @route DELETE /api/notices/:id
// @access Faculty (author only), Admin
exports.deleteNotice = async (req, res) => {
  try {
    const { id } = req.params;

    if (getDbStatus()) {
      const notice = await Notice.findById(id);
      if (!notice) return res.status(404).json({ success: false, message: 'Notice not found' });

      // Admin can delete any, faculty only their own
      if (req.user.role !== 'admin' && notice.author.toString() !== req.user.id.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized to delete this notice' });
      }

      await Notice.findByIdAndDelete(id);
    } else {
      const idx = mockNotices.findIndex(n => n._id.toString() === id.toString());
      if (idx === -1) return res.status(404).json({ success: false, message: 'Notice not found' });
      mockNotices.splice(idx, 1);
    }

    res.status(200).json({ success: true, message: 'Notice deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete notice', error: error.message });
  }
};
