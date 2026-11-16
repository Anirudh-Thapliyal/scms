const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema({
  timeSlot: { type: String, required: true }, // e.g. "09:00 AM - 10:00 AM"
  subject: { type: String, required: true },
  facultyName: { type: String, required: true },
  room: { type: String, required: true },
  type: { type: String, enum: ['Lecture', 'Lab', 'Tutorial'], default: 'Lecture' }
});

const timetableSchema = new mongoose.Schema({
  department: { type: String, required: true },
  semester: { type: Number, required: true },
  day: { 
    type: String, 
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], 
    required: true 
  },
  slots: [slotSchema]
}, { timestamps: true });

timetableSchema.index({ department: 1, semester: 1, day: 1 }, { unique: true });

module.exports = mongoose.model('Timetable', timetableSchema);
