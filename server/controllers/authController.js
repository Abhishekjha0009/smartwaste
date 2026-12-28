import crypto from 'crypto';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../config/jwt.js';

const formatUserResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  assignedZone: user.assignedZone,
  avatar: user.avatar,
  stats: user.stats
});

const secretsMatch = (provided, expected) => {
  if (typeof provided !== 'string' || typeof expected !== 'string' || !provided || !expected) {
    return false;
  }
  const hashA = crypto.createHash('sha256').update(provided).digest();
  const hashB = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(hashA, hashB);
};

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
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    One-time bootstrap creation of the first Admin account
// @route   POST /api/auth/bootstrap-admin
// @access  Restricted (Requires ADMIN_BOOTSTRAP_SECRET and zero existing Admins)
export const bootstrapAdmin = async (req, res, next) => {
  try {
    const expectedSecret = process.env.ADMIN_BOOTSTRAP_SECRET?.trim();
    if (!expectedSecret) {
      return res.status(403).json({
        success: false,
        message: 'Admin bootstrap is disabled. Set ADMIN_BOOTSTRAP_SECRET to enable one-time setup.'
      });
    }

    const providedSecret = req.headers['x-bootstrap-secret'] || req.body?.bootstrapSecret;
    if (!secretsMatch(typeof providedSecret === 'string' ? providedSecret.trim() : '', expectedSecret)) {
      return res.status(403).json({
        success: false,
        message: 'Invalid bootstrap secret.'
      });
    }

    const existingAdmin = await User.exists({ role: 'Admin' });
    if (existingAdmin) {
      return res.status(409).json({
        success: false,
        message: 'An Admin account already exists. One-time bootstrap is locked.'
      });
    }

    const { name, password, phone, assignedZone } = req.body;
    const email = req.body.email?.trim().toLowerCase();

    if (!name?.trim() || !email || !password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Valid name, email, and password (minimum 6 characters) are required.'
      });
    }

    const emailExists = await User.findOne({ email });
    if (emailExists) {
      return res.status(400).json({
        success: false,
        message: 'A user already exists with this email address.'
      });
    }

    const adminUser = await User.create({
      name: name.trim(),
      email,
      password,
      role: 'Admin',
      phone: phone || '',
      assignedZone: assignedZone || 'System Root'
    });

    const token = generateToken(adminUser._id, adminUser.role);

    res.status(201).json({
      success: true,
      message: 'Initial Admin account created. Remove ADMIN_BOOTSTRAP_SECRET from environment variables.',
      token,
      user: formatUserResponse(adminUser)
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
      user: formatUserResponse(user)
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
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
};
