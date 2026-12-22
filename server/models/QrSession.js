const mongoose = require('mongoose');

const markedStudentSchema = new mongoose.Schema({
  student: { type: String, required: true },
  name: { type: String, required: true },
  rollNo: { type: String, default: '' },
  department: { type: String, default: '' },
  markedAt: { type: Date, default: Date.now }
}, { _id: false });

const qrSessionSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true },
  subject: { type: String, required: true },
  department: { type: String, required: true },
  semester: { type: Number, required: true, default: 4 },
  faculty: { type: String, required: true },
  facultyName: { type: String, default: '' },
  secret: { type: String, required: true },
  rotationSeconds: { type: Number, default: 20 },
  active: { type: Boolean, default: true },
  startedAt: { type: Date, default: Date.now },
  endedAt: { type: Date, default: null },
  markedStudents: [markedStudentSchema]
}, { timestamps: true });

module.exports = mongoose.model('QrSession', qrSessionSchema);
