const Assignment = require('../models/Assignment');
const { getDbStatus } = require('../config/db');
const { sendNotification } = require('../utils/notifier');
let { mockAssignments } = require('../data/mockData');

// @desc Get all assignments
// @route GET /api/assignments
// @access Private
exports.getAssignments = async (req, res) => {
  try {
    let assignments = [];
    if (getDbStatus()) {
      assignments = await Assignment.find()
        .populate('faculty', 'name email department')
        .populate('submissions.student', 'name email rollNo')
        .sort({ createdAt: -1 });
    } else {
      assignments = mockAssignments;
    }

    res.status(200).json({ success: true, count: assignments.length, assignments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch assignments', error: error.message });
  }
};

// @desc Create assignment
// @route POST /api/assignments
// @access Faculty, Admin
exports.createAssignment = async (req, res) => {
  try {
    const { title, description, subject, department, semester, dueDate, totalMarks } = req.body;

    if (!title || !description || !subject || !dueDate) {
      return res.status(400).json({ success: false, message: 'Title, description, subject, and due date are required.' });
    }

    const newAssignment = {
      title,
      description,
      subject,
      department: department || req.user.department,
      semester: Number(semester) || 4,
      faculty: req.user.id,
      dueDate: new Date(dueDate),
      totalMarks: Number(totalMarks) || 100,
      submissions: []
    };

    let created = null;
    if (getDbStatus()) {
      const doc = new Assignment(newAssignment);
      created = await doc.save();
    } else {
      created = {
        ...newAssignment,
        _id: 'asg_' + Date.now(),
        faculty: { _id: req.user.id, name: req.user.name }
      };
      mockAssignments.unshift(created);
    }

    await sendNotification(req, {
      title: 'New Assignment Published',
      message: `${title} (${subject}) — Due ${new Date(dueDate).toLocaleDateString()}`,
      type: 'assignment',
      targetRole: 'student',
      link: '/assignments'
    });

    res.status(201).json({ success: true, message: 'Assignment created successfully', assignment: created });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating assignment', error: error.message });
  }
};

// @desc Submit assignment solution
// @route POST /api/assignments/:id/submit
// @access Student
exports.submitAssignment = async (req, res) => {
  try {
    const { id } = req.params;
    const { submissionText, fileUrl } = req.body;
    const studentId = req.user.id;

    if (!submissionText && !fileUrl) {
      return res.status(400).json({ success: false, message: 'Please provide either submission text or a file/repo link.' });
    }

    if (getDbStatus()) {
      const assignment = await Assignment.findById(id);
      if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found' });

      const existingIndex = assignment.submissions.findIndex(s => s.student.toString() === studentId.toString());
      const subData = {
        student: studentId,
        submissionText: submissionText || '',
        fileUrl: fileUrl || '',
        submittedAt: new Date(),
        status: new Date() > assignment.dueDate ? 'late' : 'submitted'
      };

      if (existingIndex >= 0) {
        assignment.submissions[existingIndex] = { ...assignment.submissions[existingIndex], ...subData };
      } else {
        assignment.submissions.push(subData);
      }

      await assignment.save();
    } else {
      const assignment = mockAssignments.find(a => a._id.toString() === id.toString());
      if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found' });

      const existingIndex = assignment.submissions.findIndex(s => (s.student._id || s.student).toString() === studentId.toString());
      const subData = {
        student: { _id: studentId, name: req.user.name, rollNo: req.user.rollNo },
        submissionText: submissionText || '',
        fileUrl: fileUrl || '',
        submittedAt: new Date(),
        status: 'submitted'
      };

      if (existingIndex >= 0) {
        assignment.submissions[existingIndex] = subData;
      } else {
        assignment.submissions.push(subData);
      }
    }

    res.status(200).json({ success: true, message: 'Assignment submitted successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to submit assignment', error: error.message });
  }
};

// @desc Grade a student submission
// @route POST /api/assignments/:id/grade
// @access Faculty, Admin
exports.gradeSubmission = async (req, res) => {
  try {
    const { id } = req.params;
    const { studentId, marks, feedback } = req.body;

    if (getDbStatus()) {
      const assignment = await Assignment.findById(id);
      if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found' });

      const sub = assignment.submissions.find(s => s.student.toString() === studentId.toString());
      if (!sub) return res.status(404).json({ success: false, message: 'Submission not found' });

      sub.marks = Number(marks);
      sub.feedback = feedback || '';
      sub.status = 'graded';

      await assignment.save();
    } else {
      const assignment = mockAssignments.find(a => a._id.toString() === id.toString());
      if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found' });

      const sub = assignment.submissions.find(s => (s.student._id || s.student).toString() === studentId.toString());
      if (!sub) return res.status(404).json({ success: false, message: 'Submission not found' });

      sub.marks = Number(marks);
      sub.feedback = feedback || '';
      sub.status = 'graded';
    }

    await sendNotification(req, {
      title: 'Assignment Graded',
      message: `You scored ${marks} marks${feedback ? ` — "${feedback}"` : ''}`,
      type: 'assignment',
      targetUser: studentId,
      link: '/assignments'
    });

    res.status(200).json({ success: true, message: 'Submission graded successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to grade submission', error: error.message });
  }
};
