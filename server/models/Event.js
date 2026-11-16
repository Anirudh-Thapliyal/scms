const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['Cultural', 'Technical', 'Sports', 'Workshop', 'Seminar', 'Other'], 
    default: 'Technical' 
  },
  date: { type: Date, required: true },
  time: { type: String, required: true, default: '10:00 AM' },
  venue: { type: String, required: true },
  organizer: { type: String, required: true },
  createdBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  maxParticipants: { type: Number, default: 100 },
  registeredStudents: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  }],
  status: { 
    type: String, 
    enum: ['upcoming', 'ongoing', 'completed', 'cancelled'], 
    default: 'upcoming' 
  }
}, { timestamps: true });

module.exports = mongoose.model('Event', eventSchema);
