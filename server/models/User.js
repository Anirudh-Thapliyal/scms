const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['student', 'faculty', 'admin'], 
    default: 'student' 
  },
  department: { type: String, required: true, default: 'Computer Science' },
  rollNo: { type: String, default: '' },        // For students (e.g. CS-2024-042)
  employeeId: { type: String, default: '' },    // For faculty/admin (e.g. FAC-108)
  semester: { type: Number, default: 4 },      // For students
  phone: { type: String, default: '' },
  avatar: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
