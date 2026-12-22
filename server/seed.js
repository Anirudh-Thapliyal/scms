require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Notice = require('./models/Notice');
const Event = require('./models/Event');
const Assignment = require('./models/Assignment');
const Attendance = require('./models/Attendance');
const Complaint = require('./models/Complaint');
const Timetable = require('./models/Timetable');
const {
  mockUsers,
  mockNotices,
  mockEvents,
  mockAssignments,
  mockAttendance,
  mockComplaints,
  mockTimetable
} = require('./data/mockData');

const seedData = async () => {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/scms';
    await mongoose.connect(uri);
    console.log('Connected to MongoDB for database seeding...');

    // Clear existing collections
    await User.deleteMany();
    await Notice.deleteMany();
    await Event.deleteMany();
    await Assignment.deleteMany();
    await Attendance.deleteMany();
    await Complaint.deleteMany();
    await Timetable.deleteMany();
    console.log('Cleared existing collections.');

    // Normalize embedded mock objects into raw ObjectId strings for Mongoose refs
    const toId = (val) => (val && typeof val === 'object' ? val._id : val);

    // Seed Users
    const insertedUsers = await User.insertMany(mockUsers);
    console.log(`Seeded ${insertedUsers.length} users.`);

    // Seed Notices
    const noticesToInsert = mockNotices.map(n => ({ ...n, author: toId(n.author) }));
    await Notice.insertMany(noticesToInsert);
    console.log(`Seeded ${noticesToInsert.length} notices.`);

    // Seed Events
    await Event.insertMany(mockEvents);
    console.log(`Seeded ${mockEvents.length} events.`);

    // Seed Assignments
    const assignmentsToInsert = mockAssignments.map(a => ({
      ...a,
      faculty: toId(a.faculty),
      submissions: (a.submissions || []).map(s => ({ ...s, student: toId(s.student) }))
    }));
    await Assignment.insertMany(assignmentsToInsert);
    console.log(`Seeded ${assignmentsToInsert.length} assignments.`);

    // Seed Attendance
    await Attendance.insertMany(mockAttendance);
    console.log(`Seeded ${mockAttendance.length} attendance records.`);

    // Seed Complaints
    const complaintsToInsert = mockComplaints.map(c => ({
      ...c,
      student: toId(c.student),
      ...(c.resolvedBy ? { resolvedBy: toId(c.resolvedBy) } : {})
    }));
    await Complaint.insertMany(complaintsToInsert);
    console.log(`Seeded ${complaintsToInsert.length} complaints.`);

    // Seed Timetable
    await Timetable.insertMany(mockTimetable);
    console.log(`Seeded ${mockTimetable.length} timetable day schedules.`);

    console.log('🎉 Database seeding completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding error:', err);
    process.exit(1);
  }
};

seedData();
