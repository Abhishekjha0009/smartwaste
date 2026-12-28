import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../config/jwt.js';

// Helper to sign JWT Token
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRE || '30d'
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  try {
    const { name, password, role, phone, assignedZone } = req.body;
    const email = req.body.email?.trim().toLowerCase();

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }

    const allowedRoles = ['Citizen', 'Worker', 'Authority', 'Admin'];
    const selectedRole = role || 'Citizen';
    if (!allowedRoles.includes(selectedRole)) {
      return res.status(400).json({ success: false, message: 'Invalid role selected' });
    }

    const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
    const allowDemoRegistration = process.env.ALLOW_DEMO_REGISTRATION === 'true';
    if (isProd && !allowDemoRegistration && ['Admin', 'Authority'].includes(selectedRole)) {
      return res.status(403).json({
        success: false,
        message: 'Admin and Authority accounts cannot be self-registered in production. Please contact an administrator.'
      });
    }

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists with this email address' });
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: selectedRole,
      phone: phone || '',
      assignedZone: assignedZone || 'Central District'
    });

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        assignedZone: user.assignedZone,
        avatar: user.avatar,
        stats: user.stats
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user & return JWT token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    // Check user & match password
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = generateToken(user._id, user.role);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        assignedZone: user.assignedZone,
        avatar: user.avatar,
        stats: user.stats
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id || req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }
    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        assignedZone: user.assignedZone,
        avatar: user.avatar,
        stats: user.stats
      }
    });
  } catch (error) {
    next(error);
  }
};
