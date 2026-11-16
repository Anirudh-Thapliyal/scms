const Event = require('../models/Event');
const { getDbStatus } = require('../config/db');
let { mockEvents } = require('../data/mockData');

// @desc Get all events
// @route GET /api/events
// @access Private
exports.getEvents = async (req, res) => {
  try {
    let events = [];
    if (getDbStatus()) {
      events = await Event.find().sort({ date: 1 });
    } else {
      events = mockEvents;
    }

    const currentUserId = req.user.id.toString();
    const enrichedEvents = events.map(e => {
      const regList = (e.registeredStudents || []).map(id => id.toString());
      return {
        ...(e.toObject ? e.toObject() : e),
        isRegistered: regList.includes(currentUserId),
        participantCount: regList.length
      };
    });

    res.status(200).json({ success: true, count: enrichedEvents.length, events: enrichedEvents });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch events', error: error.message });
  }
};

// @desc Create new campus event
// @route POST /api/events
// @access Faculty, Admin
exports.createEvent = async (req, res) => {
  try {
    const { title, description, category, date, time, venue, organizer, maxParticipants } = req.body;

    if (!title || !description || !date || !venue) {
      return res.status(400).json({ success: false, message: 'Title, description, date, and venue are required.' });
    }

    const newEvent = {
      title,
      description,
      category: category || 'Technical',
      date: new Date(date),
      time: time || '10:00 AM',
      venue,
      organizer: organizer || req.user.name,
      createdBy: req.user.id,
      maxParticipants: Number(maxParticipants) || 100,
      registeredStudents: [],
      status: 'upcoming'
    };

    let saved = null;
    if (getDbStatus()) {
      const doc = new Event(newEvent);
      saved = await doc.save();
    } else {
      saved = { ...newEvent, _id: 'evt_' + Date.now() };
      mockEvents.push(saved);
    }

    res.status(201).json({ success: true, message: 'Event created successfully', event: saved });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create event', error: error.message });
  }
};

// @desc Register current student for an event
// @route POST /api/events/:id/register
// @access Student
exports.registerForEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id;

    if (getDbStatus()) {
      const event = await Event.findById(id);
      if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

      if (event.registeredStudents.some(s => s.toString() === studentId.toString())) {
        return res.status(400).json({ success: false, message: 'Already registered for this event.' });
      }

      if (event.registeredStudents.length >= event.maxParticipants) {
        return res.status(400).json({ success: false, message: 'Event is fully booked.' });
      }

      event.registeredStudents.push(studentId);
      await event.save();
    } else {
      const event = mockEvents.find(e => e._id.toString() === id.toString());
      if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

      const regList = event.registeredStudents.map(s => s.toString());
      if (regList.includes(studentId.toString())) {
        return res.status(400).json({ success: false, message: 'Already registered for this event.' });
      }

      event.registeredStudents.push(studentId);
    }

    res.status(200).json({ success: true, message: 'Successfully registered for event!' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to register', error: error.message });
  }
};

// @desc Cancel registration
// @route POST /api/events/:id/cancel
// @access Student
exports.cancelRegistration = async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id;

    if (getDbStatus()) {
      const event = await Event.findById(id);
      if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

      event.registeredStudents = event.registeredStudents.filter(s => s.toString() !== studentId.toString());
      await event.save();
    } else {
      const event = mockEvents.find(e => e._id.toString() === id.toString());
      if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

      event.registeredStudents = event.registeredStudents.filter(s => s.toString() !== studentId.toString());
    }

    res.status(200).json({ success: true, message: 'Registration cancelled.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
