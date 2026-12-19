import mongoose from 'mongoose';
import { ParticipantModel } from '../models/Participant.js';

let mongoConnected = false;

export function isMongoConnected() {
  return mongoConnected && mongoose.connection.readyState === 1;
}

export async function connectDatabase() {
  const rawUri = process.env.MONGODB_URI || '';
  const uri = rawUri
    .trim()
    .replace(/^MONGODB_URI\s*=\s*/i, '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .trim();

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
      socketTimeoutMS: 45000,
      maxPoolSize: 100,
      minPoolSize: 10,
    });
    mongoConnected = true;
    // Drop legacy accessTokenHash unique index if present from earlier deployments
    await ParticipantModel.collection.dropIndex('accessTokenHash_1').catch(() => {});
    console.log('[Database] Connected to MongoDB Atlas via Mongoose.');
    return true;
  } catch (err) {
    mongoConnected = false;
    console.error('[Database] MongoDB connection failed; falling back to local persistent store:', err.message);
    return false;
  }
}
