const Timetable = require('../models/Timetable');
const { getDbStatus } = require('../config/db');
let { mockTimetable } = require('../data/mockData');

// @desc Get timetable for department & semester
// @route GET /api/timetable
// @access Private
exports.getTimetable = async (req, res) => {
  try {
    const department = req.query.department || req.user.department || 'Computer Science';
    const semester = Number(req.query.semester) || req.user.semester || 4;

    let schedule = [];
    if (getDbStatus()) {
      schedule = await Timetable.find({ department, semester });
    } else {
      schedule = mockTimetable.filter(t => t.department === department && t.semester === semester);
    }

    res.status(200).json({ success: true, count: schedule.length, schedule });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to retrieve timetable', error: error.message });
  }
};

// @desc Create or update timetable day schedule
// @route POST /api/timetable
// @access Admin, Faculty
exports.updateTimetable = async (req, res) => {
  try {
    const { department, semester, day, slots } = req.body;

    if (!department || !semester || !day || !slots) {
      return res.status(400).json({ success: false, message: 'Department, semester, day, and slots are required.' });
    }

    if (getDbStatus()) {
      const updated = await Timetable.findOneAndUpdate(
        { department, semester: Number(semester), day },
        { department, semester: Number(semester), day, slots },
        { upsert: true, new: true }
      );
      return res.status(200).json({ success: true, message: 'Timetable updated successfully', timetable: updated });
    } else {
      const idx = mockTimetable.findIndex(t => t.department === department && t.semester === Number(semester) && t.day === day);
      const newEntry = {
        _id: 'tt_' + Date.now(),
        department,
        semester: Number(semester),
        day,
        slots
      };
      if (idx >= 0) {
        mockTimetable[idx] = newEntry;
      } else {
        mockTimetable.push(newEntry);
      }
      return res.status(200).json({ success: true, message: 'Timetable updated successfully', timetable: newEntry });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
