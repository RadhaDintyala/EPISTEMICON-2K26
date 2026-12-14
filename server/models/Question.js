import mongoose from 'mongoose';

const rubricItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    criterion: { type: String, required: true },
    description: { type: String, default: '' },
    maxMarks: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true, unique: true, index: true },
    level: { type: Number, required: true, enum: [1, 2, 3], index: true },
    order: { type: Number, required: true, default: 1 },
    title: { type: String, required: true, trim: true },
    challengeType: {
      type: String,
      required: true,
      enum: ['detector', 'analyst', 'prompt_builder', 'agent_architect', 'prompt_optimiser'],
    },
    content: { type: String, required: true },
    secondaryContent: { type: String, default: '' },
    options: { type: [String], default: [] },
    correctAnswer: { type: String, default: '' },
    requiresEvidence: { type: Boolean, default: false },
    evidencePrompt: { type: String, default: '' },
    evidenceOptions: { type: [String], default: [] },
    correctEvidence: { type: [String], default: [] },
    marks: { type: Number, required: true, min: 0 },
    classificationMarks: { type: Number, default: 0 },
    evidenceMarks: { type: Number, default: 0 },
    constraints: { type: [String], default: [] },
    rubric: { type: [rubricItemSchema], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const QuestionModel =
  mongoose.models.Question || mongoose.model('Question', questionSchema);
