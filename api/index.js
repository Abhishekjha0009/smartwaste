import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { connectDB } from '../server/config/db.js';
import { getCorsOrigin } from '../server/config/jwt.js';
import { errorHandler } from '../server/middleware/errorHandler.js';

// Route Imports
import authRoutes from '../server/routes/authRoutes.js';
import complaintRoutes from '../server/routes/complaintRoutes.js';
import analyticsRoutes from '../server/routes/analyticsRoutes.js';
import userRoutes from '../server/routes/userRoutes.js';
import aiRoutes from '../server/routes/aiRoutes.js';

dotenv.config();
if (!process.env.MONGODB_URI) {
  dotenv.config({ path: fileURLToPath(new URL('../server/.env', import.meta.url)) });
}

const app = express();

// Enable CORS
app.use(cors({
  origin: getCorsOrigin()
}));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Ensure DB connection in Serverless environment
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('Database connection error in Vercel function:', err.message);
    res.status(503).json({
      success: false,
      message: 'Database connection unavailable. Please verify MONGODB_URI and MongoDB Atlas Network Access.',
      error: process.env.NODE_ENV === 'production' ? undefined : err.message
    });
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/users', userRoutes);
app.use('/api/ai', aiRoutes);

// System Health Endpoint
app.get('/api/health', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  const hasGemini = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
  );
  const hasCloudinary = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_CLOUD_NAME !== 'demo_cloud'
  );

  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'online' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
    dbName: mongoose.connection.name || null,
    cloudinaryConfigured: hasCloudinary,
    system: 'SmartWaste API Gateway (Vercel Serverless)',
    timestamp: new Date().toISOString(),
    aiEngine: hasGemini ? 'Active (Gemini Vision)' : 'Active (Integrated AI Classifier)'
  });
});

// Global Error Handler
app.use(errorHandler);

export default app;
