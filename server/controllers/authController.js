const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getDbStatus } = require('../config/db');
let { mockUsers } = require('../data/mockData');

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      department: user.department,
      rollNo: user.rollNo || '',
      employeeId: user.employeeId || '',
      semester: user.semester || 4
    },
    process.env.JWT_SECRET || 'scms_super_secret_jwt_key_2026',
    { expiresIn: '7d' }
  );
};

// @desc Login user & return JWT token
// @route POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password.' });
    }

    let user = null;
    if (getDbStatus()) {
      user = await User.findOne({ email: email.toLowerCase() });
    } else {
      user = mockUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        rollNo: user.rollNo,
        employeeId: user.employeeId,
        semester: user.semester
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error during login', error: error.message });
  }
};

// @desc Register a new user
// @route POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password, role, department, rollNo, employeeId, semester, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }

    let existing = null;
    if (getDbStatus()) {
      existing = await User.findOne({ email: email.toLowerCase() });
    } else {
      existing = mockUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    }

    if (existing) {
      return res.status(400).json({ success: false, message: 'User with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUserObj = {
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: role || 'student',
      department: department || 'Computer Science',
      rollNo: rollNo || '',
      employeeId: employeeId || '',
      semester: Number(semester) || 4,
      phone: phone || ''
    };

    let savedUser = null;
    if (getDbStatus()) {
      const userDoc = new User(newUserObj);
      savedUser = await userDoc.save();
    } else {
      savedUser = { ...newUserObj, _id: 'mock_' + Date.now() };
      mockUsers.push(savedUser);
    }

    const token = generateToken(savedUser);

    res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      token,
      user: {
        id: savedUser._id,
        name: savedUser.name,
        email: savedUser.email,
        role: savedUser.role,
        department: savedUser.department,
        rollNo: savedUser.rollNo,
        employeeId: savedUser.employeeId,
        semester: savedUser.semester
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Server error during registration', error: error.message });
  }
};

// @desc Get current authenticated user profile
// @route GET /api/auth/me
exports.getMe = async (req, res) => {
  try {
    let user = null;
    if (getDbStatus()) {
      user = await User.findById(req.user.id).select('-password');
    } else {
      user = mockUsers.find(u => u._id.toString() === req.user.id.toString());
      if (user) {
        const { password, ...rest } = user;
        user = rest;
      }
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.status(200).json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc Get all users (Admin only)
// @route GET /api/auth/users
exports.getAllUsers = async (req, res) => {
  try {
    let users = [];
    if (getDbStatus()) {
      users = await User.find().select('-password').sort({ createdAt: -1 });
    } else {
      users = mockUsers.map(({ password, ...u }) => u);
    }
    res.status(200).json({ success: true, count: users.length, users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
