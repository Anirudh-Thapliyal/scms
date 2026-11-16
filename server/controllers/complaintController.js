const Complaint = require('../models/Complaint');
const { getDbStatus } = require('../config/db');
let { mockComplaints } = require('../data/mockData');

// @desc Get complaints (student gets own, faculty/admin get all)
// @route GET /api/complaints
// @access Private
exports.getComplaints = async (req, res) => {
  try {
    const isStudent = req.user.role === 'student';
    let complaints = [];

    if (getDbStatus()) {
      const query = isStudent ? { student: req.user.id } : {};
      complaints = await Complaint.find(query)
        .populate('student', 'name email rollNo department')
        .populate('resolvedBy', 'name role')
        .sort({ createdAt: -1 });
    } else {
      if (isStudent) {
        complaints = mockComplaints.filter(c => (c.student._id || c.student).toString() === req.user.id.toString());
      } else {
        complaints = mockComplaints;
      }
    }

    res.status(200).json({ success: true, count: complaints.length, complaints });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to retrieve complaints', error: error.message });
  }
};

// @desc Lodge a new complaint
// @route POST /api/complaints
// @access Student
exports.createComplaint = async (req, res) => {
  try {
    const { title, description, category, priority } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({ success: false, message: 'Title, description, and category are required.' });
    }

    const newComplaint = {
      title,
      description,
      category,
      priority: priority || 'Medium',
      student: req.user.id,
      status: 'pending',
      resolutionNote: ''
    };

    let saved = null;
    if (getDbStatus()) {
      const doc = new Complaint(newComplaint);
      saved = await doc.save();
    } else {
      saved = {
        ...newComplaint,
        _id: 'cmp_' + Date.now(),
        student: { _id: req.user.id, name: req.user.name, rollNo: req.user.rollNo, department: req.user.department },
        createdAt: new Date()
      };
      mockComplaints.unshift(saved);
    }

    res.status(201).json({ success: true, message: 'Complaint registered successfully. Ticket ID generated.', complaint: saved });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to lodge complaint', error: error.message });
  }
};

// @desc Update complaint status and resolution note
// @route PUT /api/complaints/:id/status
// @access Faculty, Admin
exports.updateComplaintStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, resolutionNote } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, message: 'Status is required.' });
    }

    if (getDbStatus()) {
      const complaint = await Complaint.findById(id);
      if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });

      complaint.status = status;
      if (resolutionNote !== undefined) complaint.resolutionNote = resolutionNote;
      if (status === 'resolved') {
        complaint.resolvedBy = req.user.id;
        complaint.resolvedAt = new Date();
      }

      await complaint.save();
    } else {
      const complaint = mockComplaints.find(c => c._id.toString() === id.toString());
      if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });

      complaint.status = status;
      if (resolutionNote !== undefined) complaint.resolutionNote = resolutionNote;
      if (status === 'resolved') {
        complaint.resolvedBy = { _id: req.user.id, name: req.user.name };
        complaint.resolvedAt = new Date();
      }
    }

    res.status(200).json({ success: true, message: 'Complaint status updated successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
