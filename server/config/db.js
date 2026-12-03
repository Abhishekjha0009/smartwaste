import mongoose from 'mongoose';

const globalCache = globalThis.__mongooseCache || { conn: null, promise: null };
globalThis.__mongooseCache = globalCache;

export const connectDB = async () => {
  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return globalCache.conn;
  }

  const mongoUri = process.env.MONGODB_URI;
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

  if (!mongoUri && isProd) {
    throw new Error('MONGODB_URI environment variable is not configured.');
  }

  const uri = mongoUri || 'mongodb://127.0.0.1:27017/smartwaste';

  if (!globalCache.promise) {
    globalCache.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 5000,
        bufferCommands: false
      })
      .then((m) => {
        console.log(`[Database] MongoDB Connected: ${m.connection.host}`);
        return m;
      })
      .catch((error) => {
        globalCache.promise = null;
        console.error(`[Database Error] MongoDB connection failed: ${error.message}`);
        throw error;
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
};

