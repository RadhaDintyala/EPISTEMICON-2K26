import mongoose from 'mongoose';

const levelSessionSchema = new mongoose.Schema(
  {
    startedAt: { type: Date, default: null },
    submittedAt: { type: Date, default: null },
    pausedAccumulatedMs: { type: Number, default: 0 },
    lastPauseStartedAt: { type: Date, default: null },
  },
  { _id: false }
);

const participantSchema = new mongoose.Schema(
  {
    participantId: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    mobile: { type: String, required: true, unique: true, trim: true, index: true },
    college: { type: String, required: true, trim: true, maxlength: 180 },
    accessTokenHash: { type: String, required: true, unique: true, index: true },
    status: {
      type: String,
      enum: ['registered', 'in_progress', 'submitted'],
      default: 'registered',
      index: true,
    },
    currentLevel: { type: Number, enum: [1, 2, 3], default: 1 },
    completedLevels: { type: [Number], default: [] },
    levelSessions: {
      level1: { type: levelSessionSchema, default: () => ({}) },
      level2: { type: levelSessionSchema, default: () => ({}) },
      level3: { type: levelSessionSchema, default: () => ({}) },
    },
    registeredAt: { type: Date, default: Date.now },
    startedAt: { type: Date, default: null },
    submittedAt: { type: Date, default: null },
    terminatedForViolation: { type: Boolean, default: false },
    terminationReason: { type: String, default: '' },
  },
  { timestamps: true }
);

export const ParticipantModel =
  mongoose.models.Participant || mongoose.model('Participant', participantSchema);
