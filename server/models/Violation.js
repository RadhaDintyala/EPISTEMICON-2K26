import mongoose from 'mongoose';

const violationSchema = new mongoose.Schema(
  {
    participantId: { type: String, required: true, index: true },
    type: {
      type: String,
      required: true,
      enum: [
        'tab_switch',
        'window_blur',
        'copy_attempt',
        'cut_attempt',
        'paste_attempt',
        'fullscreen_exit',
      ],
      index: true,
    },
    level: { type: Number, default: 1 },
    details: { type: String, default: '', maxlength: 400 },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export const ViolationModel =
  mongoose.models.Violation || mongoose.model('Violation', violationSchema);
