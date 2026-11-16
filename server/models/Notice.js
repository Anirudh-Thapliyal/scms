const mongoose = require('mongoose');

const noticeSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  content: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['Academic', 'Exam', 'Event', 'Urgent', 'General'], 
    default: 'General' 
  },
  priority: { 
    type: String, 
    enum: ['Low', 'Medium', 'High', 'Urgent'], 
    default: 'Medium' 
  },
  author: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  targetRole: { 
    type: String, 
    enum: ['all', 'student', 'faculty'], 
    default: 'all' 
  },
  department: { type: String, default: 'All' },
  pinned: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Notice', noticeSchema);
