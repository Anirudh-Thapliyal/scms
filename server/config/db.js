const mongoose = require('mongoose');

let isConnected = false;

const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/scms';
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    isConnected = true;
    console.log(`✅ MongoDB Connected successfully: ${mongoose.connection.host}`);
  } catch (err) {
    console.warn(`⚠️  MongoDB connection error: ${err.message}`);
    console.warn(`ℹ️  Running in Resilient Mode. You can connect a local MongoDB instance or set MONGO_URI in .env (e.g. MongoDB Atlas).`);
  }
};

const getDbStatus = () => isConnected;

module.exports = { connectDB, getDbStatus };
