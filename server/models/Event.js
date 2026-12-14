import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, default: 'ai-or-human' },
    name: { type: String, default: 'AI OR HUMAN?' },
    tagline: { type: String, default: 'Detect • Analyse • Create' },
    status: {
      type: String,
      enum: ['not_started', 'active', 'paused', 'ended'],
      default: 'active',
    },
    leaderboardPublished: { type: Boolean, default: false },
    levelDurations: {
      level1: { type: Number, default: 480 }, // 8 minutes
      level2: { type: Number, default: 720 }, // 12 minutes
      level3: { type: Number, default: 1500 }, // 25 minutes
    },
    startedAt: { type: Date, default: Date.now },
    pausedAt: { type: Date, default: null },
    totalPausedMs: { type: Number, default: 0 },
    endedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const EventModel = mongoose.models.Event || mongoose.model('Event', eventSchema);
