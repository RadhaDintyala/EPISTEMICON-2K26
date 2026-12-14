import mongoose from 'mongoose';

let mongoConnected = false;

export function isMongoConnected() {
  return mongoConnected && mongoose.connection.readyState === 1;
}

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    mongoConnected = false;
    console.log(
      '[Database] MONGODB_URI not configured. Running with persistent local JSON store (.data/db.json). Set MONGODB_URI to connect to MongoDB Atlas.'
    );
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    mongoConnected = true;
    console.log('[Database] Connected to MongoDB Atlas via Mongoose.');
    return true;
  } catch (err) {
    mongoConnected = false;
    console.error('[Database] MongoDB connection failed; falling back to local persistent store:', err.message);
    return false;
  }
}
